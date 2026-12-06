# Clear402 - Design System & UX Specification

## 1. Visual Identity & Tone
- Category: Agentic DevTool (Linear/Vercel dark-first diagnostic console).
- Strictly NO gradients, NO decorative blobs, NO mascot illustrations, NO pulsing status dots, NO generic marketing fluff.
- Every element shows real state, real addresses, real HTTP status codes, and clickable CeloScan / 8004scan links.

## 2. Color Tokens
- Background: `#0A0B0D`
- Surface / Card: `#121418`
- Elevated Surface / Code Block: `#181B21`
- Border: `#232730`
- Text Primary: `#F4F5F7`
- Text Secondary: `#9BA1AE`
- Text Muted: `#646B7A`
- Action Accent (Celo Yellow): `#FCFF52` (black `#0A0B0D` text on accent buttons)
- Semantic HTTP 403 (Blocked): `#EF4444` (1px border `rgba(239,68,68,0.35)`, subtle bg `rgba(239,68,68,0.08)`)
- Semantic HTTP 402 (Payment Required): `#F59E0B` (1px border `rgba(245,158,11,0.35)`, subtle bg `rgba(245,158,11,0.08)`)
- Semantic HTTP 200 (Verified & Settled): `#22C55E` (1px border `rgba(34,197,94,0.35)`, subtle bg `rgba(34,197,94,0.08)`)

## 3. Typography
- Primary UI font: `Geist` (`next/font/google`)
- Monospace font: `Geist Mono` (`next/font/google`) for all HTTP status codes, addresses, tx hashes, token amounts, and curl snippets.

## 4. Routes & Wireframes

### Route 1: `/` (Gateway Console & Settlement Rail)
- Top Bar (56px):
  - Left: Geometric split-gate SVG mark `[|]` + `Clear402` wordmark
  - Center: Nav links (`Console`, `Receipts`)
  - Right: `Celo Mainnet (42220)` label | `Tag: celo_28beb86ba178` | `ERC-8004` link to `8004scan.io`
- Hero Strip (compact, single fold):
  - H1: "Block unverified bots. Charge verified agents via x402. Settle in local currency."
  - 3-step inline protocol rail: `01 Self Agent ID (403) -> 02 Celo x402 (402 -> 200) -> 03 Textile FX (cNGN / wBRL)`
- Main 2-Column Workspace:
  - Left Column (60%): Live 3-State Gate Tester
    - Protected endpoint display: `GET /api/v1/corridor-intel`
    - 3 crisp action buttons:
      1. `1. Send as Unverified Bot` (expects HTTP 403)
      2. `2. Send as Verified Agent (Unpaid)` (expects HTTP 402)
      3. `3. Send Verified + Pay x402 ($0.01 USDt)` (expects HTTP 200 + live CeloScan tx)
    - Live HTTP Trace Inspector: shows HTTP status badge (`403`, `402`, `200`), latency in ms, response headers, and formatted JSON payload with clickable CeloScan link.
  - Right Column (40%): Textile FX Local Settlement Rail
    - Treasury Wallet Card: live Celo mainnet balances (`CELO`, `USDt`, `cNGN`) fetched from `/api/health`.
    - Corridor selector: `USDt -> cNGN` (default), `USDt -> wBRL`, `USDt -> wARS`.
    - Amount input (default `0.10 USDt`), Named External Recipient display.
    - Action buttons: `Get Live Textile Quote` and `Sweep & Settle (Tagged celo_28beb86ba178)`.
    - Settlement Receipt box: Swap tx hash + Payout tx hash + CeloScan links + ERC-8021 tag verification badge.
- Bottom Strip: Drop-in Middleware Panel
  - Tabs: `Next.js Route Wrapper` | `cURL 30s Test`
  - Copy button + exact `withClear402` usage snippet.

### Route 2: `/receipts` (Onchain Proof Ledger)
- Summary metric strip: Total Verified Calls, Total USDt Settled, Total Local FX Paid Out, ERC-8004 ID.
- Chronological proof table: Timestamp, Type (`ERC-8004`, `x402`, `TEXTILE_FX`, `PAYOUT`, `BUY`), Corridor/Status, ERC-8021 Tag, Tx Hash (clickable CeloScan link).
- Honest empty state if no transactions have been recorded yet.
