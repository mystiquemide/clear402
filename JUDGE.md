# Clear402 Judge Verification Guide

This runbook verifies Clear402 on Celo Mainnet (Chain ID `42220`) in under 2 minutes.

- Repo: [mystiquemide/clear402](https://github.com/mystiquemide/clear402)
- Tracks Entered: Stablecoin Corridors (Textile FX) and Self Agent ID (Verified Agent Payments)
- ERC-8004 Identity: [`#10285` on 8004scan](https://8004scan.io/agents/celo/10285)
- ERC-8021 Attribution Tag: `celo_28beb86ba178`
- PayTo Wallet: `0xE04De30EBb6fb4C6Dc22F6EF58Ee0e8Dd14EFa98`

---

## Step 1: 30-Second Onchain Audit (No Local Setup Needed)

Click these four Celo Mainnet records to confirm real mainnet execution and ERC-8021 attribution:

1. ERC-8004 Agent Registration (`#10285`):
   - Profile: https://8004scan.io/agents/celo/10285
   - Tx: https://celoscan.io/tx/0x876559ec8a2fbb43c1f5c0c424932401305ed80dbfb651f7ec2163e8dd89e3bf
   - What to check: Confirmed on Celo Mainnet registry `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432` with ERC-8021 suffix `celo_28beb86ba178` in calldata.

2. Textile FX v2 Swap (`1.00 USDt -> 1,460.9626 cNGN`):
   - Tx: https://celoscan.io/tx/0x182a5d939280bc9fc625d7ef5a17c1d34c718098532e42d51c40de3760402326
   - What to check: Block `84661247`, RFQ `rfq_PYTdlsEZBCJt_ZJ5`, filled through Textile `LimitOrderReactor` (`0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3`) with ERC-8021 suffix `celo_28beb86ba178`.

3. Celo Native x402 Facilitator Settlements (`api.x402.celo.org`, Permit2):
   - Settlement #1 (`1.0000 cNGN`): https://celoscan.io/tx/0x9c02bd71933f5418050d1dfdf8bd972dacd45884013159221af385d672be331b
   - Settlement #2 (`3.0000 cNGN`, live E2E via `/api/v1/corridor-intel?mode=metered`, block `84666701`): https://celoscan.io/tx/0xf378e2d59dca5ca19d6745dc443e44ab3b91249814b5a6ff17e880f572dac150
   - What to check: Buyer `0x90032D16D735f7aF2273C87901F1a0138f391410` settled `cNGN` directly to registered PayTo `0xE04De30EBb6fb4C6Dc22F6EF58Ee0e8Dd14EFa98`.

4. External Recipient cNGN Payout (`100 cNGN` to Bayo):
   - Recipient: `0x50498a61d20cbfa19a74c2d46302a6c0f41f1720` (independent wallet outside team)
   - Tx: https://celoscan.io/tx/0x99cc548dbff5f132e94503dc3fe613fcdb5e8b5c3d7b57b012d3d5ad89e2f19b
   - What to check: Confirmed `100 cNGN` transfer on Celo Mainnet with ERC-8021 suffix `celo_28beb86ba178` verified `true`.

---

## Step 2: 60-Second Live API Audit

Start the app locally (`npm install && npm run dev`) or replace `https://clear402.midelabs.xyz` with the deployed URL once live:

```bash
# 1. Strict Self Agent ID gate blocks unverified bot BEFORE x402 runs -> HTTP 403
curl -i "https://clear402.midelabs.xyz/api/v1/corridor-intel"

# 2. Metered route allows unverified caller at 3x surcharge (3.00 cNGN) -> HTTP 402
curl -i "https://clear402.midelabs.xyz/api/v1/corridor-intel?mode=metered"

# 3. Live Celo mainnet Permit2 x402 settlement -> HTTP 200 + live Textile FX rates + CeloScan tx hash
curl -s -X POST "https://clear402.midelabs.xyz/api/demo/run-gate" \
  -H "Content-Type: application/json" \
  -d '{"scenario":"metered_paid"}' | jq .

# 4. Inspect persisted mainnet proof ledger
curl -s "https://clear402.midelabs.xyz/api/receipts" | jq .

# 5. Inspect agent discovery surfaces (A2A Agent Card + OpenAPI 3.1)
curl -s "https://clear402.midelabs.xyz/.well-known/agent-card.json" | jq .
curl -s "https://clear402.midelabs.xyz/api/openapi.json" | jq .
```

Expected results:
- Call 1 returns `403` with `SELF_AGENT_ID_REQUIRED` and `tier: "BLOCKED_BOT"`.
- Call 2 returns `402` with `PAYMENT-REQUIRED` header requesting `3.00 cNGN` on `eip155:42220`.
- Call 3 returns `200` with a live CeloScan settlement tx hash, current Celo block number, and live Textile FX indicative rates.

---

## Step 3: 30-Second Automated Security and Attribution Suite

```bash
npx tsx scripts/test-security.ts
```

What the 7 assertions verify:
1. Strict unverified bot receives `403`.
2. Forged random EOA signature pretending to be Self-verified is rejected onchain with `403`.
3. 4-tier Self Agent ID policy assigns `BLOCKED_BOT` (`403`), `UNVERIFIED_METERED` (`3.00 cNGN` / 5 rpm), `VERIFIED_STANDARD` (`2.00 cNGN` / 15 rpm), and `VERIFIED_PRIORITY` (`1.00 cNGN` / 60 rpm).
4. Self-payout guard blocks `EXTERNAL_RECIPIENT_ADDRESS === AGENT_ADDRESS`.
5. Textile FX spend cap rejects any swap above `$2.00 USDt`.
6. `@celo/attribution-tags` `verifyTx()` returns `true` for `celo_28beb86ba178` against live Celo Mainnet RPC on both the ERC-8004 tx and Textile FX swap tx.
7. Ripio wFIAT and `cngn.co` off-ramp URLs build cleanly for `cNGN`, `wBRL`, and `wARS`.

---

## Track-by-Track Judge Checklist

### Stablecoin Corridors (Textile FX)
- [x] Real Celo Mainnet Textile FX v2 swap (`USDt -> cNGN`) with EIP-712 `TakerControl` and `eth_call` simulation (`src/lib/textile-fx.ts`)
- [x] ERC-8021 attribution (`celo_28beb86ba178`) verified onchain via `verifyTx()`
- [x] ERC-8004 agent registered on Celo Mainnet (`#10285`)
- [x] Ripio wFIAT + `cngn.co` off-ramp links (`src/lib/ripio.ts`)
- [x] External independent recipient cNGN payout tx (`100 cNGN` to Bayo `0x50498a61...1720`, ERC-8021 verified)

### Self Agent ID (Verified Agent Payments)
- [x] Real onchain verification against Celo Mainnet `SelfAgentRegistry` (`0xaC3DF9ABf80d0F5c020C06B04Cced27763355944`) via `@selfxyz/agent-sdk` (`src/lib/self-agent-id.ts`)
- [x] Self Agent ID runs BEFORE x402 and governs access, rate limits, data depth, and 67% discount (`src/lib/agent-policy.ts`, `src/lib/clear402-middleware.ts`)
- [x] Real Celo native x402 settlements via `https://api.x402.celo.org` (`src/lib/x402.ts`)
- [x] Reusable `withClear402()` middleware for any Next.js App Router route

---

## Honest Note on Self Agent ID Passport Testing

The solo builder does not own an NFC biometric passport to mint a Self Agent ID NFT for our own test wallet. Rather than faking verification, Clear402 queries the real Celo Mainnet `SelfAgentRegistry` on every request:
- Unverified callers are blocked (`403`) on the strict route or charged the 3x metered surcharge (`3.00 cNGN`, 5 req/min) on `?mode=metered`.
- Any judge or agent holding a real Self Agent ID NFT on Celo Mainnet can sign a request to `/api/v1/corridor-intel` and immediately unlock the `VERIFIED_STANDARD` (`2.00 cNGN`) or `VERIFIED_PRIORITY` (`1.00 cNGN`, 67% discount, 60 req/min, full FX depth + Ripio links) tier live.
