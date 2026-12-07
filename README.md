# Clear402

Drop-in verified x402 API gateway and local-currency FX settlement rail on Celo Mainnet.

- Live App: https://clear402.midelabs.xyz
- Live Gateway Workspace: https://clear402.midelabs.xyz/console
- Mainnet Log: https://clear402.midelabs.xyz/receipts
- Network: Celo Mainnet (`eip155:42220`, Chain ID `42220`)
- Onchain Identity: [ERC-8004 `#10285`](https://8004scan.io/agents/celo/10285)
- Attribution Tag: `celo_28beb86ba178` (ERC-8021)
- Verification Runbook: [JUDGE.md](./JUDGE.md)
- Demo Video: Pending upload

---

## The Problem

Independent API builders selling real-time data to AI agents run into two broken rails at the same time:

1. Open HTTP 402 endpoints cannot separate human-backed agents from scraper swarms. Standard x402 proves a wallet can pay a fraction of a cent, not that a verified human stands behind the caller. Automated scrapers can drain upstream quotas and abuse cheap per-request pricing.
2. Dollar stablecoin revenue stays trapped in USDt. Even after an agent pays onchain, an API operator in Lagos, Sao Paulo, or Buenos Aires still has to manually quote, bridge, and swap USDt into local stablecoins (`cNGN`, `wBRL`, `wARS`) before spending or off-ramping locally.

## The Solution

Clear402 closes both gaps inside a single HTTP request lifecycle on Celo Mainnet:

1. Proof-of-Human Gate First (Self Agent ID): Every request to `/api/v1/corridor-intel` is verified against the Celo Mainnet `SelfAgentRegistry` (`0xaC3DF9ABf80d0F5c020C06B04Cced27763355944`) before any payment facilitator call runs. Strict routes reject unverified bots with `HTTP 403`. Metered routes apply a 4-tier policy: unverified callers pay a 3x surcharge (`3.00 cNGN`, 5 req/min), while Self-verified agents get a 67% discount (`1.00 cNGN`, 60 req/min) and full FX depth.
2. Per-Request Settlement via Celo Native x402: Passing callers receive an `HTTP 402` Permit2 challenge and settle directly on Celo Mainnet through `https://api.x402.celo.org` (`@x402/evm`), with server-side replay protection on every settled payload.
3. Local-Currency Settlement via Textile FX v2: Earned USDt is quoted and swapped on Textile FX v2 (`USDt -> cNGN`, `wBRL`, or `wARS`) using EIP-712 `TakerControl` signatures, `eth_call` pre-flight simulation, and ERC-8021 calldata attribution (`celo_28beb86ba178`), then paid out directly to the API owner's external local-currency wallet alongside Ripio wFIAT and `cngn.co` off-ramp links.

## About Clear402

Clear402 is built as composable gateway middleware for Celo's agent economy. Any Next.js App Router developer can protect a route in under 10 lines by wrapping their handler with `withClear402()`.

Design boundaries:
- No user accounts, OAuth flows, or API key databases. Cryptographic Self Agent ID headers and x402 Permit2 payment proofs handle auth and billing per request.
- No custodial balances. Payments settle directly to `PAYTO_ADDRESS` and sweep straight to the API owner's external local-currency wallet.
- Mainnet only. Every contract query, x402 settlement, ERC-8004 registration, Textile FX swap, and external payout executes on Celo Mainnet (`42220`).

### Why No Custom Smart Contracts

Clear402 intentionally deploys zero custom Solidity contracts. Every onchain primitive it needs already exists as an audited, canonical contract on Celo Mainnet:

- `SelfAgentRegistry` (`0xaC3DF9ABf80d0F5c020C06B04Cced27763355944`) for proof-of-human NFT verification
- `ERC-8004 Identity Registry` (`0x8004A169FB4a3325136EB29fA0ceB6D2e539a432`) for Clear402's public onchain identity (`#10285`)
- `Permit2` (`0x000000000022D473030F116dDEE9F6B43aC78BA3`) for gasless/delegated x402 token transfers settled by `api.x402.celo.org`
- `Textile LimitOrderReactor` (`0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3`) for firm EIP-712 `TakerControl` FX swaps
- Canonical Celo ERC-20 stablecoins (`USDt`, `cNGN`, `wBRL`, `wARS`) with ERC-8021 calldata attribution (`celo_28beb86ba178`)

Writing a bespoke vault or proxy contract on top of these would introduce unaudited smart-contract risk, custodial surface area, and extra gas cost without adding functionality. Composing Celo's canonical contracts directly keeps funds non-custodial from agent to external recipient.

---

## Who This Is Built For

Clear402 is built for independent emerging-market API operators (starting with Nigerian developer API builders) who monetize data endpoints for AI agents and pay local operating costs in Naira.

Instead of managing API keys, fighting scraper traffic, and manually converting USDt revenue, the operator wraps their endpoint with `withClear402()`, collects verified x402 fees, and receives settled `cNGN` directly in their own wallet.

- Verified external payout: Sent `100 cNGN` directly to Bayo (`0x50498a61d20cbfa19a74c2d46302a6c0f41f1720`, independent outside wallet) on Celo Mainnet with ERC-8021 tag `celo_28beb86ba178` verified `true` ([CeloScan Tx](https://celoscan.io/tx/0x99cc548dbff5f132e94503dc3fe613fcdb5e8b5c3d7b57b012d3d5ad89e2f19b)).
- Self-payout protection: `scripts/payout-external.ts` and `src/lib/textile-fx.ts` enforce `EXTERNAL_RECIPIENT_ADDRESS !== AGENT_ADDRESS` so the gateway cannot pay itself.

---

## Mainnet Transactions and Canonical Contracts

### Confirmed Celo Mainnet Transactions (`data/receipts.json`)

| Record | Details | Verification |
|---|---|---|
| ERC-8004 Identity | Agent `#10285` registered on `0x8004A169...a432`, owner `0xE04De30E...Fa98`, ERC-8021 `celo_28beb86ba178` verified `true` | [8004scan #10285](https://8004scan.io/agents/celo/10285) / [CeloScan Tx](https://celoscan.io/tx/0x876559ec8a2fbb43c1f5c0c424932401305ed80dbfb651f7ec2163e8dd89e3bf) |
| Textile FX v2 Swap | `1.00 USDt -> 1,460.9626 cNGN`, RFQ `rfq_PYTdlsEZBCJt_ZJ5`, block `84661247`, ERC-8021 `celo_28beb86ba178` verified `true` | [CeloScan Tx](https://celoscan.io/tx/0x182a5d939280bc9fc625d7ef5a17c1d34c718098532e42d51c40de3760402326) |
| External cNGN Payout | `100 cNGN` to Bayo (`0x50498a61d20cbfa19a74c2d46302a6c0f41f1720`), ERC-8021 `celo_28beb86ba178` verified `true` | [CeloScan Tx](https://celoscan.io/tx/0x99cc548dbff5f132e94503dc3fe613fcdb5e8b5c3d7b57b012d3d5ad89e2f19b) |
| x402 Settlement #1 | `1.0000 cNGN` via `https://api.x402.celo.org` (Permit2), buyer `0x90032D16...1410` -> PayTo `0xE04De30E...Fa98` | [CeloScan Tx](https://celoscan.io/tx/0x9c02bd71933f5418050d1dfdf8bd972dacd45884013159221af385d672be331b) |
| x402 Settlement #2 (E2E) | `3.0000 cNGN` live via `/api/v1/corridor-intel?mode=metered`, block `84666701` | [CeloScan Tx](https://celoscan.io/tx/0xf378e2d59dca5ca19d6745dc443e44ab3b91249814b5a6ff17e880f572dac150) |
| `@celo/buy` Interop | `npx @celo/buy quote "https://clear402.midelabs.xyz/api/v1/corridor-intel?mode=metered"` parses live x402 v2 offer cleanly | CLI Verified |

### Canonical Celo Mainnet Contracts Used (`Chain ID 42220`)

| Contract | Address | Explorer |
|---|---|---|
| ERC-8004 Identity Registry | `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432` | [CeloScan](https://celoscan.io/address/0x8004A169FB4a3325136EB29fA0ceB6D2e539a432) |
| Self Agent Registry | `0xaC3DF9ABf80d0F5c020C06B04Cced27763355944` | [CeloScan](https://celoscan.io/address/0xaC3DF9ABf80d0F5c020C06B04Cced27763355944) |
| Textile LimitOrderReactor | `0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3` | [CeloScan](https://celoscan.io/address/0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3) |
| Permit2 | `0x000000000022D473030F116dDEE9F6B43aC78BA3` | [CeloScan](https://celoscan.io/address/0x000000000022D473030F116dDEE9F6B43aC78BA3) |
| USDt (6 decimals) | `0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e` | [CeloScan](https://celoscan.io/token/0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e) |
| cNGN (6 decimals) | `0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f` | [CeloScan](https://celoscan.io/token/0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f) |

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

### End-to-End Request and Settlement Sequence

```mermaid
sequenceDiagram
  autonumber
  participant Agent as Calling AI Agent
  participant GW as Clear402 Gateway (/api/v1/corridor-intel)
  participant Self as SelfAgentRegistry (Celo 42220)
  participant X402 as Celo x402 Facilitator (api.x402.celo.org)
  participant FX as Textile FX v2 (LimitOrderReactor)
  participant Owner as External API Owner Wallet

  Agent->>GW: GET /api/v1/corridor-intel
  GW->>Self: Verify request signature & active Self Agent ID NFT
  alt Unverified on strict route
    GW-->>Agent: HTTP 403 SELF_AGENT_ID_REQUIRED (BLOCKED_BOT)
  else Verified or ?mode=metered (no payment header)
    GW-->>Agent: HTTP 402 PAYMENT-REQUIRED (1.00 / 2.00 / 3.00 cNGN)
  else Valid Permit2 PAYMENT-SIGNATURE header
    GW->>X402: POST /verify + POST /settle (eip155:42220)
    X402-->>GW: Confirmed Celo Mainnet tx hash
    GW-->>Agent: HTTP 200 Live corridor FX data + CeloScan tx hash
  end
  GW->>FX: Firm USDt -> cNGN/wBRL/wARS quote + EIP-712 TakerControl + eth_call
  FX-->>Owner: Local stablecoin payout tagged ERC-8021 (celo_28beb86ba178)
```

### 4-Tier Access and Pricing Policy

| Tier | Condition | Price per Call | Rate Limit | Response Payload |
|---|---|---|---|---|
| `BLOCKED_BOT` | Unverified caller on strict route | Blocked (`HTTP 403`) | `0 req/min` | None |
| `UNVERIFIED_METERED` | Unverified caller on `?mode=metered` | `3.00 cNGN` (3x surcharge) | `5 req/min` | Basic indicative corridor rates |
| `VERIFIED_STANDARD` | Active Self Agent ID NFT on Celo Mainnet | `2.00 cNGN` | `15 req/min` | Standard corridor rates + liquidity |
| `VERIFIED_PRIORITY` | Self Agent ID with stronger proof-of-human attestation | `1.00 cNGN` (67% discount) | `60 req/min` | Full Textile FX depth + Ripio/cNGN off-ramp links |

### Protocol Stack and Responsibilities

Each protocol sits in the critical execution path for Clear402's stablecoin corridor and verified agent payment flows:

| Layer | Protocol / SDK | Code Location | Role in Pipeline |
|---|---|---|---|
| Identity Verification | Self Agent ID (`@selfxyz/agent-sdk` + `0xaC3D...5944`) | `src/lib/self-agent-id.ts`, `src/lib/agent-policy.ts` | Recovers request signatures and queries Celo Mainnet `SelfAgentRegistry` before payment runs, governing bot blocking (`403`), rate limits, and 67% verified discounts |
| Per-Request Payments | Celo Native x402 (`@x402/evm` + `api.x402.celo.org`) | `src/lib/x402.ts`, `src/lib/clear402-middleware.ts` | Issues `HTTP 402` challenges, verifies Permit2 authorizations, tracks replay hashes, and settles cNGN onchain to `PAYTO_ADDRESS` |
| Local FX Execution | Textile FX v2 (`api.textilecredit.com/v2` + `LimitOrderReactor`) | `src/lib/textile-fx.ts`, `src/app/api/fx/*` | Fetches live `USDt -> cNGN/wBRL/wARS` quotes, signs EIP-712 `TakerControl` proofs, runs `eth_call` pre-flight simulation, and executes swaps |
| Agent Discovery | ERC-8004 Identity Registry (`#10285`) | `scripts/register-erc8004.ts`, `src/app/.well-known/agent-card.json/route.ts` | Anchors Clear402's public onchain identity on `8004scan.io` and serves A2A Agent Card + OpenAPI 3.1 metadata |
| Transaction Attribution | ERC-8021 (`@celo/attribution-tags`, `celo_28beb86ba178`) | `src/lib/attribution.ts`, `src/lib/celo.ts` | Appends the ERC-8021 suffix to every wallet-signed transaction and verifies inclusion onchain via `verifyTx()` |
| Local Fiat Off-Ramp | Ripio wFIAT & `cngn.co` | `src/lib/ripio.ts` | Generates corridor-specific off-ramp URLs (`wBRL`, `wARS`, `cNGN`) for settled local payouts |

---

## API Reference

| Method & Path | Purpose | Key Params / Body | Status Codes |
|---|---|---|---|
| `GET /api/v1/corridor-intel` | Protected Celo corridor intelligence endpoint wrapped in `withClear402()` | Optional `?mode=metered`, optional Self Agent ID headers (`x-self-agent-signature`, `x-self-agent-timestamp`), `PAYMENT-SIGNATURE` header | `403`, `402`, `429`, `200` |
| `POST /api/demo/run-gate` | Executes live 3-state gate requests against `/api/v1/corridor-intel` | `{"mode": "unverified_bot" \| "metered_unpaid" \| "metered_paid"}` | `200` (returns upstream status, latency, headers, JSON body) |
| `POST /api/fx/quote` | Fetches live indicative `USDt -> cNGN/wBRL/wARS/wMXN/wCOP` quote from Textile FX v2 | `{"buySymbol": "cNGN", "usdtAmount": "1.00"}` | `200`, `400`, `500` |
| `POST /api/fx/settle` | Runs EIP-712 `TakerControl`, `eth_call` simulation, ERC-8021 tagged swap, and non-self-payout check | `{"buySymbol": "cNGN", "usdtAmount": "1.00", "recipientAddress": "0x..."}` | `200`, `400` |
| `GET /api/receipts` | Returns all persisted Celo Mainnet receipts from `data/receipts.json` | None | `200` |
| `GET /api/health` | Returns live Celo Mainnet RPC balances, Self status, ERC-8004 ID, and Textile corridor levels | None | `200`, `500` |
| `GET /.well-known/agent-card.json` | A2A Agent Card advertising Clear402 identity, pricing tiers, and endpoints | None | `200` |
| `GET /api/openapi.json` | OpenAPI 3.1 specification for machine-readable agent integration | None | `200` |

### Response Headers Returned by `withClear402()`
- `x-clear402-stage`: `SELF_AGENT_ID_BLOCKED`, `X402_PAYMENT_REQUIRED`, or `SETTLED`
- `x-clear402-tier`: `BLOCKED_BOT`, `UNVERIFIED_METERED`, `VERIFIED_STANDARD`, or `VERIFIED_PRIORITY`
- `x-clear402-ratelimit`: Active sliding-window rate limit (e.g. `0 req/min`, `5 req/min`, `60 req/min`)
- `x-clear402-tx`: Confirmed Celo Mainnet settlement tx hash on `HTTP 200`
- `PAYMENT-REQUIRED`: Base64-encoded x402 v2 Permit2 payment requirement on `HTTP 402`

---

## Live Verification Commands

A full 2-minute verification runbook is also available in [JUDGE.md](./JUDGE.md). Run directly against the live production deployment at `https://clear402.midelabs.xyz`:

```bash
# 1. Strict unverified bot -> HTTP 403 SELF_AGENT_ID_REQUIRED
curl -i "https://clear402.midelabs.xyz/api/v1/corridor-intel"

# 2. Metered unverified caller without payment -> HTTP 402 (3.00 cNGN challenge)
curl -i "https://clear402.midelabs.xyz/api/v1/corridor-intel?mode=metered"

# 3. Live Textile FX v2 quote (USDt -> cNGN)
curl -s -X POST "https://clear402.midelabs.xyz/api/fx/quote" \
  -H "Content-Type: application/json" \
  -d '{"buySymbol":"cNGN","usdtAmount":"1.00"}' | jq .

# 4. Inspect live mainnet proof ledger and agent discovery metadata
curl -s "https://clear402.midelabs.xyz/api/receipts" | jq .
curl -s "https://clear402.midelabs.xyz/.well-known/agent-card.json" | jq .
curl -s "https://clear402.midelabs.xyz/api/openapi.json" | jq .

# 5. Verify @celo/buy x402 v2 quote compatibility
npx -y @celo/buy quote "https://clear402.midelabs.xyz/api/v1/corridor-intel?mode=metered"

# 6. Run the 7-point local security and onchain ERC-8021 verification suite
npx tsx scripts/test-security.ts
```

---

## Screens and Walkthrough

All screenshots below are captured at 2x `1440x900` against the production Next.js build.

### 1. Landing Overview and Live Gate Preview (`/`)

<img src="./docs/screenshots/01-landing-gateway.png" alt="Clear402 Landing Page and Live 3-State Gate Preview" width="100%" />

- Opens with the Celo Mainnet status strip (`Chain ID 42220`, `ERC-8004 #10285`, `celo_28beb86ba178`), two-tone editorial hero, and direct paths into the Live Gateway (`/console`) and Mainnet Log (`/receipts`).
- Embeds an interactive 3-state gate tester directly on the landing page, followed by the live mainnet activity counter strip, the animated Built on Celo section, the 3-rail architecture + 4-tier policy table, copyable `withClear402()` middleware, and the landing-only dark footer.

### 2. Live Gateway Workspace (`/console`)

<img src="./docs/screenshots/02-live-gateway-console.png" alt="Clear402 Live Gateway 2D Cross-Labeled Matrix with Live HTTP 403 Trace and Textile FX Quote" width="100%" />

- Dedicated operational workspace with its own compact top bar (`Back` to `/`, single route-aware switch to `Mainnet Log`, zero footer).
- Structured as a 2D cross-labeled matrix table (horizontal stages `01 Identity gate`, `02 Payment challenge`, `03 x402 settlement`, `04 Local FX sweep` crossed with vertical layers `Protocol`, `Rule & inputs`, `Live state`, `Trace & proof`, `Action`), collapsing into a zero-horizontal-scroll tabbed 2-column matrix on mobile (`375px`).
- Fires live requests against `/api/v1/corridor-intel` and `/api/fx/quote`, rendering inline latency, HTTP status, Textile FX output, expandable JSON trace drawer with `Copy curl`, and Ripio / `cngn.co` off-ramp links.

### 3. Mainnet Log (`/receipts`)

<img src="./docs/screenshots/03-mainnet-log.png" alt="Clear402 Mainnet Log showing confirmed CeloScan transactions" width="100%" />

- Backed by `GET /api/receipts` (`data/receipts.json`) with category filters (`All Transactions`, `x402 Payments`, `Textile FX Swaps`, `ERC-8004 Identity`, `External Payouts`) and live refresh.
- Lists every confirmed Celo Mainnet hash (including ERC-8004 `#10285`, Textile FX swap, x402 settlements, and Bayo's `100 cNGN` payout) with verified `celo_28beb86ba178` ERC-8021 badges and direct CeloScan links.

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

## Mainnet Engineering Notes

Real Celo Mainnet edge cases encountered and resolved during implementation:

1. EIP-7702 Delegation vs. Permit2 `ecrecover`: Our treasury/PayTo wallet (`0xE04De30E...Fa98`) has an EIP-7702 delegation designator (`0xef0100...`), which causes Permit2 and EIP-3009 signature verification to route through `isValidSignature()` instead of standard EOA `ecrecover()`. We separated roles cleanly: `0xE04De30E...Fa98` acts as Gateway/PayTo/ERC-8004 `#10285`, while a dedicated pure EOA (`0x90032D16...1410`, Permit2-approved) acts as the x402 buyer agent.
2. Celo Native Facilitator Auth Headers: `api.x402.celo.org` rejected requests that sent both `Authorization: Bearer` and `X-API-Key`. Sending strictly `Authorization: Bearer` resolved settlement cleanly on Celo Mainnet.
3. RPC Replica Lag After Textile FX Swaps: Immediately reading `balanceOf` after `waitForTransactionReceipt` on `forno.celo.org` occasionally hit a 1-block-stale replica returning `0.0000` delta. `src/lib/textile-fx.ts` now falls back to the signed quote's verified `buyAmount` when the immediate replica read lags.
4. Reverse-Proxy Origin Resolution in Docker: Behind Traefik and Cloudflare, `req.nextUrl.origin` resolved to `https://localhost:3000`. `/api/demo/run-gate` now calls `http://127.0.0.1:${PORT}` internally while `agent-card.json` and `openapi.json` resolve the public URL from `x-forwarded-host` and `x-forwarded-proto`.

---

## Built With

### Frameworks, SDKs, and Infrastructure
- Application: Next.js 16 (App Router, Turbopack), React 19, TypeScript 5.7, Tailwind CSS v4, `lucide-react`
- Blockchain & Identity: `viem` 2.23, `@selfxyz/agent-sdk`, `@celo/attribution-tags` (ERC-8021), ERC-8004 Identity Registry
- Payments & FX: `@x402/evm`, `@x402/core`, Celo native x402 facilitator (`https://api.x402.celo.org`), Textile FX v2 (`https://api.textilecredit.com/v2`), Ripio wFIAT, `cngn.co`
- Deployment: Node 22 multi-stage `Dockerfile` on Dokploy with Cloudflare HTTPS (`https://clear402.midelabs.xyz`)

### Repository Layout
- `src/lib/celo.ts`: Celo Mainnet `viem` clients, contract constants, `withAttribution("celo_28beb86ba178")`, balance readers
- `src/lib/attribution.ts`: ERC-8021 calldata tagging and live onchain `verifyTx()` verification
- `src/lib/self-agent-id.ts`: `SelfAgentVerifier` wired to Celo Mainnet `SelfAgentRegistry`
- `src/lib/agent-policy.ts`: 4-tier access, pricing, rate-limit, and payload-depth policy engine
- `src/lib/x402.ts`: `@x402/evm` Permit2 signer, `api.x402.celo.org` `/verify` and `/settle` client, replay tracking
- `src/lib/clear402-middleware.ts`: Reusable `withClear402()` wrapper for Next.js App Router handlers
- `src/lib/textile-fx.ts`: Textile FX v2 quote, EIP-712 `TakerControl` signing, reactor pre-approval, `eth_call` simulation, `$2.00` spend cap, self-payout guard
- `src/lib/ripio.ts`: Ripio wFIAT (`wBRL`, `wARS`) and `cngn.co` off-ramp link builder
- `src/lib/receipts.ts`: Persistent mainnet proof ledger (`data/receipts.json`)
- `src/components/`: `SiteHeader.tsx`, `SiteFooter.tsx`, `WorkspaceBar.tsx`, `BrandMark.tsx`, `LiveGateInspector.tsx`, `GatewayLadder.tsx`, `ReceiptsLedgerClient.tsx`, `MiddlewareSnippet.tsx`
- `src/app/`: `/` landing, `/console` Live Gateway 2D matrix, `/receipts` Mainnet Log, plus all 8 API & discovery routes
- `scripts/`:
  - `scripts/register-erc8004.ts`: Registers Clear402 on Celo Mainnet ERC-8004 with ERC-8021 attribution
  - `scripts/register-self-agent.ts`: Interactive Self Agent ID registration flow (`@selfxyz/agent-sdk`)
  - `scripts/payout-external.ts`: Executes ERC-8021 tagged local-currency payout with non-self-payout enforcement
  - `scripts/verify-mainnet.ts`: Checks wallet balances, Permit2 allowances, and onchain attribution
  - `scripts/test-security.ts`: 7-point automated security and mainnet attribution verification suite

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

### Current Scope and Limitations
- Self Agent ID personal NFT: The builder does not hold an NFC biometric passport required by the Self app to mint a soulbound NFT for our own test wallet. Clear402 queries the live Celo Mainnet `SelfAgentRegistry` on every call, so any agent holding a Self Agent ID NFT unlocks the `1.00 cNGN` priority tier (67% discount, 60 req/min) directly on mainnet.
- Spend cap & custody: Built with a hard `$2.00 USDt` per-swap guardrail and non-custodial direct payout flow for hackathon mainnet execution.

### Hackathon Submission Scope
Built for the Loops House x Celo "Agents Open for Business" Hackathon, focused on two tracks:
- Stablecoin Corridors (Textile FX): Tagged mainnet Textile FX v2 swap (`USDt -> cNGN`), verified external cNGN payout to Bayo, ERC-8004 `#10285`, and Ripio/cNGN off-ramps.
- Self Agent ID (Verified Agent Payments): Live onchain Self Agent ID enforcement governing bot rejection, rate limits, and 67% x402 fee discounts settled via `api.x402.celo.org`.

---

## Local Setup and Deployment

```bash
npm install
cp .env.example .env.local
npm run typecheck
npx tsx scripts/test-security.ts
npm run dev
```

Docker production build:

```bash
docker build -t clear402 .
docker run -p 3000:3000 --env-file .env.local clear402
```

### Environment Variables

| Variable | Purpose |
|---|---|
| `CELO_RPC_URL` / `CELO_CHAIN_ID` | Celo Mainnet RPC (`https://forno.celo.org`) and chain ID (`42220`) |
| `ATTRIBUTION_TAG` | ERC-8021 attribution tag (`celo_28beb86ba178`) |
| `AGENT_ADDRESS` / `AGENT_PRIVATE_KEY` | Gateway and Textile FX execution wallet on Celo Mainnet |
| `PAYTO_ADDRESS` | Registered x402 recipient wallet (`0xE04De30E...Fa98`) |
| `X402_FACILITATOR_URL` / `X402_FACILITATOR_API_KEY` | Celo native x402 facilitator (`https://api.x402.celo.org`) |
| `BUYER_ADDRESS` / `BUYER_PRIVATE_KEY` | Pure EOA buyer wallet used by `/api/demo/run-gate` for live Permit2 settlement |
| `EXTERNAL_RECIPIENT_ADDRESS` | Independent external API owner wallet (`0x50498a61...1720`) |
| `ERC8004_AGENT_ID` | Registered ERC-8004 identity ID (`10285`) |

## License

[MIT](./LICENSE)
