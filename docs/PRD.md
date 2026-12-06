# Clear402 - Product Requirements Document (PRD)

## 1. Overview
Clear402 is a drop-in verified API gateway and local-currency FX settlement rail on Celo mainnet. It protects APIs from unverified AI scraper bots using Self Agent ID (proof-of-human ERC-8004 identity), charges verified agents per request over Celo's native x402 facilitator in USDt, and converts earnings through Textile FX into local stablecoins (cNGN, wBRL, wARS) settled directly to the API owner's wallet with ERC-8021 attribution (`celo_28beb86ba178`).

## 2. Target Problem & Named User
- Pain 1 (Bot & Sybil Farming): Indie API and data operators report up to 75% automated bot traffic burning compute and free tiers. Plain x402 monetizes requests but still allows unverified sybil bots to hammer rate-limited endpoints.
- Pain 2 (Local-Currency Payout Drag): Solo builders in Nigeria and LatAm earning USD stablecoins still lose 5-10% and manual time converting into Naira or Reais.
- Named User (Real Job Done): An independent emerging-market API/data operator (external recipient wallet outside the team) who gates a live Celo Corridor & Market Rate Intelligence API behind Clear402, blocks unverified bots, earns USDt per verified agent call via x402, and receives automated cNGN settlement on Celo mainnet via Textile FX.

## 3. Hackathon Track Alignment
- Track 1: Stablecoin Corridors (Textile FX)
  - Live tagged Textile FX swap (`celo_28beb86ba178`) on Celo mainnet (USDt -> cNGN, plus corridor selector for wBRL / wARS).
  - Local stablecoin payout delivered to an external wallet outside the team.
  - ERC-8004 agent identity registered on Celo mainnet.
- Track 2: Self Agent ID (Verified Agent Payments)
  - Self Agent ID verification middleware decides which agents get served (403 for unverified bots, 402/200 for verified human-backed agents).
  - Per-request payments settled through `x402.celo.org` on Celo mainnet.

## 4. User Stories & RICE Backlog

| Priority | ID | User Story | Acceptance Criteria |
|---|---|---|---|
| P0 (Must) | US-1 | As an API owner, I want unverified bots blocked before reaching my handler | Request without valid Self Agent ID signature/NFT returns HTTP 403 JSON with `SELF_AGENT_ID_REQUIRED` and verification instructions |
| P0 (Must) | US-2 | As an API owner, I want verified agents to pay per call via Celo x402 | Self Agent ID-verified request without `X-PAYMENT` returns HTTP 402 with valid Celo x402 USDt payment requirement; retrying with valid payment settles via `x402.celo.org` and returns HTTP 200 + protected data |
| P0 (Must) | US-3 | As an emerging-market API owner, I want USDt earnings swapped via Textile FX into cNGN and sent to my local wallet | Backend fetches firm quote from `api.textilecredit.com/v2`, appends ERC-8021 tag `celo_28beb86ba178` to calldata, executes Celo mainnet swap, transfers cNGN to `EXTERNAL_RECIPIENT_ADDRESS`, and returns CeloScan tx hash |
| P0 (Must) | US-4 | As a hackathon judge, I want to test all 3 HTTP states (403, 402, 200) and trigger/inspect a real FX settlement in under 30 seconds | Interactive dark console at `/` with 3 live gate buttons, Textile FX quote + sweep panel, and live CeloScan proof links |
| P0 (Must) | US-5 | As a developer, I want to drop Clear402 into my own Next.js or Express API | Copy-pasteable `withClear402` middleware module exported in `src/lib/clear402-middleware.ts` and displayed in UI |
| P1 (Should) | US-6 | As a judge, I want to verify all onchain proofs in one place | `/receipts` page listing ERC-8004 agent ID, Self Agent ID status, x402 settlements, Textile FX swaps with `celo_28beb86ba178`, and `buy` calls with direct CeloScan/8004scan links |
| P2 (Stretch) | US-7 | As an agent operator, I want the protected API to enrich data using a real paid `buy` (`usebuy.ai`) call | Optional `buy` service call recorded on mainnet for real-use bonus credit |

## 5. Non-Functional Requirements & Guardrails
- Celo Mainnet ONLY (Chain ID 42220). No testnet-only flows.
- Every onchain transaction sent by our wallet carries the ERC-8021 attribution suffix `celo_28beb86ba178`.
- Zero hardcoded private keys or API secrets in source code; `.env.local` gitignored.
- Production build (`npx next build`) and curl endpoint tests must pass before QA sign-off.
- UI tone: Agentic DevTool (Linear/Vercel dark `#0A0B0D`, crisp 1px borders, monospace hashes, zero gradients, zero status dots).

## 6. Out of Scope (Thin Full V1)
- Multi-tenant user accounts, OAuth login, or database billing dashboards.
- Bank off-ramp KYC integrations (settlement stops at onchain local stablecoin cNGN/wBRL/wARS, with optional Ripio ramp link).
- Agent Vault card checkout and Altana KeyStore session keys (keeping focus strictly on the 2-track win cap).

## 7. Success Metrics (KPIs)
- >= 1 verified ERC-8004 registration tx on Celo mainnet (visible on `8004scan.io`).
- >= 1 real HTTP 403 block, HTTP 402 challenge, and HTTP 200 paid x402 settlement on Celo mainnet.
- >= 1 tagged Textile FX swap (`celo_28beb86ba178`) + local stablecoin payout to an independent external wallet on Celo mainnet.
- Clean `npx next build` and live deployed URL with zero console errors.
