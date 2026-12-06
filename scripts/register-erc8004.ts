import fs from "fs";
import path from "path";
import { decodeEventLog, zeroAddress } from "viem";
import { verifyAgent } from "@selfxyz/agent-sdk";
import {
  ATTRIBUTION_TAG,
  CONTRACTS,
  ERC8004_ABI,
  celoscanTxUrl,
  getAgentAccount,
  getAttributedWalletClient,
  publicClient,
} from "../src/lib/celo";
import { verifyTransactionAttribution } from "../src/lib/attribution";
import { recordReceipt } from "../src/lib/receipts";

// Load .env.local manually if present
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

async function main() {
  const account = getAgentAccount();
  console.log("Agent address:", account.address);
  console.log("Attribution tag:", ATTRIBUTION_TAG);

  // 1. Check Self Agent ID status on Celo mainnet
  const agentKey = `0x${account.address.slice(2).toLowerCase().padStart(64, "0")}`;
  try {
    const selfStatus = await verifyAgent(agentKey, { network: "mainnet" });
    console.log("Self Agent ID mainnet status:", JSON.stringify(selfStatus));
  } catch (err) {
    console.log("Self Agent ID check error:", err instanceof Error ? err.message : err);
  }

  // 2. Check existing ERC-8004 registration balance
  const existingBalance = await publicClient.readContract({
    address: CONTRACTS.ERC8004_IDENTITY_REGISTRY,
    abi: ERC8004_ABI,
    functionName: "balanceOf",
    args: [account.address],
  });
  console.log("Existing ERC-8004 NFT balance:", existingBalance.toString());

  if (existingBalance > 0n && process.env.FORCE_REGISTER !== "1") {
    console.log("Already registered on ERC-8004 Identity Registry. Set FORCE_REGISTER=1 to mint another.");
    return;
  }

  // 3. Build ERC-8004 agent metadata data URI
  const agentCard = {
    type: "https://eips.ethereum.org/EIPS/eip-8004#registration-v1",
    name: "Clear402 Gateway Agent",
    description:
      "Verified x402 API gateway and Textile FX local-currency settlement agent on Celo mainnet.",
    services: [
      {
        name: "web",
        endpoint: "https://github.com/mystiquemide/celo-hack-2",
      },
    ],
    supportedTrust: ["reputation", "self-agent-id"],
    active: true,
    attributionTag: ATTRIBUTION_TAG,
  };
  const agentURI = `data:application/json;base64,${Buffer.from(
    JSON.stringify(agentCard)
  ).toString("base64")}`;

  // 4. Register on Celo mainnet ERC-8004 Identity Registry with ERC-8021 attribution tag
  const walletClient = getAttributedWalletClient();
  console.log("Sending tagged ERC-8004 register() transaction on Celo mainnet...");
  const txHash = await walletClient.writeContract({
    address: CONTRACTS.ERC8004_IDENTITY_REGISTRY,
    abi: ERC8004_ABI,
    functionName: "register",
    args: [agentURI],
  });

  console.log("Tx submitted:", txHash);
  const receipt = await publicClient.waitForTransactionReceipt({ hash: txHash });
  console.log("Tx status:", receipt.status, "Block:", receipt.blockNumber.toString());

  let mintedAgentId: string | undefined;
  for (const log of receipt.logs) {
    if (
      log.address.toLowerCase() ===
      CONTRACTS.ERC8004_IDENTITY_REGISTRY.toLowerCase()
    ) {
      try {
        const decoded = decodeEventLog({
          abi: ERC8004_ABI,
          data: log.data,
          topics: log.topics,
        });
        if (decoded.eventName === "Transfer" && decoded.args.from === zeroAddress) {
          mintedAgentId = decoded.args.tokenId.toString();
        }
      } catch {
        // ignore non-Transfer logs
      }
    }
  }

  const attrCheck = await verifyTransactionAttribution(txHash);
  console.log("Minted ERC-8004 Agent ID:", mintedAgentId ?? "unknown");
  console.log("8004scan URL:", mintedAgentId ? `https://8004scan.io/agents/celo/${mintedAgentId}` : "N/A");
  console.log("CeloScan URL:", celoscanTxUrl(txHash));
  console.log("ERC-8021 attribution verified:", attrCheck.verified, "codes:", attrCheck.codes);

  recordReceipt({
    kind: "ERC8004_REGISTER",
    summary: `Registered Clear402 Gateway Agent on Celo Mainnet ERC-8004 (ID #${mintedAgentId ?? "unknown"})`,
    txHash,
    attributionTag: ATTRIBUTION_TAG,
    attributionVerified: attrCheck.verified,
    agentId: mintedAgentId,
    meta: {
      registry: CONTRACTS.ERC8004_IDENTITY_REGISTRY,
      owner: account.address,
      scan8004: mintedAgentId
        ? `https://8004scan.io/agents/celo/${mintedAgentId}`
        : undefined,
    },
  });
}

main().catch((err) => {
  console.error("ERC-8004 registration failed:", err);
  process.exit(1);
});
