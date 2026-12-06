import assert from "node:assert/strict";
import fs from "fs";
import path from "path";
import { generatePrivateKey, privateKeyToAccount } from "viem/accounts";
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

import { evaluateAgentPolicy } from "../src/lib/agent-policy";
import { verifySelfAgentRequest } from "../src/lib/self-agent-id";
import { executeTaggedFxSweepAndPayout } from "../src/lib/textile-fx";
import { verifyTransactionAttribution } from "../src/lib/attribution";
import { buildLocalOfframpLink } from "../src/lib/ripio";
import { getAgentAccount, CELO_RPC_URL } from "../src/lib/celo";

async function runTests() {
  let passed = 0;

  // Test 1: Unverified bot (no Self headers) -> 403 SELF_AGENT_ID_REQUIRED
  {
    const res = await verifySelfAgentRequest({
      headers: new Headers(),
      method: "GET",
      url: "https://clear402.local/api/v1/corridor-intel",
    });
    assert.equal(res.allowed, false);
    assert.equal(res.status, 403);
    assert.equal(res.code, "SELF_AGENT_ID_REQUIRED");
    const policy = evaluateAgentPolicy(res);
    assert.equal(policy.tier, "BLOCKED_BOT");
    console.log("[PASS] 1. Unverified bot blocked with HTTP 403 (SELF_AGENT_ID_REQUIRED)");
    passed++;
  }

  // Test 2: Forged / random unregistered EOA signature -> 403 SELF_AGENT_ID_UNVERIFIED
  {
    const randomPk = generatePrivateKey();
    const fakeAgent = new SelfAgent({
      privateKey: randomPk,
      network: "mainnet",
      rpcUrl: CELO_RPC_URL,
    });
    const fakeHeaders = await fakeAgent.signRequest("GET", "/api/v1/corridor-intel", "");
    const res = await verifySelfAgentRequest({
      headers: new Headers(fakeHeaders),
      method: "GET",
      url: "https://clear402.local/api/v1/corridor-intel",
    });
    assert.equal(res.allowed, false);
    assert.equal(res.status, 403);
    assert.equal(res.code, "SELF_AGENT_ID_UNVERIFIED");
    console.log("[PASS] 2. Random unregistered EOA signature rejected onchain with HTTP 403");
    passed++;
  }

  // Test 3: Self Agent ID tiered policy engine (Priority vs Standard)
  {
    const priority = evaluateAgentPolicy({
      allowed: true,
      status: 200,
      code: "VERIFIED_SELF_AGENT",
      agentAddress: "0x1111111111111111111111111111111111111111",
      agentId: "42",
      agentCount: "1",
      registry: "0xaC3DF9ABf80d0F5c020C06B04Cced27763355944",
    });
    assert.equal(priority.tier, "VERIFIED_PRIORITY");
    assert.equal(priority.priceCngnUnits, "1000000");
    assert.equal(priority.discountPercent, 67);
    assert.equal(priority.corridorDepth, "full");

    const metered = evaluateAgentPolicy(
      {
        allowed: false,
        status: 403,
        code: "SELF_AGENT_ID_REQUIRED",
        registry: "0xaC3DF9ABf80d0F5c020C06B04Cced27763355944",
      },
      { allowMeteredFallback: true }
    );
    assert.equal(metered.tier, "UNVERIFIED_METERED");
    assert.equal(metered.priceCngnUnits, "3000000");
    assert.equal(metered.rateLimitPerMinute, 5);

    const standard = evaluateAgentPolicy({
      allowed: true,
      status: 200,
      code: "VERIFIED_SELF_AGENT",
      agentAddress: "0x1111111111111111111111111111111111111111",
      agentId: "43",
      agentCount: "3",
      registry: "0xaC3DF9ABf80d0F5c020C06B04Cced27763355944",
    });
    assert.equal(standard.tier, "VERIFIED_STANDARD");
    assert.equal(standard.priceCngnUnits, "2000000");
    assert.equal(standard.discountPercent, 33);
    assert.equal(standard.corridorDepth, "top");
    console.log("[PASS] 3. Tiered Self Agent ID policy (Priority 1 cNGN 67% off / Standard 2 cNGN / Metered 3 cNGN)");
    passed++;
  }

  // Test 4: Self-payout guard blocks agent paying itself
  {
    const selfAddr = getAgentAccount().address;
    await assert.rejects(
      () =>
        executeTaggedFxSweepAndPayout({
          buySymbol: "cNGN",
          usdtAmountHuman: "1.00",
          recipientAddress: selfAddr,
        }),
      /Self-payout blocked/
    );
    console.log("[PASS] 4. Self-payout guard blocks agent transferring to itself");
    passed++;
  }

  // Test 5: Spend-cap guard blocks over-cap Textile FX swap (> $2.00 USDt)
  {
    const randomRecipient = privateKeyToAccount(generatePrivateKey()).address;
    await assert.rejects(
      () =>
        executeTaggedFxSweepAndPayout({
          buySymbol: "cNGN",
          usdtAmountHuman: "99.00",
          recipientAddress: randomRecipient,
        }),
      /exceeds safety cap/
    );
    console.log("[PASS] 5. Spend-cap guardrail blocks over-cap FX swap ($99.00 > $2.00)");
    passed++;
  }

  // Test 6: Onchain ERC-8021 attribution verification on live Celo mainnet txs
  {
    const erc8004Tx =
      "0x876559ec8a2fbb43c1f5c0c424932401305ed80dbfb651f7ec2163e8dd89e3bf";
    const textileTx =
      "0x182a5d939280bc9fc625d7ef5a17c1d34c718098532e42d51c40de3760402326";
    const [a1, a2] = await Promise.all([
      verifyTransactionAttribution(erc8004Tx),
      verifyTransactionAttribution(textileTx),
    ]);
    assert.equal(a1.verified, true);
    assert.equal(a2.verified, true);
    assert.ok(a1.codes.includes("celo_28beb86ba178"));
    assert.ok(a2.codes.includes("celo_28beb86ba178"));
    console.log("[PASS] 6. Live Celo mainnet ERC-8021 attribution verified on ERC-8004 & Textile FX txs");
    passed++;
  }

  // Test 7: Ripio wFIAT & cNGN off-ramp link builder
  {
    const brl = buildLocalOfframpLink({ symbol: "wBRL", amount: "50", recipientAddress: "0x1234" });
    assert.ok(brl.url.includes("ramp.ripio.com"));
    assert.ok(brl.url.includes("chain=42220"));
    assert.ok(brl.url.includes("token=WBRL"));
    const ngn = buildLocalOfframpLink({ symbol: "cNGN", amount: "1460" });
    assert.equal(ngn.url, "https://cngn.co");
    console.log("[PASS] 7. Ripio wFIAT + cNGN off-ramp link builder verified");
    passed++;
  }

  console.log(`\nALL ${passed}/${passed} SECURITY & MAINNET PROOF TESTS PASSED.`);
}

runTests().catch((err) => {
  console.error("TEST SUITE FAILED:", err);
  process.exit(1);
});
