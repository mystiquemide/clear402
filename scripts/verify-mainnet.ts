import fs from "fs";
import path from "path";
import { formatUnits, parseUnits, type Address, type Hex } from "viem";
import crypto from "node:crypto";
import { toHex } from "viem";
import {
  ATTRIBUTION_TAG,
  CELO_CHAIN_ID,
  CONTRACTS,
  ERC20_ABI,
  STABLECOINS,
  celoscanTxUrl,
  getAgentAccount,
  getAttributedWalletClient,
  publicClient,
} from "../src/lib/celo";
import { appendAttributionTag, verifyTransactionAttribution } from "../src/lib/attribution";
import { recordReceipt } from "../src/lib/receipts";
import {
  buildPaymentRequirements,
  signX402PaymentHeader,
  verifyAndSettleX402,
} from "../src/lib/x402";
import { TEXTILE_API_V2 } from "../src/lib/textile-fx";

// Load .env.local
const envLocalPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envLocalPath)) {
  const lines = fs.readFileSync(envLocalPath, "utf8").split("\n");
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim();
    if (k && !process.env[k]) {
      process.env[k] = v;
    }
  }
}

async function runX402Proof() {
  console.log("\n--- 1. Testing Celo Native x402 Facilitator (/verify + /settle) ---");
  const requirements = buildPaymentRequirements("1000000", "cNGN"); // 1.00 cNGN
  const { headerValue } = await signX402PaymentHeader(
    requirements,
    "https://clear402.vercel.app/api/v1/corridor-intel"
  );
  const outcome = await verifyAndSettleX402(headerValue, requirements);
  console.log("x402 settlement outcome:", JSON.stringify(outcome, null, 2));
  return outcome;
}

