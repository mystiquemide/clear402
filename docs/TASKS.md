# Clear402 - Execution Tasks & Build Order

Build order: Backend & Celo Mainnet primitives FIRST -> Live endpoint & mainnet tx verification -> Frontend UI -> QA & Deploy.

## Task List

- [ ] Task 1: Project Scaffold & Dependencies
  - Initialize Next.js 16 + TypeScript + Tailwind v4 in `/home/antigravity/mystiquemide/celo-hack-2`.
  - Install `viem`, `@celo/attribution-tags`, `@selfxyz/agent-sdk` (verify exact package exports in `node_modules/`).
  - Verify `npx next build` passes cleanly.

- [ ] Task 2: Celo Chain Config, ERC-8021 Attribution Helper & Onchain Proof Ledger
  - `src/lib/celo.ts`: viem public/wallet clients for Celo mainnet (42220), token addresses, ERC-20 ABI, balance readers.
  - `src/lib/attribution.ts`: `@celo/attribution-tags` wrapper appending `celo_28beb86ba178` to calldata + `verifyTx` helper.
  - `src/lib/receipts.ts`: persistent JSON proof ledger (`data/receipts.json`) with lazy-init pattern.

- [ ] Task 3: ERC-8004 Onchain Registration Script & Mainnet Execution
  - `scripts/register-erc8004.ts`: registers `0xE04De30EBb6fb4C6Dc22F6EF58Ee0e8Dd14EFa98` on Celo mainnet Identity Registry (`0x8004A169FB4a3325136EB29fA0ceB6D2e539a432`) with ERC-8021 tag `celo_28beb86ba178`.
  - Run live on Celo mainnet and record Agent ID + tx hash in `memory.md` and `data/receipts.json`.

- [ ] Task 4: Self Agent ID Verifier & Celo Native x402 Middleware
  - `src/lib/self-agent-id.ts`: real Self Agent ID verification against Celo mainnet `SelfAgentRegistry`.
  - `src/lib/x402.ts`: Celo x402 payment challenge builder + `https://api.x402.celo.org/verify` and `/settle` client using `X-API-Key`.
  - `src/lib/clear402-middleware.ts`: reusable `withClear402` wrapper enforcing Self Agent ID (403) -> x402 (402 -> 200).

- [ ] Task 5: Textile FX v2 Client & Tagged Local-Currency Settlement Rail
  - `src/lib/textile-fx.ts`: indicative price reader, firm quote request (`takerProof` EIP-191 signature), reactor pre-approval, `eth_call` simulation, ERC-8021 tagged swap execution, `/v2/rfq/{id}/submit`, and tagged local stablecoin transfer to `EXTERNAL_RECIPIENT_ADDRESS`.

- [ ] Task 6: API Routes & Live Endpoint Verification (One by One)
  - `GET /api/health`
  - `GET /api/v1/corridor-intel`
  - `POST /api/demo/run-gate`
  - `POST /api/fx/quote`
  - `POST /api/fx/settle`
  - `GET /api/receipts`
  - Test each route with live `curl` calls and verify real responses.

- [ ] Task 7: Frontend Console (`/`) & Proof Ledger (`/receipts`)
  - Dark Agentic DevTool UI matching `docs/DESIGN.md`.
  - Live 3-State Gate Tester, Textile FX Settlement Rail, Copy-Paste Middleware tab, `/receipts` ledger.
  - Verify `npx next build` passes with zero TypeScript or hydration errors.

- [ ] Task 8: Live Mainnet Proof Run, Audit, README & Deploy
  - Execute live tagged Textile FX swap (`USDt -> cNGN`) + payout to `EXTERNAL_RECIPIENT_ADDRESS`.
  - Execute >=1 paid `buy` (`usebuy.ai`) call.
  - Write judge-friendly `README.md` with Proof Pack table, Mermaid diagram, and 30-second curl test.
  - Deploy live URL and verify all endpoints.
