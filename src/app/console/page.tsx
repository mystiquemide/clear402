import { WorkspaceBar } from "@/components/WorkspaceBar";
import { GatewayLadder } from "@/components/GatewayLadder";
import { ATTRIBUTION_TAG, CELO_CHAIN_ID } from "@/lib/celo";

export const dynamic = "force-dynamic";

export default function ConsolePage() {
  const payTo =
    process.env.PAYTO_ADDRESS || "0xE04De30EBb6fb4C6Dc22F6EF58Ee0e8Dd14EFa98";

  return (
    <div className="min-h-screen bg-white">
      <WorkspaceBar activeView="gateway" />

      <main
        id="main-content"
        className="mx-auto max-w-[1200px] px-6 pb-16 pt-10"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 pb-8">
          <div>
            <p className="font-mono text-[12px] text-[#6d6c6b]">
              Celo Mainnet ({CELO_CHAIN_ID}) · Tag {ATTRIBUTION_TAG}
            </p>
            <h1 className="mt-2 text-[32px] leading-[1.06] tracking-[-0.015em] text-[#0c0a08] sm:text-[40px]">
              Live Gateway{" "}
              <span className="text-[#0c0a08]/55">
                verification and FX ladder
              </span>
            </h1>
          </div>

          <div className="font-mono text-[12px] tabular-nums text-[#6d6c6b]">
            PayTo {payTo.slice(0, 8)}...{payTo.slice(-4)}
          </div>
        </div>

        <GatewayLadder />
      </main>
    </div>
  );
}
