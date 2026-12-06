import { WorkspaceBar } from "@/components/WorkspaceBar";
import { LiveGateInspector } from "@/components/LiveGateInspector";
import { TextileFxRail } from "@/components/TextileFxRail";
import { ATTRIBUTION_TAG, CELO_CHAIN_ID } from "@/lib/celo";

export const dynamic = "force-dynamic";

export default function ConsolePage() {
  const payTo =
    process.env.PAYTO_ADDRESS || "0xE04De30EBb6fb4C6Dc22F6EF58Ee0e8Dd14EFa98";

  return (
    <div className="min-h-screen bg-white">
      <WorkspaceBar activeView="gateway" />

      <main id="main-content" className="mx-auto max-w-[1200px] px-6 pb-16 pt-10">
        {/* Compact Operational Header (No marketing bloat, no footer) */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#e5e7eb] pb-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
              Operational Workspace · Celo Mainnet ({CELO_CHAIN_ID})
            </p>
            <h1 className="mt-1.5 text-[32px] leading-[1.06] tracking-[-0.015em] text-[#0c0a08] sm:text-[40px]">
              Live Gateway.{" "}
              <span className="text-[#0c0a08]/60">
                Verify agents &amp; settle FX.
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span className="rounded-[6px] bg-[#f4f2f0] px-2.5 py-1.5 text-[#0c0a08]">
              PayTo: {payTo.slice(0, 8)}...{payTo.slice(-4)}
            </span>
            <span className="rounded-[6px] bg-[#f4f2f0] px-2.5 py-1.5 text-[#0c0a08]">
              Tag: {ATTRIBUTION_TAG}
            </span>
          </div>
        </div>

        {/* Module 1: Live 3-State HTTP Gate & x402 Inspector */}
        <section className="mt-8">
          <LiveGateInspector />
        </section>

        {/* Module 2: Live Textile FX v2 Local Settlement Rail */}
        <section className="mt-8">
          <TextileFxRail />
        </section>
      </main>
    </div>
  );
}
