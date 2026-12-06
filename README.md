# Clear402

Drop-in verified x402 API gateway and local-currency FX settlement rail on Celo Mainnet (Chain ID 42220).

Enforces Self Agent ID proof-of-human verification before x402 payment settlement via `api.x402.celo.org`, then converts USDt revenue into local stablecoins (cNGN, wBRL, wARS) on Textile FX v2 with ERC-8021 attribution (`celo_28beb86ba178`) straight to an external API owner's wallet.

- Network: Live on Celo Mainnet (`eip155:42220`)
- Live App: Pending Vercel deploy
- Demo Video: Pending recording

## Onchain Mainnet Proof Pack

| Proof | Identifier / Value | Verification Link |
|---|---|---|
| ERC-8004 Agent Identity | Agent `#10285` (tag `celo_28beb86ba178`) | [8004scan #10285](https://8004scan.io/agents/celo/10285) / [CeloScan Tx](https://celoscan.io/tx/0x876559ec8a2fbb43c1f5c0c424932401305ed80dbfb651f7ec2163e8dd89e3bf) |
| Self Agent ID Registry | `0xaC3DF9ABf80d0F5c020C06B04Cced27763355944` | 4-tier live onchain check: 403 strict bot block, 3.00 cNGN metered unverified, 2.00 cNGN verified standard, 1.00 cNGN verified priority (67% discount) |
| Textile FX v2 Swap | `1.00 USDt -> 1,460.9626 cNGN` (`rfq_PYTdlsEZBCJt_ZJ5`, tag `celo_28beb86ba178`) | [CeloScan Tx](https://celoscan.io/tx/0x182a5d939280bc9fc625d7ef5a17c1d34c718098532e42d51c40de3760402326) |
| x402 PayTo & Settlement #1 | PayTo `0xE04De30E...Fa98` (`1.00 cNGN` via `api.x402.celo.org`, Permit2) | [CeloScan Tx](https://celoscan.io/tx/0x9c02bd71933f5418050d1dfdf8bd972dacd45884013159221af385d672be331b) |
| x402 Settlement #2 (E2E) | `3.00 cNGN` live via `/api/v1/corridor-intel?mode=metered` | [CeloScan Tx](https://celoscan.io/tx/0xf378e2d59dca5ca19d6745dc443e44ab3b91249814b5a6ff17e880f572dac150) |
| External cNGN Payout | Pending external recipient wallet outside team | Pending (`scripts/payout-external.ts`) |
| `@celo/buy` Receipt | Optional paid mainnet call | Pending |

All wallet-signed mainnet transactions append ERC-8021 attribution suffix `celo_28beb86ba178` via `@celo/attribution-tags` and pass `verifyTx()` onchain.

## Named User and Real Job Done

Solo API builders in emerging markets selling data to AI agents get hit twice: open HTTP 402 endpoints get scraped by unverified bots, and dollar stablecoin revenue stays stuck in USDt instead of settling in local currency.

Clear402 gates the API with Self Agent ID first, settles per-request x402 payments on Celo Mainnet, and sweeps revenue through Textile FX into cNGN directly to the builder's wallet.

- External recipient: Pending final confirmation of outside builder wallet address
- Payout rail: `USDt -> cNGN` via Textile FX v2 (`celo_28beb86ba178`) + direct tagged transfer (`scripts/payout-external.ts`)
- Local off-ramp: Ripio wFIAT and `cngn.co` links generated per settlement

## Architecture

```mermaid
flowchart LR
  A["AI Agent"] --> B["Self Agent ID Check (Celo Mainnet Registry)"]
  B -->|"Unverified (strict)"| C["HTTP 403 Blocked"]
  B -->|"Verified or ?mode=metered"| D["x402 Facilitator (api.x402.celo.org)"]
  D -->|"No valid payment"| E["HTTP 402 Challenge"]
  D -->|"Permit2 settled onchain"| F["HTTP 200 /api/v1/corridor-intel"]
  F --> G["Textile FX v2 (USDt -> cNGN, celo_28beb86ba178)"]
  G --> H["External Builder cNGN Wallet + Ripio Ramp"]
```

## 30-Second Judge Verification

Run against `http://localhost:3000` (or the deployed URL once live):

```bash
# 1. Strict unverified bot -> HTTP 403 SELF_AGENT_ID_REQUIRED
curl -i "http://localhost:3000/api/v1/corridor-intel"

# 2. Metered unverified caller without payment -> HTTP 402 (3.00 cNGN challenge)
curl -i "http://localhost:3000/api/v1/corridor-intel?mode=metered"

# 3. Live Celo mainnet x402 settlement -> HTTP 200 + live Textile FX rates + CeloScan tx hash
curl -s -X POST "http://localhost:3000/api/demo/run-gate" \
  -H "Content-Type: application/json" \
  -d '{"scenario":"metered_paid"}' | jq .

# 4. Inspect persisted mainnet proof ledger
curl -s "http://localhost:3000/api/receipts" | jq .
```

Agent discovery endpoints: `GET /.well-known/agent-card.json` (A2A Agent Card) and `GET /api/openapi.json` (OpenAPI 3.1).

## Drop-in Middleware

Wrap any Next.js App Router route with `withClear402` from `src/lib/clear402-middleware.ts`:

```ts
import { NextResponse } from "next/server";
import { withClear402 } from "@/lib/clear402-middleware";

export const GET = withClear402(async (_req, ctx) => {
  return NextResponse.json({
    tier: ctx.policy.tier,
    payer: ctx.payment.payer,
    settlementTx: ctx.payment.txHash,
    data: { status: "ok" },
  });
});
```

## Local Setup and Environment Variables

```bash
npm install
cp .env.example .env.local
npm run dev
npx tsx scripts/test-security.ts
```

| Variable | Purpose |
|---|---|
| `CELO_RPC_URL` / `CELO_CHAIN_ID` | Celo Mainnet RPC (`https://forno.celo.org`) and chain ID (`42220`) |
| `ATTRIBUTION_TAG` | ERC-8021 attribution tag (`celo_28beb86ba178`) |
| `AGENT_ADDRESS` / `AGENT_PRIVATE_KEY` | Gateway and Textile FX execution wallet on Celo Mainnet |
| `PAYTO_ADDRESS` | Registered x402 recipient wallet |
| `X402_FACILITATOR_URL` / `X402_FACILITATOR_API_KEY` | Celo native x402 facilitator (`https://api.x402.celo.org`) |
| `EXTERNAL_RECIPIENT_ADDRESS` / `NAME` / `ROLE` | Independent external API owner wallet receiving local cNGN payout |
| `ERC8004_AGENT_ID` | Registered ERC-8004 identity ID (`10285`) |

## License

MIT
