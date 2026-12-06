# Clear402 - System Architecture

## 1. High-Level Data Flow

```mermaid
flowchart LR
    Agent["AI Agent / Client"] -->|"1. HTTP Request + Self Agent ID Signature"| Gate["Clear402 Middleware (withClear402)"]
    Gate -->|"2. Verify Soulbound NFT on Celo Mainnet"| SelfReg["SelfAgentRegistry (Celo 42220)"]
    SelfReg -->|"Unverified Bot"| R403["HTTP 403 SELF_AGENT_ID_REQUIRED"]
    SelfReg -->|"Verified Human-Backed Agent"| PayCheck{"3. X-PAYMENT / PAYMENT-SIGNATURE?"}
    PayCheck -->|"Missing"| R402["HTTP 402 Payment Required (USDt on Celo)"]
    PayCheck -->|"Present"| Fac["Celo Native x402 Facilitator (api.x402.celo.org)"]
    Fac -->|"EIP-3009 Gasless Settlement -> PayTo"| API["Protected API: /api/v1/corridor-intel"]
    API -->|"HTTP 200 + Live Corridor FX Payload + Receipt"| Agent
    API -->|"4. Accumulated USDt Revenue"| FX["Textile FX v2 RFQ (api.textilecredit.com/v2)"]
    FX -->|"5. Tagged Mainnet Swap (celo_28beb86ba178)"| Reactor["Textile LimitOrderReactor (Celo 42220)"]
    Reactor -->|"6. Tagged Local Stablecoin Payout (cNGN / wBRL / wARS)"| Owner["Named External API Owner Wallet"]
```

## 2. Frozen Celo Mainnet Contracts & Endpoints (Chain ID 42220)

| Component | Address / Endpoint | Purpose |
|---|---|---|
| Celo Mainnet RPC | `https://forno.celo.org` | JSON-RPC reads & signed tx broadcast |
| ERC-8004 Identity Registry | `0x8004A169FB4a3325136EB29fA0ceB6D2e539a432` | Mandatory hackathon agent identity (`register()`) |
| Self Agent ID SDK | `@selfxyz/agent-sdk` | Onchain proof-of-human verification middleware |
| Celo Native x402 Facilitator | `https://api.x402.celo.org` | `/supported`, `/verify`, `/settle` (with `X-API-Key`) |
| Textile FX RFQ API v2 | `https://api.textilecredit.com/v2` | Indicative rates, firm quotes, swap tx builder |
| Textile LimitOrderReactor | `0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3` | Atomic onchain FX swap execution |
| USDt (6 decimals) | `0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e` | x402 payment asset & Textile FX sell asset |
| cNGN (6 decimals) | `0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f` | Primary local payout stablecoin (Nigerian Naira) |
| wBRL (18 decimals) | `0xD76f5Faf6888e24D9F04Bf92a0c8B921FE4390e0` | LatAm corridor payout stablecoin (Brazilian Real) |
| wARS (18 decimals) | `0x0DC4F92879B7670e5f4e4e6e3c801D229129D90D` | LatAm corridor payout stablecoin (Argentine Peso) |
| ERC-8021 Attribution Tag | `celo_28beb86ba178` (`@celo/attribution-tags`) | Appended to calldata of every wallet-signed tx |

## 3. API Contracts

### `GET /api/health`
Returns chain ID (`42220`), agent address, live CELO/USDt/cNGN balances, ERC-8004 agent ID, attribution tag, facilitator status, and external recipient configuration status.

### `GET /api/v1/corridor-intel` (Protected by `withClear402`)
- Step 1 (Self Agent ID Gate): Verifies Self Agent ID request headers against Celo mainnet `SelfAgentRegistry`.
  - Missing headers -> `403 { error: "SELF_AGENT_ID_REQUIRED", ... }`
  - Invalid/unregistered signer -> `403 { error: "SELF_AGENT_ID_UNVERIFIED", ... }`
- Step 2 (x402 Payment Gate): Checks `PAYMENT-SIGNATURE` / `X-PAYMENT` header.
  - Missing -> `402` with Celo mainnet USDt EIP-3009 payment requirement (`payTo = PAYTO_ADDRESS`, `amount = "10000"` = `$0.01 USDt`).
  - Present -> Calls `POST https://api.x402.celo.org/verify` then `POST https://api.x402.celo.org/settle` with `X-API-Key`.
- Step 3 (Success `200`): Returns live Celo block height, live Textile FX corridor rates (`USDt -> cNGN`, `USDt -> wBRL`, `USDt -> wARS`), verified agent identity metadata, and x402 settlement tx hash.

### `POST /api/demo/run-gate`
Server-side live runner for the UI console (3 modes: `unverified_bot`, `verified_unpaid`, `verified_paid`) that executes real HTTP calls against `/api/v1/corridor-intel` and returns the full HTTP status, headers, latency, and JSON body so judges can test all 3 states in 1 click without needing a CLI.

### `POST /api/fx/quote`
Fetches a live quote from Textile FX v2 (`USDt -> cNGN | wBRL | wARS`) for a specified USDt amount (capped at `$5.00` safety guardrail).

### `POST /api/fx/settle`
Executes a real Celo mainnet Textile FX swap with ERC-8021 tag `celo_28beb86ba178` appended to `transactions.swap.data`, submits the tx hash to Textile `/v2/rfq/{id}/submit`, and transfers the settled local stablecoin to `EXTERNAL_RECIPIENT_ADDRESS` (also tagged `celo_28beb86ba178`). Blocks if `EXTERNAL_RECIPIENT_ADDRESS` is unset or equals `AGENT_ADDRESS`.

### `GET /api/receipts`
Returns persisted proof ledger (JSON file + lazy-init store) of ERC-8004 registration, x402 settlements, Textile FX swaps, external payouts, and `buy` calls with CeloScan/8004scan links.

## 4. Security & Trust Boundaries
- Private key stays server-side in `.env.local` (gitignored); never exposed to client components.
- Per-swap spend cap (`MAX_FX_SWAP_USDT = 2.00`) enforced in code before signing.
- Self-payout prevention: payout route rejects if `EXTERNAL_RECIPIENT_ADDRESS.toLowerCase() === AGENT_ADDRESS.toLowerCase()`.
- Pre-broadcast simulation via `eth_call` before submitting Textile FX swap transactions.
