import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { LiveGateInspector } from "@/components/LiveGateInspector";
import { TextileFxRail } from "@/components/TextileFxRail";
import { ATTRIBUTION_TAG, CELO_CHAIN_ID } from "@/lib/celo";

export const dynamic = "force-dynamic";

export default function ConsolePage() {
  const payTo =
    process.env.PAYTO_ADDRESS || "0xE04De30EBb6fb4C6Dc22F6EF58Ee0e8Dd14EFa98";

  return (
    <div className="min-h-screen bg-[#1a1919]">
      <SiteHeader />

      <main className="rounded-b-[24px] bg-white">
        {/* Console Header & Mainnet Status Bar */}
        <section className="mx-auto max-w-[1200px] px-6 pb-8 pt-12">
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-[#e5e7eb] pb-8">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                Main Product Workspace · Celo Mainnet ({CELO_CHAIN_ID})
              </p>
              <h1 className="mt-2 text-[36px] leading-[1.05] tracking-[-0.015em] text-[#0c0a08] sm:text-[48px]">
                Clear402 Console.{" "}
                <span className="text-[#0c0a08]/60">
                  Live gate &amp; FX settlement.
                </span>
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 font-mono text-[12px]">
              <span className="rounded-[6px] bg-[#f4f2f0] px-3 py-1.5 text-[#0c0a08]">
                PayTo: {payTo.slice(0, 8)}...{payTo.slice(-4)}
              </span>
              <span className="rounded-[6px] bg-[#f4f2f0] px-3 py-1.5 text-[#0c0a08]">
                Tag: {ATTRIBUTION_TAG}
              </span>
              <Link
                href="/receipts"
                className="inline-flex items-center gap-1 rounded-[6px] border border-[#0c0a08] px-3 py-1.5 text-[#0c0a08] transition-colors hover:bg-[#f4f2f0]"
              >
                <span>Proof Ledger</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </Link>
            </div>
          </div>
        </section>

        {/* Workspace Module 1: Live 3-State HTTP Gate & x402 Inspector */}
        <section className="mx-auto max-w-[1200px] px-6 pb-12">
          <LiveGateInspector />
        </section>

        {/* Workspace Module 2: Live Textile FX v2 Local Settlement Rail */}
        <section className="mx-auto max-w-[1200px] px-6 pb-20">
          <TextileFxRail />
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
