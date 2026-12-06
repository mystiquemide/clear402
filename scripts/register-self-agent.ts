import fs from "fs";
import path from "path";
import { SelfAgent, resumeRegistration } from "@selfxyz/agent-sdk";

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

const sessionFile = path.join(process.cwd(), ".self-session.json");

async function main() {
  if (process.argv.includes("--export")) {
    if (!fs.existsSync(sessionFile)) {
      throw new Error("No .self-session.json found. Run without --export first.");
    }
    const saved = JSON.parse(fs.readFileSync(sessionFile, "utf8"));
    const session = resumeRegistration(saved.sessionToken);
    console.log("Checking completion for Self Agent:", saved.agentAddress);
    const result = await session.waitForCompletion({ timeoutMs: 60_000, pollIntervalMs: 3_000 });
    const exportedKey = await session.exportKey();
    console.log("Self Agent ID minted on Celo mainnet! Agent ID:", result.agentId, "Address:", result.agentAddress);

    fs.appendFileSync(
      envPath,
      `\nSELF_VERIFIED_AGENT_ID=${result.agentId}\nSELF_VERIFIED_AGENT_ADDRESS=${result.agentAddress}\nSELF_VERIFIED_AGENT_PRIVATE_KEY=${exportedKey}\n`
    );
    console.log("Saved verified Self Agent ID credentials to .env.local");
    return;
  }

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

  fs.writeFileSync(
    sessionFile,
    JSON.stringify(
      {
        sessionToken: session.sessionToken,
        agentAddress: session.agentAddress,
        humanAddress: targetAddress,
        expiresAt: session.expiresAt,
      },
      null,
      2
    )
  );

  console.log("=== SELF AGENT ID MAINNET REGISTRATION (SAVED) ===");
  console.log("Human Wallet:", targetAddress);
  console.log("New Verified Agent Address:", session.agentAddress);
  console.log("Scan QR PNG URL:", session.scanUrl);
  console.log("Self App Deep Link:", session.deepLink);
  console.log("Expires At:", session.expiresAt);
}

main().catch((err) => {
  console.error("Self Agent ID registration failed:", err);
  process.exit(1);
});
