# Clear402

Drop-in verified x402 API gateway and local-currency FX settlement rail on Celo Mainnet.

- Network: Celo Mainnet (`eip155:42220`, Chain ID `42220`)
- ERC-8004 Agent Identity: [`#10285` on 8004scan](https://8004scan.io/agents/celo/10285)
- ERC-8021 Attribution Tag: `celo_28beb86ba178`
- Fast Verification Guide: [JUDGE.md](./JUDGE.md)
- Live App: Pending Vercel deploy (UI is built last)
- Demo Video: Pending recording

---

## The Problem

Solo API builders in emerging markets selling real-time data to AI agents run into two broken rails at the same time:

1. Open HTTP 402 endpoints cannot tell a human-backed agent from a scraper swarm. Standard x402 proves a wallet can pay a fraction of a cent, not that a verified human stands behind the agent. Unverified bots can hammer endpoints, burn upstream quotas, and abuse cheap per-request pricing.
2. Dollar stablecoin revenue stays trapped in USDt. Even when an agent pays onchain, a builder in Lagos, Sao Paulo, or Buenos Aires still has to manually bridge, quote, and convert USDt into local stablecoins (cNGN, wBRL, wARS) before they can spend or off-ramp locally.

## The Solution

Clear402 is a drop-in Next.js API gateway and settlement rail on Celo Mainnet that closes both gaps in one HTTP request lifecycle:

1. Identity Gate First (Self Agent ID): Every incoming request to `/api/v1/corridor-intel` is verified against the Celo Mainnet `SelfAgentRegistry` (`0xaC3DF9ABf80d0F5c020C06B04Cced27763355944`) before any payment facilitator call runs. Strict routes block unverified bots with `HTTP 403`. Metered routes apply a 4-tier policy that charges unverified callers a 3x surcharge (`3.00 cNGN`, 5 req/min) while giving Self-verified agents a 67% discount (`1.00 cNGN`, 60 req/min) and full FX depth.
2. Native Per-Request Settlement (Celo x402): Passing callers receive an `HTTP 402` challenge and settle on Celo Mainnet through Celo's native facilitator (`https://api.x402.celo.org`) using Permit2 (`@x402/evm`).
3. Local-Currency Sweep (Textile FX v2 + ERC-8021): Revenue in USDt is quoted and swapped on Textile FX v2 (`USDt -> cNGN`, `wBRL`, or `wARS`) with EIP-712 `TakerControl` signatures, `eth_call` pre-flight simulation, and ERC-8021 attribution (`celo_28beb86ba178`), then paid out directly to the API owner's external local-currency wallet with Ripio wFIAT and cNGN off-ramp links.

## About Clear402

Clear402 is built as composable infrastructure for the agentic economy on Celo. Any Next.js App Router developer can protect a route in under 10 lines by wrapping their handler with `withClear402()`.

What Clear402 intentionally omits:
- No user accounts, OAuth, or API key tables. Cryptographic Self Agent ID headers and x402 payment proofs replace API keys.
- No custodial balances. Revenue settles directly to the configured `PAYTO_ADDRESS` and sweeps straight to the API owner's external local-currency wallet.
- No testnet mocks or simulated transaction hashes. Every settlement, registration, and FX swap runs on Celo Mainnet (`42220`).

---

## Tracks Entered

Clear402 targets two tracks in the Loops House x Celo "Agents Open for Business" Hackathon:

### 1. Stablecoin Corridors (Textile FX)
| Requirement | Clear402 Implementation & Evidence |
|---|---|
| At least 1 tagged Textile FX swap on Celo Mainnet (`USDt <-> cNGN/IDRX/wFIAT`) | Executed live `1.00 USDt -> 1,460.9626 cNGN` swap on Textile FX v2 (`rfq_PYTdlsEZBCJt_ZJ5`, block `84661247`), verified with ERC-8021 tag `celo_28beb86ba178` ([CeloScan](https://celoscan.io/tx/0x182a5d939280bc9fc625d7ef5a17c1d34c718098532e42d51c40de3760402326)) |
| Local stablecoin payout to an independent recipient outside the team | `scripts/payout-external.ts` enforces non-self-payout guard (`EXTERNAL_RECIPIENT_ADDRESS !== AGENT_ADDRESS`) and tags payout with `celo_28beb86ba178` (live external payout pending recipient address confirmation) |
| ERC-8004 agent identity on Celo Mainnet | Registered Agent `#10285` on `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432` ([8004scan](https://8004scan.io/agents/celo/10285), [CeloScan](https://celoscan.io/tx/0x876559ec8a2fbb43c1f5c0c424932401305ed80dbfb651f7ec2163e8dd89e3bf)) |
| Local off-ramp utility | Generates corridor-specific Ripio wFIAT (`wBRL`, `wARS`) and `cngn.co` off-ramp links in `src/lib/ripio.ts` |

### 2. Self Agent ID (Verified Agent Payments)
| Requirement | Clear402 Implementation & Evidence |
|---|---|
| Service where Self Agent ID decides which agents get served, paid, or limited | `src/lib/self-agent-id.ts` + `src/lib/agent-policy.ts` enforce a live 4-tier policy against Celo Mainnet `SelfAgentRegistry` (`0xaC3DF9ABf80d0F5c020C06B04Cced27763355944`) |
| Payments settled through Celo x402 (`api.x402.celo.org`) | Live Permit2 settlements confirmed on Celo Mainnet via `api.x402.celo.org` (`1.00 cNGN` and `3.00 cNGN`, both linked below) |
| Reusable enforcement | Drop-in `withClear402()` middleware (`src/lib/clear402-middleware.ts`) enforcing Self Agent ID -> sliding-window rate limit -> dynamic x402 price -> replay protection |

---

## Onchain Mainnet Proof Pack

Every hash below is live on Celo Mainnet (`42220`) and persisted in [data/receipts.json](./data/receipts.json):

| Proof | Details | Verification |
|---|---|---|
| ERC-8004 Agent Registration | Agent `#10285` on `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432`, owner `0xE04De30E...Fa98`, ERC-8021 `celo_28beb86ba178` verified `true` | [8004scan #10285](https://8004scan.io/agents/celo/10285) / [CeloScan Tx](https://celoscan.io/tx/0x876559ec8a2fbb43c1f5c0c424932401305ed80dbfb651f7ec2163e8dd89e3bf) |
| Textile FX v2 Mainnet Swap | `1.00 USDt -> 1,460.9626 cNGN`, RFQ `rfq_PYTdlsEZBCJt_ZJ5`, block `84661247`, ERC-8021 `celo_28beb86ba178` verified `true` | [CeloScan Tx](https://celoscan.io/tx/0x182a5d939280bc9fc625d7ef5a17c1d34c718098532e42d51c40de3760402326) |
| Celo Native x402 Settlement #1 | `1.0000 cNGN` via `https://api.x402.celo.org` (Permit2), buyer `0x90032D16...1410` -> PayTo `0xE04De30E...Fa98` | [CeloScan Tx](https://celoscan.io/tx/0x9c02bd71933f5418050d1dfdf8bd972dacd45884013159221af385d672be331b) |
| Celo Native x402 Settlement #2 | `3.0000 cNGN` live E2E via `/api/v1/corridor-intel?mode=metered`, block `84666701` | [CeloScan Tx](https://celoscan.io/tx/0xf378e2d59dca5ca19d6745dc443e44ab3b91249814b5a6ff17e880f572dac150) |
| Self Agent ID Registry | Live Celo Mainnet contract `0xaC3DF9ABf80d0F5c020C06B04Cced27763355944` queried per request via `@selfxyz/agent-sdk` | [CeloScan Contract](https://celoscan.io/address/0xaC3DF9ABf80d0F5c020C06B04Cced27763355944) |
| External cNGN Payout | Independent outside-team wallet payout via `scripts/payout-external.ts` | Pending external recipient wallet |
| `@celo/buy` Mainnet Call | Optional paid call via `usebuy.ai` | Pending |

---

## Why the Sponsor Stack is Load-Bearing

Every sponsor integration in Clear402 sits directly in the execution path. Removing any one of them breaks the core flow:

| Sponsor Primitive | Exact Role in Clear402 | Code Location | What Breaks If Removed |
|---|---|---|---|
| Self Agent ID (`@selfxyz/agent-sdk`) | Verifies cryptographic request signatures and queries Celo Mainnet `SelfAgentRegistry` (`0xaC3DF9ABf80d0F5c020C06B04Cced27763355944`) before x402 runs | `src/lib/self-agent-id.ts`, `src/lib/agent-policy.ts` | Gateway loses bot blocking (`403`), tiered pricing (`3.00` vs `1.00 cNGN`), and rate-limit enforcement |
| Celo Native x402 (`@x402/evm` + `api.x402.celo.org`) | Issues `HTTP 402` challenges, verifies Permit2 payment payloads, and settles cNGN onchain to `PAYTO_ADDRESS` with replay protection | `src/lib/x402.ts`, `src/lib/clear402-middleware.ts` | API cannot monetize per-request calls without accounts or API keys |
| Textile FX v2 (`api.textilecredit.com/v2`) | Streams live corridor quotes (`USDt -> cNGN/wBRL/wARS`), signs EIP-712 `TakerControl` proofs, simulates via `eth_call`, and submits fills to `LimitOrderReactor` (`0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3`) | `src/lib/textile-fx.ts`, `src/app/api/fx/quote/route.ts`, `src/app/api/fx/settle/route.ts` | Revenue stays trapped in USDt instead of settling into local currency |
| ERC-8004 Identity Registry | Anchors Clear402's public onchain identity (`#10285`) so calling agents can discover and audit the gateway | `scripts/register-erc8004.ts`, `src/app/.well-known/agent-card.json/route.ts` | Gateway has no verifiable onchain agent record on `8004scan.io` |
| ERC-8021 Attribution (`@celo/attribution-tags`) | Appends `celo_28beb86ba178` suffix to every wallet-signed transaction and verifies it onchain with `verifyTx()` | `src/lib/attribution.ts`, `src/lib/celo.ts` | Onchain activity cannot be attributed to Clear402 or verified by Celo analytics |
| Ripio wFIAT & cNGN Off-Ramp | Builds direct corridor off-ramp links (`wBRL`, `wARS`, `cNGN`) returned inside settled API payloads and FX receipts | `src/lib/ripio.ts` | Local recipients have no direct fiat exit path from settled stablecoins |

---

## Named User and Real Job Done

- Target user: Independent emerging-market API builders (starting with Nigerian developer API operators) who sell structured data to AI agents and pay local expenses in Naira.
- Real job done: Protect a paid data endpoint from unverified bot scraping, collect per-request agent fees via Celo x402, convert USDt earnings to `cNGN` on Textile FX v2, and deliver `cNGN` straight to the builder's external wallet.
- External payout status: `scripts/payout-external.ts` is built, tested against self-payout attempts, and ready to execute once the external builder's `0x...` address is confirmed. The recipient name, role, exact cNGN amount, and CeloScan tx hash will be updated here and in `data/receipts.json`.

---

## Judge Path (2-Minute Verification)

See [JUDGE.md](./JUDGE.md) for the complete verification runbook. The shortest path to verify everything live:

1. Verify Onchain Proofs (30s): Open [8004scan #10285](https://8004scan.io/agents/celo/10285), the [Textile FX swap tx](https://celoscan.io/tx/0x182a5d939280bc9fc625d7ef5a17c1d34c718098532e42d51c40de3760402326), and the [x402 E2E settlement tx](https://celoscan.io/tx/0xf378e2d59dca5ca19d6745dc443e44ab3b91249814b5a6ff17e880f572dac150).
2. Run the 3-State Live Gate (45s):

```bash
# 1. Strict unverified bot -> HTTP 403 SELF_AGENT_ID_REQUIRED
curl -i "http://localhost:3000/api/v1/corridor-intel"

# 2. Metered unverified caller without payment -> HTTP 402 (3.00 cNGN challenge)
curl -i "http://localhost:3000/api/v1/corridor-intel?mode=metered"

# 3. Live Celo mainnet x402 settlement -> HTTP 200 + live Textile FX rates + CeloScan tx hash
curl -s -X POST "http://localhost:3000/api/demo/run-gate" \
  -H "Content-Type: application/json" \
  -d '{"scenario":"metered_paid"}' | jq .

# 4. Inspect persisted mainnet proof ledger & agent discovery
curl -s "http://localhost:3000/api/receipts" | jq .
curl -s "http://localhost:3000/.well-known/agent-card.json" | jq .
curl -s "http://localhost:3000/api/openapi.json" | jq .
```

3. Run Automated Security & Attribution Checks (30s):

```bash
npx tsx scripts/test-security.ts
```

This runs 7 live assertions: 403 unverified bot block, forged EOA signature rejection, 4-tier Self Agent ID policy verification, self-payout guard, `$2.00` FX spend cap, live onchain ERC-8021 `celo_28beb86ba178` verification on both the ERC-8004 and Textile FX transactions, and Ripio ramp link generation.

---

## Architecture

```mermaid
flowchart LR
  A["AI Agent"] --> B["Self Agent ID Gate (Celo Mainnet 0xaC3D...5944)"]
  B -->|"Unverified (strict)"| C["HTTP 403 Blocked"]
  B -->|"Verified or ?mode=metered"| D["4-Tier Policy & Sliding-Window Rate Limit"]
  D --> E["x402 Facilitator (api.x402.celo.org / Permit2)"]
  E -->|"Missing or replayed payment"| F["HTTP 402 Payment Required"]
  E -->|"Settled on Celo Mainnet"| G["HTTP 200 /api/v1/corridor-intel"]
  G --> H["Textile FX v2 (USDt -> cNGN/wBRL/wARS, celo_28beb86ba178)"]
  H --> I["External Builder Wallet + Ripio / cNGN Off-Ramp"]
```

### 4-Tier Self Agent ID Policy Matrix

| Tier | Condition | Price per Call | Rate Limit | Data Depth |
|---|---|---|---|---|
| `BLOCKED_BOT` | Unverified caller on strict route | Blocked (`HTTP 403`) | `0 req/min` | None |
| `UNVERIFIED_METERED` | Unverified caller on `?mode=metered` | `3.00 cNGN` (3x surcharge) | `5 req/min` | Basic indicative corridor rates |
| `VERIFIED_STANDARD` | Active Self Agent ID NFT on Celo Mainnet | `2.00 cNGN` | `15 req/min` | Standard corridor rates + liquidity |
| `VERIFIED_PRIORITY` | Self Agent ID with stronger proof-of-human attestation | `1.00 cNGN` (67% discount) | `60 req/min` | Full Textile FX depth + Ripio/cNGN off-ramp links |

---

## Screens and Walkthrough

Full-width high-resolution screenshots (`1440x900`) will be added to `docs/screenshots/` immediately after the UI build phase so every HTTP header, JSON trace, and CeloScan hash is readable at full scale.

### 1. Gateway Console and Live 3-State HTTP Trace (`/`)
> Screenshot slot: `docs/screenshots/01-gateway-console.png` (full-width `1440x900`, pending UI build)

- Left pane triggers three live requests against `/api/v1/corridor-intel`: Unverified Bot (`403`), Metered Unpaid (`402`), and Metered Paid via `api.x402.celo.org` (`200`).
- Right pane renders the live split HTTP trace: request headers, Self Agent ID registry verdict, x402 Permit2 settlement hash with clickable CeloScan link, current Celo block number, and live Textile FX corridor rates.

### 2. Textile FX Local Settlement Rail (`/`)
> Screenshot slot: `docs/screenshots/02-textile-fx-rail.png` (full-width `1440x900`, pending UI build)

- Fetches a live firm quote from Textile FX v2 (`USDt -> cNGN`, `wBRL`, or `wARS`) with quote TTL countdown and `eth_call` simulation status.
- Displays the ERC-8021 attribution badge (`celo_28beb86ba178`), settled local stablecoin output, external recipient address, and Ripio/cNGN off-ramp links.

### 3. Onchain Proof Ledger (`/receipts`)
> Screenshot slot: `docs/screenshots/03-proof-ledger.png` (full-width `1440x900`, pending UI build)

- Reads directly from `GET /api/receipts` (`data/receipts.json`) and lists every confirmed Celo Mainnet receipt (ERC-8004 `#10285`, Textile FX swaps, x402 settlements, external cNGN payouts) with verified ERC-8021 tags and clickable CeloScan / `8004scan.io` links.

---

## Built With (What We Used and Built)

### Core Stack and SDKs
- Runtime & Framework: Next.js 16 (App Router), React 19, TypeScript 5.7, Tailwind CSS v4
- Celo & EVM Layer: `viem` 2.23 targeting Celo Mainnet (`https://forno.celo.org`, Chain ID `42220`)
- Identity & Attribution: `@selfxyz/agent-sdk`, `@celo/attribution-tags` (ERC-8021 `celo_28beb86ba178`), ERC-8004 Identity Registry
- Payments & FX: `@x402/evm`, `@x402/core`, `https://api.x402.celo.org` (Permit2), Textile FX v2 (`api.textilecredit.com/v2`), Ripio wFIAT off-ramp builder

### Codebase Map
- `src/lib/celo.ts`: Celo Mainnet `viem` clients, contract constants, `withAttribution("celo_28beb86ba178")`, balance readers
- `src/lib/attribution.ts`: ERC-8021 suffix appending and onchain `verifyTx()` checker
- `src/lib/self-agent-id.ts`: `SelfAgentVerifier` wired to Celo Mainnet `SelfAgentRegistry`
- `src/lib/agent-policy.ts`: 4-tier policy engine (pricing, rate limits, data depth)
- `src/lib/x402.ts`: `@x402/evm` Permit2 signer + `api.x402.celo.org` `/verify` and `/settle` client + replay protection
- `src/lib/clear402-middleware.ts`: Reusable `withClear402()` route wrapper
- `src/lib/textile-fx.ts`: Textile FX v2 quote, EIP-712 `TakerControl` signing, `LimitOrderReactor` pre-approval, `eth_call` simulation, spend cap (`$2.00`), self-payout guard
- `src/lib/ripio.ts`: Ripio wFIAT (`wBRL`, `wARS`) and `cngn.co` off-ramp link builder
- `src/lib/receipts.ts`: Persistent mainnet proof ledger (`data/receipts.json`)
- `src/app/api/v1/corridor-intel/route.ts`: Protected Celo corridor intelligence endpoint
- `src/app/api/demo/run-gate/route.ts`: Live 3-state gate runner (`unverified_bot`, `metered_unpaid`, `metered_paid`)
- `src/app/api/fx/quote/route.ts` & `src/app/api/fx/settle/route.ts`: Textile FX quote and settlement endpoints
- `src/app/api/receipts/route.ts` & `src/app/api/health/route.ts`: Proof ledger and health endpoints
- `src/app/.well-known/agent-card.json/route.ts` & `src/app/api/openapi.json/route.ts`: A2A Agent Card and OpenAPI 3.1 spec
- `scripts/register-erc8004.ts`, `scripts/register-self-agent.ts`, `scripts/payout-external.ts`, `scripts/verify-mainnet.ts`, `scripts/test-security.ts`: Mainnet CLI tooling and 7-point security verification suite

---

## Drop-in Middleware

Wrap any Next.js App Router route with `withClear402` from [src/lib/clear402-middleware.ts](./src/lib/clear402-middleware.ts):

```ts
import { NextResponse } from "next/server";
import { withClear402 } from "@/lib/clear402-middleware";

export const GET = withClear402(async (_req, ctx) => {
  return NextResponse.json({
    tier: ctx.policy.tier,
    payer: ctx.payment.payer,
    settlementTx: ctx.payment.txHash,
    data: { corridor: "USDt-cNGN", status: "settled" },
  });
});
```

---

## Security Checks and Honest Limitations

### Verified by `scripts/test-security.ts` (7/7 Passing)
1. Unverified bot calling strict `/api/v1/corridor-intel` receives `HTTP 403`.
2. Random EOA forging Self Agent ID headers is rejected onchain with `HTTP 403`.
3. 4-tier policy correctly assigns `403`, `3.00 cNGN`, `2.00 cNGN`, and `1.00 cNGN` tiers.
4. Self-payout guard rejects `EXTERNAL_RECIPIENT_ADDRESS === AGENT_ADDRESS`.
5. Textile FX spend cap blocks swaps above `$2.00 USDt`.
6. Live Celo Mainnet `verifyTx()` confirms `celo_28beb86ba178` on both the ERC-8004 registration tx and Textile FX swap tx.
7. Ripio wFIAT and `cngn.co` off-ramp URLs generate cleanly per corridor.

### Honest Limitations
- Personal Self Agent ID NFT: The solo builder does not hold an NFC biometric passport required by the Self app to mint a mainnet soulbound NFT for our own test wallet. The gateway still runs real live queries against Celo Mainnet `SelfAgentRegistry` (`0xaC3DF9ABf80d0F5c020C06B04Cced27763355944`), so any judge or agent holding a Self Agent ID NFT automatically receives the `1.00 cNGN` priority tier (67% discount) on mainnet.
- Unaudited hackathon codebase: Built for the Loops House x Celo hackathon with conservative `$2.00` FX spend caps and non-custodial payout guards, not formally audited for institutional TVL.

---

## Local Setup and Environment Variables

```bash
npm install
cp .env.example .env.local
npm run typecheck
npx tsx scripts/test-security.ts
npm run dev
```

| Variable | Purpose |
|---|---|
| `CELO_RPC_URL` / `CELO_CHAIN_ID` | Celo Mainnet RPC (`https://forno.celo.org`) and chain ID (`42220`) |
| `ATTRIBUTION_TAG` | ERC-8021 attribution tag (`celo_28beb86ba178`) |
| `AGENT_ADDRESS` / `AGENT_PRIVATE_KEY` | Gateway and Textile FX execution wallet on Celo Mainnet |
| `PAYTO_ADDRESS` | Registered x402 recipient wallet (`0xE04De30E...Fa98`) |
| `X402_FACILITATOR_URL` / `X402_FACILITATOR_API_KEY` | Celo native x402 facilitator (`https://api.x402.celo.org`) |
| `X402_BUYER_PRIVATE_KEY` | Pure EOA buyer wallet used by `/api/demo/run-gate` for live Permit2 settlement |
| `EXTERNAL_RECIPIENT_ADDRESS` / `NAME` / `ROLE` | Independent external API owner wallet receiving local cNGN payout |
| `ERC8004_AGENT_ID` | Registered ERC-8004 identity ID (`10285`) |

## License

MIT
