import fs from "fs";
import path from "path";
import { parseUnits, type Address } from "viem";
import {
  ATTRIBUTION_TAG,
  ERC20_ABI,
  STABLECOINS,
  celoscanTxUrl,
  getAgentAccount,
  getAttributedWalletClient,
  publicClient,
} from "../src/lib/celo";
import { verifyTransactionAttribution } from "../src/lib/attribution";
import { recordReceipt } from "../src/lib/receipts";

const envPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i > 0 && !process.env[t.slice(0, i)]) {
      process.env[t.slice(0, i)] = t.slice(i + 1);
    }
  }
}

async function main() {
  const recipient = (process.argv[2] ||
    process.env.EXTERNAL_RECIPIENT_ADDRESS) as Address | undefined;
  const amountCngn = process.argv[3] || "100"; // default 100 cNGN
  const recipientLabel =
    process.argv[4] || process.env.EXTERNAL_RECIPIENT_NAME || "Independent API Operator";

  if (!recipient || !recipient.startsWith("0x") || recipient.length !== 42) {
    throw new Error(
      "Usage: npx tsx scripts/payout-external.ts <0xExternalRecipientAddress> [amountCngn] [recipientName]"
    );
  }

  const account = getAgentAccount();
  if (recipient.toLowerCase() === account.address.toLowerCase()) {
    throw new Error(
      "Refusing self-payout: external recipient must be a wallet outside your team."
    );
  }

  const rawAmount = parseUnits(amountCngn, STABLECOINS.cNGN.decimals);
  const wallet = getAttributedWalletClient();

  console.log(`Sending ${amountCngn} cNGN to ${recipientLabel} (${recipient}) with tag ${ATTRIBUTION_TAG}...`);
  const txHash = await wallet.writeContract({
    address: STABLECOINS.cNGN.address,
    abi: ERC20_ABI,
    functionName: "transfer",
    args: [recipient, rawAmount],
  });

  const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
  if (receipt.status !== "success") {
    throw new Error(`External payout reverted: ${txHash}`);
  }

  const attr = await verifyTransactionAttribution(txHash);
  console.log("Payout CONFIRMED!");
  console.log("  Tx Hash:", txHash);
  console.log("  CeloScan:", celoscanTxUrl(txHash));
  console.log("  ERC-8021 verified:", attr.verified, "codes:", attr.codes);

  recordReceipt({
    kind: "LOCAL_PAYOUT",
    summary: `Settled ${amountCngn} cNGN to ${recipientLabel} (${recipient.slice(0, 6)}...${recipient.slice(-4)})`,
    txHash,
    attributionTag: ATTRIBUTION_TAG,
    attributionVerified: attr.verified,
    corridor: "USDt -> cNGN",
    amountOut: `${amountCngn} cNGN`,
    recipient,
    meta: { recipientLabel, blockNumber: receipt.blockNumber.toString() },
  });
}

main().catch((err) => {
  console.error("External payout failed:", err);
  process.exit(1);
});