async function runTextileFxSwapProof() {
  console.log("\n--- 2. Executing Live Tagged Textile FX Swap (1.00 USDt -> cNGN) ---");
  const account = getAgentAccount();
  const buySpec = STABLECOINS.cNGN;
  const usdtAmountHuman = "1.00";
  const sellAmount = parseUnits(usdtAmountHuman, STABLECOINS.USDt.decimals);

  const usdtBalance = await publicClient.readContract({
    address: STABLECOINS.USDt.address,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [account.address],
  });
  console.log("Current USDt balance:", formatUnits(usdtBalance, 6));
  if (usdtBalance < sellAmount) {
    throw new Error(
      `Insufficient USDt balance (${formatUnits(usdtBalance, 6)}) for 1.00 USDt Textile FX minimum`
    );
  }

  // Pre-approve Textile LimitOrderReactor with ERC-8021 tag
  const allowance = await publicClient.readContract({
    address: STABLECOINS.USDt.address,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: [account.address, CONTRACTS.TEXTILE_LIMIT_ORDER_REACTOR],
  });
  const walletClient = getAttributedWalletClient();
  if (allowance < sellAmount) {
    if (allowance > 0n) {
      const resetHash = await walletClient.writeContract({
        address: STABLECOINS.USDt.address,
        abi: ERC20_ABI,
        functionName: "approve",
        args: [CONTRACTS.TEXTILE_LIMIT_ORDER_REACTOR, 0n],
      });
      await publicClient.waitForTransactionReceipt({ hash: resetHash });
    }
    console.log("Approving Textile LimitOrderReactor for 1.00 USDt (tagged)...");
    const approveHash = await walletClient.writeContract({
      address: STABLECOINS.USDt.address,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [CONTRACTS.TEXTILE_LIMIT_ORDER_REACTOR, sellAmount],
    });
    await publicClient.waitForTransactionReceipt({ hash: approveHash });
    console.log("Approval confirmed:", approveHash);
  }

  // Request firm quote with EIP-712 TakerControl proof
  const requestBody = {
    chainId: CELO_CHAIN_ID,
    sellToken: STABLECOINS.USDt.address,
    buyToken: buySpec.address,
    sellAmount: sellAmount.toString(),
    taker: account.address,
  };

  const sendFirm = (extra: Record<string, unknown> = {}) =>
    fetch(`${TEXTILE_API_V2}/rfq/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...requestBody, ...extra }),
      signal: AbortSignal.timeout(45_000),
    });

  let res = await sendFirm();
  if (res.status === 401) {
    const errJson = await res.clone().json().catch(() => ({}));
    if (errJson?.error?.details?.reason === "proof_of_control_required") {
      const nonce = toHex(crypto.randomBytes(32)) as Hex;
      const issuedAt = Date.now();
      const signature = await account.signTypedData({
        domain: {
          name: "Textile Taker Control",
          version: "1",
          chainId: CELO_CHAIN_ID,
        },
        types: {
          TakerControl: [
            { name: "taker", type: "address" },
            { name: "chainId", type: "uint256" },
            { name: "nonce", type: "bytes32" },
            { name: "issuedAt", type: "uint256" },
          ],
        },
        primaryType: "TakerControl",
        message: {
          taker: account.address,
          chainId: BigInt(CELO_CHAIN_ID),
          nonce,
          issuedAt: BigInt(issuedAt),
        },
      });
      res = await sendFirm({ takerProof: { nonce, issuedAt, signature } });
    }
  }

  const firmJson = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Textile /rfq/request failed (${res.status}): ${JSON.stringify(firmJson)}`);
  }

  const data = firmJson.data ?? firmJson;
  const rfqId: string = data.rfqId;
  const claimToken: string | undefined = data.claimToken;
  const swapTx = data.transactions?.swap;
  if (!swapTx?.to || !swapTx?.data) {
    throw new Error("Missing transactions.swap in firm quote response");
  }

  const cngnBefore = await publicClient.readContract({
    address: buySpec.address,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [account.address],
  });

  // Append ERC-8021 tag celo_28beb86ba178 to swap calldata
  const taggedSwapData = appendAttributionTag(swapTx.data as Hex, ATTRIBUTION_TAG);

  // Simulate via eth_call
  await publicClient.call({
    account: account.address,
    to: swapTx.to as Address,
    data: taggedSwapData,
    value: swapTx.value ? BigInt(swapTx.value) : 0n,
  });
  console.log("eth_call simulation passed. Broadcasting tagged Textile FX swap...");

  const swapTxHash = await walletClient.sendTransaction({
    to: swapTx.to as Address,
    data: taggedSwapData,
    value: swapTx.value ? BigInt(swapTx.value) : 0n,
  });

  const swapReceipt = await publicClient.waitForTransactionReceipt({ hash: swapTxHash });
  if (swapReceipt.status !== "success") {
    throw new Error(`Swap tx reverted: ${swapTxHash}`);
  }

  if (claimToken) {
    await fetch(`${TEXTILE_API_V2}/rfq/${rfqId}/submit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Rfq-Claim": claimToken,
      },
      body: JSON.stringify({ txHash: swapTxHash }),
    }).catch(() => null);
  }

  const cngnAfter = await publicClient.readContract({
    address: buySpec.address,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [account.address],
  });
  const receivedRaw = cngnAfter - cngnBefore;
  const receivedHuman = Number(formatUnits(receivedRaw, 6)).toFixed(4);
  const attrCheck = await verifyTransactionAttribution(swapTxHash);

  console.log("Textile FX Swap CONFIRMED!");
  console.log("  RFQ ID:", rfqId);
  console.log("  Sold:", `${usdtAmountHuman} USDt`);
  console.log("  Received:", `${receivedHuman} cNGN`);
  console.log("  Tx Hash:", swapTxHash);
  console.log("  CeloScan:", celoscanTxUrl(swapTxHash));
  console.log("  ERC-8021 verified:", attrCheck.verified, "codes:", attrCheck.codes);

  recordReceipt({
    kind: "TEXTILE_FX_SWAP",
    summary: `Swapped ${usdtAmountHuman} USDt -> ${receivedHuman} cNGN on Textile FX`,
    txHash: swapTxHash,
    attributionTag: ATTRIBUTION_TAG,
    attributionVerified: attrCheck.verified,
    corridor: "USDt -> cNGN",
    amountIn: `${usdtAmountHuman} USDt`,
    amountOut: `${receivedHuman} cNGN`,
    meta: { rfqId, blockNumber: swapReceipt.blockNumber.toString() },
  });

  // Optional external payout if EXTERNAL_RECIPIENT_ADDRESS is configured
  const recipient = process.env.EXTERNAL_RECIPIENT_ADDRESS as Address | undefined;
  if (recipient && recipient.startsWith("0x") && recipient.length === 42 && recipient.toLowerCase() !== account.address.toLowerCase()) {
    console.log("Sending tagged cNGN payout to external recipient:", recipient);
    const payoutHash = await walletClient.writeContract({
      address: buySpec.address,
      abi: ERC20_ABI,
      functionName: "transfer",
      args: [recipient, receivedRaw],
    });
    await publicClient.waitForTransactionReceipt({ hash: payoutHash });
    const payoutAttr = await verifyTransactionAttribution(payoutHash);
    console.log("Payout confirmed:", payoutHash, "ERC-8021 verified:", payoutAttr.verified);
    recordReceipt({
      kind: "LOCAL_PAYOUT",
      summary: `Paid ${receivedHuman} cNGN to external recipient ${recipient}`,
      txHash: payoutHash,
      attributionTag: ATTRIBUTION_TAG,
      attributionVerified: payoutAttr.verified,
      corridor: "USDt -> cNGN",
      amountOut: `${receivedHuman} cNGN`,
      recipient,
    });
  } else {
    console.log("EXTERNAL_RECIPIENT_ADDRESS not set yet. Total cNGN ready for external payout:", formatUnits(cngnAfter, 6));
  }
}

async function main() {
  await runX402Proof();
  await runTextileFxSwapProof();
}

main().catch((err) => {
  console.error("Mainnet verification failed:", err);
  process.exit(1);
});
