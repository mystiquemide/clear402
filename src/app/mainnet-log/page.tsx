import { WorkspaceBar } from "@/components/WorkspaceBar";
import { ReceiptsLedgerClient } from "@/components/ReceiptsLedgerClient";
import { listReceipts } from "@/lib/receipts";
import { ATTRIBUTION_TAG, CELO_CHAIN_ID } from "@/lib/celo";

export const dynamic = "force-dynamic";

export default function ReceiptsPage() {
  const receipts = listReceipts();

  return (
    <div className="min-h-screen bg-white">
      <WorkspaceBar activeView="log" />

      <main id="main-content" className="mx-auto max-w-[1200px] px-6 pb-16 pt-10">
        <div className="border-b border-[#e5e7eb] pb-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
            Onchain Audit Trail · Celo Mainnet ({CELO_CHAIN_ID}) · Tag{" "}
            {ATTRIBUTION_TAG}
          </p>
          <h1 className="mt-1.5 text-[32px] leading-[1.06] tracking-[-0.015em] text-[#0c0a08] sm:text-[40px]">
            Mainnet Log.{" "}
            <span className="text-[#0c0a08]/60">
              Every hash verified on CeloScan.
            </span>
          </h1>
        </div>

        <div className="mt-8">
          <ReceiptsLedgerClient initialReceipts={receipts} />
        </div>
      </main>
    </div>
  );
}
