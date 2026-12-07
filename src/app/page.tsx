import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { CeloEmblem } from "@/components/BrandMark";
import { LiveGateInspector } from "@/components/LiveGateInspector";
import { MiddlewareSnippet } from "@/components/MiddlewareSnippet";
import { listReceipts } from "@/lib/receipts";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const receipts = listReceipts();
  const x402Count = receipts.filter((r) => r.kind === "X402_SETTLEMENT").length;
  const fxSwap = receipts.find((r) => r.kind === "TEXTILE_FX_SWAP");
  const verifiedTagCount = receipts.filter((r) => r.attributionVerified).length;

  return (
    <div className="min-h-screen bg-[#1a1919]">
      <SiteHeader />

      <main id="main-content" className="rounded-b-[24px] bg-white">
        {/* Hero + Interactive Live Gate Preview */}
        <section className="mx-auto max-w-[1200px] px-6 pb-16 pt-14 sm:pt-20">
          <div className="inline-flex flex-wrap items-center gap-2 rounded-[6px] border border-[rgba(33,33,33,0.1)] bg-[#f4f2f0] px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.05em] text-[#0c0a08]">
            <span>Celo Mainnet 42220</span>
            <span className="text-[#6d6c6b]">/</span>
            <span>ERC-8004 #10285</span>
            <span className="text-[#6d6c6b]">/</span>
            <span>Tag celo_28beb86ba178</span>
          </div>

          <h1 className="mt-6 max-w-[920px] text-[42px] leading-[1.02] tracking-[-0.02em] text-[#0c0a08] sm:text-[56px] lg:text-[64px] lg:leading-[1.0]">
            Verify the agent.{" "}
            <span className="text-[#0c0a08]/60">
              Settle in local currency.
            </span>
          </h1>

          <p className="mt-6 max-w-[660px] text-[18px] leading-[1.45] text-[#0c0a08]/60">
            Drop-in Self Agent ID verification, Celo native x402 per-request
            settlement, and Textile FX local-currency payouts in one Next.js
            middleware.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/live-gateway"
              className="inline-flex h-12 items-center justify-center rounded-[6px] bg-[#e4f222] px-5 text-[15px] text-[#0c0a08] transition-colors hover:bg-[#f5ff78]"
            >
              Try Live Gateway
            </Link>
            <Link
              href="/mainnet-log"
              className="inline-flex h-12 items-center justify-center rounded-[6px] border border-[#0c0a08] px-5 text-[15px] text-[#0c0a08] transition-colors hover:bg-[#f4f2f0]"
            >
              View Mainnet Log
            </Link>
          </div>

          <div className="mt-12">
            <LiveGateInspector compact />
          </div>
        </section>

        {/* Live Mainnet Counter Strip */}
        <section className="border-y border-[#e5e7eb] bg-white">
          <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-3 px-6 py-5">
            <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
              Live Mainnet Activity
            </span>
            <div className="flex flex-wrap items-center gap-2.5 font-mono text-[12px] tabular-nums">
              <span className="rounded-[6px] bg-[#f4f2f0] px-3 py-1.5 text-[#0c0a08]">
                ERC-8004: #10285
              </span>
              <span className="rounded-[6px] bg-[#f4f2f0] px-3 py-1.5 text-[#0c0a08]">
                x402 Payments: {x402Count} mainnet txs
              </span>
              <span className="rounded-[6px] bg-[#f4f2f0] px-3 py-1.5 text-[#0c0a08]">
                Textile FX: {fxSwap?.amountOut ?? "1,460.9626 cNGN"} / 1 USDt
              </span>
              <span className="rounded-[6px] bg-[#f4f2f0] px-3 py-1.5 text-[#0c0a08]">
                ERC-8021 Verified: {verifiedTagCount} txs
              </span>
            </div>
          </div>
        </section>

        {/* Built on Celo (Floating Rotating Emblem) */}
        <section
          id="built-on-celo"
          className="mx-auto max-w-[1200px] px-6 py-20"
        >
          <div className="grid grid-cols-1 items-center gap-10 rounded-[16px] border border-[rgba(33,33,33,0.1)] bg-[#f4f2f0] p-8 sm:p-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                Built on Celo Mainnet (Chain ID 42220)
              </p>
              <h2 className="mt-3 text-[32px] leading-[1.08] tracking-[-0.015em] text-[#0c0a08] sm:text-[40px] sm:leading-[1.05]">
                Sub-cent finality.{" "}
                <span className="text-[#0c0a08]/60">
                  Local stablecoins out of the box.
                </span>
              </h2>
              <p className="mt-4 max-w-[540px] text-[16px] leading-[1.5] text-[#0c0a08]/60">
                Clear402 runs directly on Celo Mainnet with zero testnet mocks.
                SelfAgentRegistry verification, native x402 Permit2 settlement,
                Textile FX v2 swaps, and ERC-8021 attribution all execute
                onchain.
              </p>

              <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-[10px] border border-[#e5e7eb] bg-white p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                    ERC-8004 Identity
                  </p>
                  <p className="mt-1 font-mono text-[13px] text-[#0c0a08]">
                    Agent #10285 (8004scan.io)
                  </p>
                </div>
                <div className="rounded-[10px] border border-[#e5e7eb] bg-white p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                    ERC-8021 Attribution
                  </p>
                  <p className="mt-1 font-mono text-[13px] text-[#0c0a08]">
                    celo_28beb86ba178
                  </p>
                </div>
                <div className="rounded-[10px] border border-[#e5e7eb] bg-white p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                    Native Facilitator
                  </p>
                  <p className="mt-1 font-mono text-[13px] text-[#0c0a08]">
                    api.x402.celo.org
                  </p>
                </div>
                <div className="rounded-[10px] border border-[#e5e7eb] bg-white p-4">
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                    Active FX Corridors
                  </p>
                  <p className="mt-1 font-mono text-[13px] text-[#0c0a08]">
                    USDt -&gt; cNGN / wBRL / wARS
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-[12px] border border-[#e5e7eb] bg-white px-6 py-12 lg:col-span-5">
              <CeloEmblem size={96} />
              <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                Celo Mainnet · eip155:42220
              </p>
              <a
                href="https://8004scan.io/agents/celo/10285"
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex items-center gap-1 rounded-[6px] border border-[#0c0a08] px-3.5 py-2 font-mono text-[12px] text-[#0c0a08] transition-colors hover:bg-[#f4f2f0]"
              >
                <span>Verify Agent #10285</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </a>
            </div>
          </div>
        </section>

        {/* How It Works: 3-Rail Architecture + 4-Tier Policy Table */}
        <section
          id="how-it-works"
          className="mx-auto max-w-[1200px] border-t border-[#e5e7eb] px-6 py-20"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
            Request Lifecycle
          </p>
          <h2 className="mt-3 max-w-[760px] text-[32px] leading-[1.08] tracking-[-0.015em] text-[#0c0a08] sm:text-[40px] sm:leading-[1.05]">
            Three rails in one request.{" "}
            <span className="text-[#0c0a08]/60">
              Every step verifiable on CeloScan.
            </span>
          </h2>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            <div className="flex flex-col justify-between rounded-[12px] border border-[rgba(33,33,33,0.1)] bg-[#f4f2f0] p-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                    01 / Self Agent ID
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-[#0c0a08]" strokeWidth={1.5} />
                </div>
                <h3 className="mt-4 text-[22px] leading-[1.2] text-[#0c0a08]">
                  Proof-of-human gate before payment runs.
                </h3>
                <p className="mt-3 text-[14px] leading-[1.5] text-[#0c0a08]/60">
                  Queries Celo Mainnet SelfAgentRegistry (0xaC3D...5944) on
                  every request. Blocks scrapers with HTTP 403 or applies tiered
                  rate limits and a 67% fee discount for verified agents.
                </p>
              </div>
              <p className="mt-6 font-mono text-[11px] text-[#6d6c6b]">
                src/lib/self-agent-id.ts
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-[12px] border border-[rgba(33,33,33,0.1)] bg-[#f4f2f0] p-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                    02 / Celo Native x402
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-[#0c0a08]" strokeWidth={1.5} />
                </div>
                <h3 className="mt-4 text-[22px] leading-[1.2] text-[#0c0a08]">
                  Per-request Permit2 settlement without API keys.
                </h3>
                <p className="mt-3 text-[14px] leading-[1.5] text-[#0c0a08]/60">
                  Issues HTTP 402 challenges, verifies Permit2 signatures with
                  replay protection, and settles directly to PayTo through
                  api.x402.celo.org.
                </p>
              </div>
              <p className="mt-6 font-mono text-[11px] text-[#6d6c6b]">
                src/lib/x402.ts
              </p>
            </div>

            <div className="flex flex-col justify-between rounded-[12px] border border-[rgba(33,33,33,0.1)] bg-[#f4f2f0] p-6">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                    03 / Textile FX v2
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-[#0c0a08]" strokeWidth={1.5} />
                </div>
                <h3 className="mt-4 text-[22px] leading-[1.2] text-[#0c0a08]">
                  USDt revenue swept straight to local stablecoins.
                </h3>
                <p className="mt-3 text-[14px] leading-[1.5] text-[#0c0a08]/60">
                  Signs EIP-712 TakerControl quotes, simulates via eth_call,
                  appends ERC-8021 celo_28beb86ba178, and pays cNGN/wBRL/wARS
                  with Ripio and cngn.co off-ramp links.
                </p>
              </div>
              <p className="mt-6 font-mono text-[11px] text-[#6d6c6b]">
                src/lib/textile-fx.ts
              </p>
            </div>
          </div>

          <div className="mt-10 overflow-x-auto rounded-[12px] border border-[#e5e7eb] bg-white">
            <table className="w-full min-w-[640px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[#e5e7eb] bg-[#f4f2f0] font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                  <th className="px-5 py-3.5 font-normal">Tier</th>
                  <th className="px-5 py-3.5 font-normal">Condition</th>
                  <th className="px-5 py-3.5 font-normal">Price</th>
                  <th className="px-5 py-3.5 font-normal">Rate Limit</th>
                  <th className="px-5 py-3.5 font-normal">Payload Depth</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e7eb] text-[14px]">
                <tr>
                  <td className="px-5 py-4 font-mono text-[12px] text-[#991b1b]">
                    BLOCKED_BOT
                  </td>
                  <td className="px-5 py-4 text-[#0c0a08]/75">
                    Unverified caller on strict route
                  </td>
                  <td className="px-5 py-4 font-mono text-[13px] text-[#0c0a08]">
                    HTTP 403
                  </td>
                  <td className="px-5 py-4 font-mono text-[13px] text-[#6d6c6b]">
                    0 req/min
                  </td>
                  <td className="px-5 py-4 text-[#0c0a08]/60">Rejected</td>
                </tr>
                <tr>
                  <td className="px-5 py-4 font-mono text-[12px] text-[#92400e]">
                    UNVERIFIED_METERED
                  </td>
                  <td className="px-5 py-4 text-[#0c0a08]/75">
                    Unverified caller on ?mode=metered
                  </td>
                  <td className="px-5 py-4 font-mono text-[13px] text-[#0c0a08]">
                    3.00 cNGN (3x)
                  </td>
                  <td className="px-5 py-4 font-mono text-[13px] text-[#6d6c6b]">
                    5 req/min
                  </td>
                  <td className="px-5 py-4 text-[#0c0a08]/60">
                    Basic corridor rates
                  </td>
                </tr>
                <tr>
                  <td className="px-5 py-4 font-mono text-[12px] text-[#0c0a08]">
                    VERIFIED_STANDARD
                  </td>
                  <td className="px-5 py-4 text-[#0c0a08]/75">
                    Active Self Agent ID NFT on Celo Mainnet
                  </td>
                  <td className="px-5 py-4 font-mono text-[13px] text-[#0c0a08]">
                    2.00 cNGN
                  </td>
                  <td className="px-5 py-4 font-mono text-[13px] text-[#6d6c6b]">
                    15 req/min
                  </td>
                  <td className="px-5 py-4 text-[#0c0a08]/60">
                    Rates + corridor liquidity
                  </td>
                </tr>
                <tr className="bg-[#f4f2f0]/50">
                  <td className="px-5 py-4 font-mono text-[12px] text-[#166534]">
                    VERIFIED_PRIORITY
                  </td>
                  <td className="px-5 py-4 text-[#0c0a08]">
                    Self Agent ID with proof-of-human attestation
                  </td>
                  <td className="px-5 py-4 font-mono text-[13px] text-[#0c0a08]">
                    1.00 cNGN (67% off)
                  </td>
                  <td className="px-5 py-4 font-mono text-[13px] text-[#0c0a08]">
                    60 req/min
                  </td>
                  <td className="px-5 py-4 text-[#0c0a08]">
                    Full Textile FX depth + Ripio/cNGN ramps
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Drop-in Middleware + Recent Mainnet Log + Pre-Footer CTA */}
        <section
          id="middleware"
          className="mx-auto max-w-[1200px] border-t border-[#e5e7eb] px-6 py-20"
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                Drop-in Next.js Middleware
              </p>
              <h2 className="mt-3 text-[32px] leading-[1.08] tracking-[-0.015em] text-[#0c0a08]">
                Protect any route in 10 lines.{" "}
                <span className="text-[#0c0a08]/60">No API keys required.</span>
              </h2>
              <div className="mt-6">
                <MiddlewareSnippet />
              </div>
              <div className="mt-4 flex flex-wrap gap-3 font-mono text-[12px]">
                <a
                  href="/.well-known/agent-card.json"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#0c0a08] underline underline-offset-4"
                >
                  A2A Agent Card
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </a>
                <a
                  href="/api/openapi.json"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#0c0a08] underline underline-offset-4"
                >
                  OpenAPI 3.1 Spec
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </a>
              </div>
            </div>

            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                    Latest Mainnet Transactions
                  </p>
                  <Link
                    href="/mainnet-log"
                    className="inline-flex items-center gap-1 font-mono text-[12px] text-[#0c0a08] underline underline-offset-4"
                  >
                    Open Mainnet Log ({receipts.length})
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </Link>
                </div>

                <div className="mt-4 divide-y divide-[#e5e7eb] rounded-[12px] border border-[#e5e7eb] bg-white">
                  {receipts.slice(0, 4).map((r) => (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3.5"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                          {r.kind}
                        </p>
                        <p className="mt-0.5 truncate text-[13.5px] text-[#0c0a08]">
                          {r.summary}
                        </p>
                      </div>
                      {r.explorerUrl && (
                        <a
                          href={r.explorerUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 rounded-[6px] bg-[#f4f2f0] px-2.5 py-1 font-mono text-[11px] text-[#0c0a08] hover:bg-[#e4f222]"
                        >
                          <span>CeloScan</span>
                          <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-6 rounded-[12px] border border-[rgba(33,33,33,0.1)] bg-[#f4f2f0] p-6">
                <h3 className="text-[22px] leading-[1.2] text-[#0c0a08]">
                  Test live x402 payments &amp; Textile FX on Celo.
                </h3>
                <p className="mt-2 text-[14px] text-[#0c0a08]/60">
                  Run real 403, 402, and 200 requests and fetch live USDt to
                  cNGN, wBRL, and wARS quotes inside the Live Gateway.
                </p>
                <div className="mt-5">
                  <Link
                    href="/live-gateway"
                    className="inline-flex h-11 items-center justify-center rounded-[6px] bg-[#e4f222] px-5 text-[14px] text-[#0c0a08] transition-colors hover:bg-[#f5ff78]"
                  >
                    Try Live Gateway
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer appears strictly on landing page only */}
      <SiteFooter />
    </div>
  );
}
