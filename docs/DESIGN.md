# Clear402 Design System

Light editorial finance-desk identity built on monochrome surfaces, hairline borders, single-weight typography, and one solar-lime primary action signal.

## Color Tokens

- Paper Canvas: `#ffffff`
- Warm Stone (console frame, FX panel, Built on Celo band, ticker pills): `#f4f2f0`
- Ink (primary headlines, body, text on solar-lime): `#0c0a08`
- Hushed Ink (second clause of two-tone headings, subtitles): `rgba(12, 10, 8, 0.6)`
- Ash (10px uppercase micro-labels): `#6d6c6b`
- Obsidian (full-bleed dark footer, secondary solid CTA, code block): `#1a1919`
- Solar Lime (primary execution CTAs only): `#e4f222` (hover `#f5ff78`)
- Hairline Light (on `#ffffff`): `#e5e7eb`
- Hairline Stone (on `#f4f2f0`): `rgba(33, 33, 33, 0.1)`
- HTTP Status Pills (inside live traces only):
  - 403 Blocked: `#991b1b` on `#fef2f2`, border `#fecaca`
  - 402 Payment Required: `#92400e` on `#fffbeb`, border `#fde68a`
  - 200 Settled: `#166534` on `#f0fdf4`, border `#bbf7d0`

## Typography

- Primary Sans: `Inter` (`weight: 400` only, `font-feature-settings: "ss01" on`). Hierarchy comes from size and two-tone ink contrast, never bold weights.
- Monospace: `IBM Plex Mono` (`weights: 400, 500`, `tabular-nums`) for live counters, HTTP headers, JSON traces, wallet addresses, and CeloScan hashes.
- Scale: `64px/1.0` H1, `40px/1.05` H2, `24px/1.17` H3, `18px/1.33` hero subhead, `16px/1.375` body, `14px/1.43` nav/buttons, `13px/1.46` meta, `10px/2.2` uppercase `0.06em` micro-labels.

## Geometry & Rules

- Radii: `6px` buttons/tags, `10px` inputs, `12px` warm-stone panels, `16px` white detail frames, `24px` bottom corners on the white `<main>` sheet meeting the dark `#1a1919` footer.
- Zero drop shadows, zero gradients, zero status dots, zero em dashes anywhere in copy or UI.
- Built on Celo section features the official Celo geometric emblem with calm vertical float (`5.5s`) and slow rotation (`22s`), honoring `prefers-reduced-motion`.
- Brand mark: Clear402 Gate Slash monochrome inline SVG (`src/components/BrandMark.tsx`).

## Route Architecture

- `/` Landing Page: Sticky Nav, Editorial Hero + interactive 3-state gate preview, Live Mainnet Counter Strip, Built on Celo animated section, 3-Rail Architecture + 4-Tier Policy Table, Drop-in Middleware + CTA, Dark Footer.
- `/console` Main Product Console: Live 3-State HTTP Gate & x402 Settlement Inspector + Live Textile FX v2 Local Settlement Rail (`USDt -> cNGN / wBRL / wARS`) with Ripio and `cngn.co` off-ramp links.
- `/receipts` Onchain Proof Ledger: Filterable mainnet receipt ledger backed by `GET /api/receipts` with clickable CeloScan and `8004scan.io` links.
