# Clear402

Drop-in verified x402 API gateway and local-currency FX settlement rail on Celo Mainnet.

- Network: Celo Mainnet (`eip155:42220`, Chain ID `42220`)
- Onchain Identity: [ERC-8004 `#10285`](https://8004scan.io/agents/celo/10285)
- Attribution Tag: `celo_28beb86ba178` (ERC-8021)
- Reviewer Guide: [JUDGE.md](./JUDGE.md)
- Live App: Pending Vercel deploy
- Demo Video: Pending recording

---

## The Problem

Independent API builders selling real-time data to AI agents run into two broken rails at the same time:

1. Open HTTP 402 endpoints cannot separate human-backed agents from scraper swarms. Standard x402 proves a wallet can pay a few cents, not that a verified human stands behind the caller. Automated scrapers can drain upstream quotas and abuse cheap per-request pricing.
2. Dollar stablecoin revenue stays trapped in USDt. Even after an agent pays onchain, an API operator in Lagos, Sao Paulo, or Buenos Aires still has to manually quote, bridge, and swap USDt into local stablecoins (cNGN, wBRL, wARS) before spending or off-ramping locally.

## The Solution

Clear402 closes both gaps inside a single HTTP request lifecycle on Celo Mainnet:

1. Proof-of-Human Gate First: Every request to `/api/v1/corridor-intel` is checked against the Celo Mainnet `SelfAgentRegistry` (`0xaC3DF9ABf80d0F5c020C06B04Cced27763355944`) before any payment call runs. Strict routes reject unverified bots with `HTTP 403`. Metered routes apply a 4-tier policy: unverified callers pay a 3x surcharge (`3.00 cNGN`, 5 req/min), while Self-verified agents get a 67% discount (`1.00 cNGN`, 60 req/min) and full FX depth.
2. Per-Request Settlement via x402: Passing callers receive an `HTTP 402` challenge and settle directly on Celo Mainnet through `https://api.x402.celo.org` using Permit2 (`@x402/evm`), with replay protection on every settled payload.
3. Local-Currency Settlement via Textile FX: Earned USDt is quoted and swapped on Textile FX v2 (`USDt -> cNGN`, `wBRL`, or `wARS`) using EIP-712 `TakerControl` signatures, `eth_call` simulation, and ERC-8021 attribution (`celo_28beb86ba178`), then sent directly to the API owner's local-currency wallet alongside Ripio wFIAT and `cngn.co` off-ramp links.

## About Clear402

Clear402 is composable gateway middleware for Celo's agent economy. Any Next.js App Router builder can protect an API route in under 10 lines by wrapping their handler with `withClear402()`.

Design boundaries:
- No user accounts, OAuth flows, or API key databases. Cryptographic Self Agent ID signatures and x402 payment proofs handle auth and billing per request.
- No custodial balances. Payments settle directly to `PAYTO_ADDRESS` and sweep straight to the API owner's external wallet.
- Mainnet only. Every contract query, x402 settlement, ERC-8004 registration, and Textile FX swap executes on Celo Mainnet (`42220`).

---

## Who This Is Built For

Clear402 is built for solo emerging-market API operators (starting with Nigerian developer API builders) who monetize data endpoints for AI agents and pay local operating costs in Naira.

Instead of managing API keys, fighting scraper traffic, and manually converting USDt revenue, the operator wraps their endpoint with `withClear402()`, collects verified x402 fees, and receives settled `cNGN` directly in their own wallet.

- External recipient payout: `scripts/payout-external.ts` enforces a strict non-self-payout check (`EXTERNAL_RECIPIENT_ADDRESS !== AGENT_ADDRESS`) and tags every transfer with `celo_28beb86ba178`. Final recipient details and CeloScan tx hash will be logged here once confirmed.

---

## Mainnet Transactions and Contracts

All transactions below are confirmed on Celo Mainnet (`42220`) and recorded in [data/receipts.json](./data/receipts.json):

| Record | Details | Verification |
|---|---|---|
| ERC-8004 Identity | Agent `#10285` on `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432`, owner `0xE04De30E...Fa98`, ERC-8021 `celo_28beb86ba178` verified | [8004scan #10285](https://8004scan.io/agents/celo/10285) / [CeloScan Tx](https://celoscan.io/tx/0x876559ec8a2fbb43c1f5c0c424932401305ed80dbfb651f7ec2163e8dd89e3bf) |
| Textile FX v2 Swap | `1.00 USDt -> 1,460.9626 cNGN`, RFQ `rfq_PYTdlsEZBCJt_ZJ5`, block `84661247`, ERC-8021 `celo_28beb86ba178` verified | [CeloScan Tx](https://celoscan.io/tx/0x182a5d939280bc9fc625d7ef5a17c1d34c718098532e42d51c40de3760402326) |
| x402 Settlement #1 | `1.0000 cNGN` via `https://api.x402.celo.org` (Permit2), buyer `0x90032D16...1410` -> PayTo `0xE04De30E...Fa98` | [CeloScan Tx](https://celoscan.io/tx/0x9c02bd71933f5418050d1dfdf8bd972dacd45884013159221af385d672be331b) |
| x402 Settlement #2 | `3.0000 cNGN` live E2E via `/api/v1/corridor-intel?mode=metered`, block `84666701` | [CeloScan Tx](https://celoscan.io/tx/0xf378e2d59dca5ca19d6745dc443e44ab3b91249814b5a6ff17e880f572dac150) |
| Self Agent Registry | Live Celo Mainnet contract `0xaC3DF9ABf80d0F5c020C06B04Cced27763355944` queried per request | [CeloScan Contract](https://celoscan.io/address/0xaC3DF9ABf80d0F5c020C06B04Cced27763355944) |
| External cNGN Payout | Direct tagged cNGN transfer to outside API operator (`scripts/payout-external.ts`) | Pending recipient address |
| `@celo/buy` Call | Optional paid mainnet call via `usebuy.ai` | Pending |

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

### 4-Tier Access and Pricing Policy

| Tier | Condition | Price per Call | Rate Limit | Response Payload |
|---|---|---|---|---|
| `BLOCKED_BOT` | Unverified caller on strict route | Blocked (`HTTP 403`) | `0 req/min` | None |
| `UNVERIFIED_METERED` | Unverified caller on `?mode=metered` | `3.00 cNGN` (3x surcharge) | `5 req/min` | Basic indicative corridor rates |
| `VERIFIED_STANDARD` | Active Self Agent ID NFT on Celo Mainnet | `2.00 cNGN` | `15 req/min` | Standard corridor rates + liquidity |
| `VERIFIED_PRIORITY` | Self Agent ID with stronger proof-of-human attestation | `1.00 cNGN` (67% discount) | `60 req/min` | Full Textile FX depth + Ripio/cNGN off-ramp links |

### Protocol Architecture and Dependencies

Each onchain protocol handles a distinct stage in the request and settlement pipeline:

| Layer | Protocol / SDK | Code Location | Role in Pipeline |
|---|---|---|---|
| Identity Verification | Self Agent ID (`@selfxyz/agent-sdk` + `0xaC3D...5944`) | `src/lib/self-agent-id.ts`, `src/lib/agent-policy.ts` | Recovers request signatures and queries Celo Mainnet `SelfAgentRegistry` before payment runs, gating bot access (`403`), rate limits, and tier discounts |
| Per-Request Payments | Celo Native x402 (`@x402/evm` + `api.x402.celo.org`) | `src/lib/x402.ts`, `src/lib/clear402-middleware.ts` | Generates `HTTP 402` challenges, verifies Permit2 authorizations, prevents replay, and settles cNGN onchain to `PAYTO_ADDRESS` |
| Local FX Execution | Textile FX v2 (`api.textilecredit.com/v2` + `LimitOrderReactor`) | `src/lib/textile-fx.ts`, `src/app/api/fx/*` | Fetches live `USDt -> cNGN/wBRL/wARS` quotes, signs EIP-712 `TakerControl` proofs, runs `eth_call` pre-flight simulation, and executes swaps |
| Agent Discovery | ERC-8004 Identity Registry (`#10285`) | `scripts/register-erc8004.ts`, `src/app/.well-known/agent-card.json/route.ts` | Anchors Clear402's public onchain identity on `8004scan.io` and exposes A2A + OpenAPI 3.1 metadata |
| Transaction Attribution | ERC-8021 (`@celo/attribution-tags`, `celo_28beb86ba178`) | `src/lib/attribution.ts`, `src/lib/celo.ts` | Appends the ERC-8021 tag to every wallet-signed transaction and verifies inclusion onchain via `verifyTx()` |
| Local Fiat Off-Ramp | Ripio wFIAT & `cngn.co` | `src/lib/ripio.ts` | Produces corridor-specific off-ramp URLs (`wBRL`, `wARS`, `cNGN`) for settled payouts |

---

## Quick Verification

A complete step-by-step verification runbook is available in [JUDGE.md](./JUDGE.md). To test the live gateway locally against `http://localhost:3000`:

```bash
# 1. Strict unverified bot -> HTTP 403 SELF_AGENT_ID_REQUIRED
curl -i "http://localhost:3000/api/v1/corridor-intel"

# 2. Metered unverified caller without payment -> HTTP 402 (3.00 cNGN challenge)
curl -i "http://localhost:3000/api/v1/corridor-intel?mode=metered"

# 3. Live Celo mainnet x402 settlement -> HTTP 200 + live Textile FX rates + CeloScan tx hash
curl -s -X POST "http://localhost:3000/api/demo/run-gate" \
  -H "Content-Type: application/json" \
  -d '{"scenario":"metered_paid"}' | jq .

# 4. Inspect persisted mainnet proof ledger and agent discovery endpoints
curl -s "http://localhost:3000/api/receipts" | jq .
curl -s "http://localhost:3000/.well-known/agent-card.json" | jq .
curl -s "http://localhost:3000/api/openapi.json" | jq .

# 5. Run the 7-point security and onchain attribution suite
npx tsx scripts/test-security.ts
```

---

## Screens and Walkthrough

Full-width high-resolution screenshots (`1440x900`) will be added under `docs/screenshots/` right after the UI phase so every HTTP header, JSON payload, and CeloScan hash is legible at full scale.

### 1. Gateway Console and Live 3-State HTTP Trace (`/`)
> Screenshot: `docs/screenshots/01-gateway-console.png` (`1440x900`, pending UI build)

- Left rail runs live requests against `/api/v1/corridor-intel` across three states: Unverified Bot (`403`), Metered Unpaid (`402`), and Metered Paid via `api.x402.celo.org` (`200`).
- Right pane shows the split HTTP trace: request headers, Self Agent ID registry verdict, x402 Permit2 settlement hash with direct CeloScan link, current Celo block number, and live Textile FX rates.

### 2. Textile FX Settlement Rail (`/`)
> Screenshot: `docs/screenshots/02-textile-fx-rail.png` (`1440x900`, pending UI build)

- Requests a firm Textile FX v2 quote (`USDt -> cNGN`, `wBRL`, or `wARS`) with quote TTL countdown and `eth_call` pre-flight simulation result.
- Surfaces the verified ERC-8021 attribution tag (`celo_28beb86ba178`), settled local stablecoin amount, external recipient address, and Ripio/cNGN off-ramp links.

### 3. Onchain Proof Ledger (`/receipts`)
> Screenshot: `docs/screenshots/03-proof-ledger.png` (`1440x900`, pending UI build)

- Backed by `GET /api/receipts` (`data/receipts.json`), listing every confirmed Celo Mainnet receipt (ERC-8004 `#10285`, Textile FX swaps, x402 settlements, and external cNGN payouts) with verified attribution status and direct explorer links.

---

## Built With

### Frameworks and Libraries
- App & UI: Next.js 16 (App Router), React 19, TypeScript 5.7, Tailwind CSS v4, `lucide-react`
- Blockchain & Identity: `viem` 2.23, `@selfxyz/agent-sdk`, `@celo/attribution-tags`
- Payments & FX: `@x402/evm`, `@x402/core`, Celo native x402 facilitator (`https://api.x402.celo.org`), Textile FX v2 (`https://api.textilecredit.com/v2`), Ripio wFIAT

### Codebase Structure
- `src/lib/celo.ts`: Celo Mainnet `viem` clients, contract constants, `withAttribution("celo_28beb86ba178")`, balance readers
- `src/lib/attribution.ts`: ERC-8021 calldata tagging and live onchain `verifyTx()` verification
- `src/lib/self-agent-id.ts`: `SelfAgentVerifier` wired to Celo Mainnet `SelfAgentRegistry`
- `src/lib/agent-policy.ts`: 4-tier access, pricing, rate-limit, and payload-depth policy engine
- `src/lib/x402.ts`: `@x402/evm` Permit2 signer, `api.x402.celo.org` `/verify` and `/settle` client, replay tracking
- `src/lib/clear402-middleware.ts`: Reusable `withClear402()` wrapper for Next.js App Router handlers
- `src/lib/textile-fx.ts`: Textile FX v2 quote, EIP-712 `TakerControl` signing, reactor pre-approval, `eth_call` simulation, `$2.00` spend cap, self-payout guard
- `src/lib/ripio.ts`: Ripio wFIAT (`wBRL`, `wARS`) and `cngn.co` off-ramp link builder
- `src/lib/receipts.ts`: Persistent mainnet proof ledger (`data/receipts.json`)
- `src/app/api/v1/corridor-intel/route.ts`: Protected Celo corridor intelligence endpoint
- `src/app/api/demo/run-gate/route.ts`: Live 3-state gate runner (`unverified_bot`, `metered_unpaid`, `metered_paid`)
- `src/app/api/fx/quote/route.ts` & `src/app/api/fx/settle/route.ts`: Textile FX quote and settlement routes
- `src/app/api/receipts/route.ts` & `src/app/api/health/route.ts`: Proof ledger and service health routes
- `src/app/.well-known/agent-card.json/route.ts` & `src/app/api/openapi.json/route.ts`: A2A Agent Card and OpenAPI 3.1 spec
- `scripts/register-erc8004.ts`, `scripts/register-self-agent.ts`, `scripts/payout-external.ts`, `scripts/verify-mainnet.ts`, `scripts/test-security.ts`: Mainnet CLI scripts and automated verification suite

---

## Drop-in Middleware

Wrap any Next.js App Router handler with `withClear402` from [src/lib/clear402-middleware.ts](./src/lib/clear402-middleware.ts):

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

## Hackathon Tracks

Submitted to the Loops House x Celo "Agents Open for Business" Hackathon under two tracks:
- Stablecoin Corridors (Textile FX): Live ERC-8021-tagged Textile FX v2 swap on Celo Mainnet (`USDt -> cNGN`), ERC-8004 identity (`#10285`), Ripio/cNGN off-ramp integration, and direct external local-currency payout rail.
- Self Agent ID (Verified Agent Payments): Live onchain Self Agent ID verification governing API access, rate limits, and 67% fee discounts ahead of Celo native x402 Permit2 settlement (`api.x402.celo.org`).

---

## Verification Suite and Current Scope

### Automated Security Checks (`npx tsx scripts/test-security.ts` - 7/7 Passing)
1. Unverified bot calling strict `/api/v1/corridor-intel` receives `HTTP 403`.
2. Forged random EOA signature is rejected onchain with `HTTP 403`.
3. 4-tier policy assigns `403`, `3.00 cNGN`, `2.00 cNGN`, and `1.00 cNGN` tiers accurately.
4. Self-payout guard rejects `EXTERNAL_RECIPIENT_ADDRESS === AGENT_ADDRESS`.
5. Textile FX spend cap blocks swaps above `$2.00 USDt`.
6. Live Celo Mainnet `verifyTx()` confirms `celo_28beb86ba178` on both the ERC-8004 registration tx and Textile FX swap tx.
7. Ripio wFIAT and `cngn.co` off-ramp URLs resolve cleanly per corridor.

### Current Scope Notes
- Self Agent ID passport minting: The builder does not hold an NFC biometric passport to mint a personal Self Agent ID NFT for our test wallet. Clear402 queries the live Celo Mainnet `SelfAgentRegistry` on every call, so any agent holding a Self Agent ID NFT unlocks the `1.00 cNGN` priority tier (67% discount) directly on mainnet.
- Security posture: Built with conservative `$2.00` FX spend caps and non-custodial payout guards for hackathon mainnet execution; not formally audited for high-TVL production custody.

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
