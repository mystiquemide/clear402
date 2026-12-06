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
  const targetAddress =
    process.env.BUYER_ADDRESS || process.env.AGENT_ADDRESS;
  if (!targetAddress) {
    throw new Error("BUYER_ADDRESS or AGENT_ADDRESS must be set in .env.local");
  }

  console.log("Requesting Self Agent ID mainnet registration session for:", targetAddress);
  const session = await SelfAgent.requestRegistration({
    mode: "linked",
    network: "mainnet",
    humanAddress: targetAddress,
    disclosures: { minimumAge: 18, ofac: true },
  });

  console.log("\n=== SELF AGENT ID MAINNET REGISTRATION ===");
  console.log("Agent Address:", session.agentAddress);
  console.log("Scan QR PNG URL:", session.scanUrl);
  console.log("Self App Deep Link:", session.deepLink);
  console.log("Expires At:", session.expiresAt);

  if (process.env.WAIT_FOR_SCAN === "1") {
    const result = await session.waitForCompletion();
    console.log("Self Agent ID minted on Celo mainnet! Agent ID:", result.agentId);
  } else {
    console.log("Run with WAIT_FOR_SCAN=1 to block until the QR scan completes.");
  }
}

main().catch((err) => {
  console.error("Self Agent ID registration failed:", err);
  process.exit(1);
});
