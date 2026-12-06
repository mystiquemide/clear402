import fs from "fs";
import path from "path";
import { SelfAgent } from "@selfxyz/agent-sdk";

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
  const targetAddress = process.env.AGENT_ADDRESS || process.env.BUYER_ADDRESS;
  if (!targetAddress) {
    throw new Error("AGENT_ADDRESS or BUYER_ADDRESS must be set in .env.local");
  }

  const session = await SelfAgent.requestRegistration({
    mode: "linked",
    network: "mainnet",
    humanAddress: targetAddress,
    disclosures: { minimumAge: 18, ofac: true },
  });

  console.log("=== SELF AGENT ID MAINNET REGISTRATION ===");
  console.log("Human Wallet:", targetAddress);
  console.log("New Verified Agent Address:", session.agentAddress);
  console.log("Scan QR PNG URL:", session.scanUrl);
  console.log("Self App Deep Link:", session.deepLink);
  console.log("Expires At:", session.expiresAt);

  if (process.env.WAIT_FOR_SCAN === "1") {
    const result = await session.waitForCompletion({
      timeoutMs: 300_000,
      pollIntervalMs: 3_000,
    });
    const exportedKey = await session.exportKey();
    console.log("Self Agent ID minted on Celo mainnet! Agent ID:", result.agentId);
    fs.appendFileSync(
      envPath,
      `\nSELF_VERIFIED_AGENT_ID=${result.agentId}\nSELF_VERIFIED_AGENT_ADDRESS=${result.agentAddress}\nSELF_VERIFIED_AGENT_PRIVATE_KEY=${exportedKey}\n`
    );
  }
}

main().catch((err) => {
  console.error("Self Agent ID registration failed:", err);
  process.exit(1);
});
