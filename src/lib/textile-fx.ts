import crypto from "node:crypto";
import {
  formatUnits,
  parseUnits,
  toHex,
  type Address,
  type Hex,
} from "viem";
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
  type StablecoinSpec,
} from "./celo";
import { appendAttributionTag, verifyTransactionAttribution } from "./attribution";
import { recordReceipt } from "./receipts";

export const TEXTILE_API_V2 = "https://api.textilecredit.com/v2";
export const MAX_FX_SWAP_USDT = 2.0; // Safety spend cap per swap

export type LocalCorridorSymbol = "cNGN" | "wBRL" | "wARS" | "wMXN" | "wCOP";

export interface CorridorLevelSummary {
  corridor: string;
  sellSymbol: string;
  buySymbol: string;
  sellToken: Address;
  buyToken: Address;
  minSellHuman: string;
  maxSellHuman: string;
  ratePerUsdt: string;
  asOf: string;
}

interface TextileLevelPair {
  sellToken: string;
  buyToken: string;
  sellDecimals: number;
  buyDecimals: number;
  minSellAmount: string;
  maxSellAmount: string;
  levels: { sellAmount: string; buyAmount: string }[];
}

export async function getTextileCorridorLevels(): Promise<{
  asOf: string;
  corridors: CorridorLevelSummary[];
}> {
  const res = await fetch(`${TEXTILE_API_V2}/rfq/levels?chainId=${CELO_CHAIN_ID}`, {
    signal: AbortSignal.timeout(15_000),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Textile FX /rfq/levels failed (${res.status})`);
  }
  const json = await res.json();
  const pairs: TextileLevelPair[] = json?.data?.pairs ?? [];
  const asOf: string = json?.data?.asOf ?? new Date().toISOString();

  const usdtAddr = STABLECOINS.USDt.address.toLowerCase();
  const byAddress = new Map<string, StablecoinSpec>(
    Object.values(STABLECOINS).map((s) => [s.address.toLowerCase(), s])
  );

  const corridors: CorridorLevelSummary[] = [];
  for (const pair of pairs) {
    if (pair.sellToken.toLowerCase() !== usdtAddr) continue;
    const buySpec = byAddress.get(pair.buyToken.toLowerCase());
    if (!buySpec) continue;

    const topLevel = pair.levels[0];
    const sellFloat = topLevel
      ? Number(formatUnits(BigInt(topLevel.sellAmount), pair.sellDecimals))
      : 1;
    const buyFloat = topLevel
      ? Number(formatUnits(BigInt(topLevel.buyAmount), pair.buyDecimals))
      : 0;
    const rate = sellFloat > 0 ? buyFloat / sellFloat : 0;

    corridors.push({
      corridor: `USDt -> ${buySpec.symbol}`,
      sellSymbol: "USDt",
      buySymbol: buySpec.symbol,
      sellToken: STABLECOINS.USDt.address,
      buyToken: buySpec.address,
      minSellHuman: Number(
        formatUnits(BigInt(pair.minSellAmount), pair.sellDecimals)
      ).toFixed(2),
      maxSellHuman: Number(
        formatUnits(BigInt(pair.maxSellAmount), pair.sellDecimals)
      ).toFixed(2),
      ratePerUsdt: rate.toFixed(4),
      asOf,
    });
  }

  return { asOf, corridors };
}

export async function previewTextileQuote(
  buySymbol: LocalCorridorSymbol,
  usdtAmountHuman: string
) {
  const buySpec = STABLECOINS[buySymbol];
  const sellAmount = parseUnits(usdtAmountHuman, STABLECOINS.USDt.decimals).toString();

  const res = await fetch(`${TEXTILE_API_V2}/rfq/preview`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chainId: CELO_CHAIN_ID,
      sellToken: STABLECOINS.USDt.address,
      buyToken: buySpec.address,
      sellAmount,
    }),
    signal: AbortSignal.timeout(15_000),
  });

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      json?.error?.message ||
        json?.message ||
        `Textile FX preview failed (${res.status})`
    );
  }

  const data = json.data ?? json;
  const buyRaw = data.buyAmount || data.quote?.takerReceives || "0";
  const buyHuman = Number(formatUnits(BigInt(buyRaw), buySpec.decimals)).toFixed(4);

  return {
    corridor: `USDt -> ${buySymbol}`,
    sellSymbol: "USDt",
    buySymbol,
    sellAmountUsdt: usdtAmountHuman,
    estimatedBuyAmount: buyHuman,
    raw: data,
  };
}

async function signTakerControl() {
  const account = getAgentAccount();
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
  return { nonce, issuedAt, signature };
}

async function ensureUsdtApproval(reactor: Address, requiredAmount: bigint) {
  const account = getAgentAccount();
  const currentAllowance = await publicClient.readContract({
    address: STABLECOINS.USDt.address,
    abi: ERC20_ABI,
    functionName: "allowance",
    args: [account.address, reactor],
  });

  if (currentAllowance >= requiredAmount) {
    return null;
  }

  const walletClient = getAttributedWalletClient();
  // USDt safety: reset non-zero allowance to zero first if needed
  if (currentAllowance > 0n) {
    const resetHash = await walletClient.writeContract({
      address: STABLECOINS.USDt.address,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [reactor, 0n],
    });
    await publicClient.waitForTransactionReceipt({ hash: resetHash });
  }

  const approveHash = await walletClient.writeContract({
    address: STABLECOINS.USDt.address,
    abi: ERC20_ABI,
    functionName: "approve",
    args: [reactor, requiredAmount],
  });
  await publicClient.waitForTransactionReceipt({ hash: approveHash });
  return approveHash;
}

export interface SettlementResult {
  corridor: string;
  rfqId: string;
  sellAmountUsdt: string;
  receivedLocalAmount: string;
  buySymbol: LocalCorridorSymbol;
  swapTxHash: Hex;
  swapExplorerUrl: string;
  swapAttributionVerified: boolean;
  payoutTxHash: Hex;
  payoutExplorerUrl: string;
  payoutAttributionVerified: boolean;
  recipient: Address;
}

export async function executeTaggedFxSweepAndPayout(params: {
  buySymbol: LocalCorridorSymbol;
  usdtAmountHuman: string;
  recipientAddress?: Address;
}): Promise<SettlementResult> {
  const numericAmount = Number(params.usdtAmountHuman);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error("Invalid USDt amount");
  }
  if (numericAmount > MAX_FX_SWAP_USDT) {
    throw new Error(`Swap amount exceeds safety cap of $${MAX_FX_SWAP_USDT} USDt`);
  }

  const account = getAgentAccount();
  const recipient = (params.recipientAddress ||
    process.env.EXTERNAL_RECIPIENT_ADDRESS) as Address | undefined;

  if (!recipient || !recipient.startsWith("0x") || recipient.length !== 42) {
    throw new Error(
      "EXTERNAL_RECIPIENT_ADDRESS is required (must be an independent wallet outside the team)"
    );
  }
  if (recipient.toLowerCase() === account.address.toLowerCase()) {
    throw new Error(
      "Self-payout blocked: EXTERNAL_RECIPIENT_ADDRESS must be a distinct wallet outside the team"
    );
  }

  const buySpec = STABLECOINS[params.buySymbol];
  const sellAmount = parseUnits(
    params.usdtAmountHuman,
    STABLECOINS.USDt.decimals
  );

  // Pre-approve Textile LimitOrderReactor BEFORE requesting firm quote (fits cleanly in 60s TTL)
  await ensureUsdtApproval(CONTRACTS.TEXTILE_LIMIT_ORDER_REACTOR, sellAmount);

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
      const takerProof = await signTakerControl();
      res = await sendFirm({ takerProof });
    }
  }

  const firmJson = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      firmJson?.error?.message ||
        firmJson?.message ||
        `Textile FX /rfq/request failed (${res.status})`
    );
  }

  const data = firmJson.data ?? firmJson;
  const rfqId: string = data.rfqId;
  const claimToken: string | undefined = data.claimToken;
  const swapTx = data.transactions?.swap;
  const reactorAddress = (data.quote?.reactor ||
    CONTRACTS.TEXTILE_LIMIT_ORDER_REACTOR) as Address;

  if (!swapTx?.to || !swapTx?.data) {
    throw new Error("Textile FX firm quote missing transactions.swap calldata");
  }

  const expiresAt = data.quote?.expiresAt
    ? new Date(data.quote.expiresAt).getTime()
    : Date.now() + 60_000;
  if (Date.now() >= expiresAt) {
    throw new Error("Textile FX quote expired before broadcast");
  }

  // Ensure reactor approval matches quote.reactor if different
  if (
    reactorAddress.toLowerCase() !==
    CONTRACTS.TEXTILE_LIMIT_ORDER_REACTOR.toLowerCase()
  ) {
    await ensureUsdtApproval(reactorAddress, sellAmount);
  }

  // Snapshot local stablecoin balance before swap
  const balanceBefore = await publicClient.readContract({
    address: buySpec.address,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [account.address],
  });

  // Append ERC-8021 attribution tag celo_28beb86ba178 to swap calldata
  const taggedSwapData = appendAttributionTag(swapTx.data as Hex, ATTRIBUTION_TAG);

  // Simulate before signing
  await publicClient.call({
    account: account.address,
    to: swapTx.to as Address,
    data: taggedSwapData,
    value: swapTx.value ? BigInt(swapTx.value) : 0n,
  });

  // Broadcast tagged Textile FX swap on Celo mainnet
  const walletClient = getAttributedWalletClient();
  const swapTxHash = await walletClient.sendTransaction({
    to: swapTx.to as Address,
    data: taggedSwapData,
    value: swapTx.value ? BigInt(swapTx.value) : 0n,
  });

  const swapReceipt = await publicClient.waitForTransactionReceipt({
    hash: swapTxHash,
  });
  if (swapReceipt.status !== "success") {
    throw new Error(`Textile FX swap reverted onchain: ${swapTxHash}`);
  }

  // Report tx hash back to Textile FX v2
  if (claimToken) {
    await fetch(`${TEXTILE_API_V2}/rfq/${rfqId}/submit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Rfq-Claim": claimToken,
      },
      body: JSON.stringify({ txHash: swapTxHash }),
      signal: AbortSignal.timeout(15_000),
    }).catch(() => null);
  }

  const balanceAfter = await publicClient.readContract({
    address: buySpec.address,
    abi: ERC20_ABI,
    functionName: "balanceOf",
    args: [account.address],
  });
  const receivedRaw =
    balanceAfter > balanceBefore
      ? balanceAfter - balanceBefore
      : BigInt(data.quote?.buyAmount || data.quote?.takerReceives || "0");
  const receivedHuman = Number(
    formatUnits(receivedRaw, buySpec.decimals)
  ).toFixed(4);

  const swapAttr = await verifyTransactionAttribution(swapTxHash);

  recordReceipt({
    kind: "TEXTILE_FX_SWAP",
    summary: `Swapped ${params.usdtAmountHuman} USDt -> ${receivedHuman} ${params.buySymbol} on Textile FX`,
    txHash: swapTxHash,
    attributionTag: ATTRIBUTION_TAG,
    attributionVerified: swapAttr.verified,
    corridor: `USDt -> ${params.buySymbol}`,
    amountIn: `${params.usdtAmountHuman} USDt`,
    amountOut: `${receivedHuman} ${params.buySymbol}`,
    meta: { rfqId, reactor: reactorAddress },
  });

  // Transfer settled local stablecoin directly to the external recipient (tagged celo_28beb86ba178)
  const payoutTxHash = await walletClient.writeContract({
    address: buySpec.address,
    abi: ERC20_ABI,
    functionName: "transfer",
    args: [recipient, receivedRaw],
  });
  const payoutReceipt = await publicClient.waitForTransactionReceipt({
    hash: payoutTxHash,
  });
  if (payoutReceipt.status !== "success") {
    throw new Error(`Local payout transfer reverted: ${payoutTxHash}`);
  }

  const payoutAttr = await verifyTransactionAttribution(payoutTxHash);

  recordReceipt({
    kind: "LOCAL_PAYOUT",
    summary: `Settled ${receivedHuman} ${params.buySymbol} to external API owner ${recipient.slice(0, 6)}...${recipient.slice(-4)}`,
    txHash: payoutTxHash,
    attributionTag: ATTRIBUTION_TAG,
    attributionVerified: payoutAttr.verified,
    corridor: `USDt -> ${params.buySymbol}`,
    amountOut: `${receivedHuman} ${params.buySymbol}`,
    recipient,
    meta: { swapTxHash, rfqId },
  });

  return {
    corridor: `USDt -> ${params.buySymbol}`,
    rfqId,
    sellAmountUsdt: params.usdtAmountHuman,
    receivedLocalAmount: receivedHuman,
    buySymbol: params.buySymbol,
    swapTxHash,
    swapExplorerUrl: celoscanTxUrl(swapTxHash),
    swapAttributionVerified: swapAttr.verified,
    payoutTxHash,
    payoutExplorerUrl: celoscanTxUrl(payoutTxHash),
    payoutAttributionVerified: payoutAttr.verified,
    recipient,
  };
}
