import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { ReceiptsLedgerClient } from "@/components/ReceiptsLedgerClient";
import { listReceipts } from "@/lib/receipts";
import { ATTRIBUTION_TAG, CELO_CHAIN_ID } from "@/lib/celo";

export const dynamic = "force-dynamic";

export default function ReceiptsPage() {
  const receipts = listReceipts();

  return (
    <div className="min-h-screen bg-[#1a1919]">
      <SiteHeader />

      <main className="rounded-b-[24px] bg-white">
        <section className="mx-auto max-w-[1200px] px-6 pb-20 pt-12">
          <div className="border-b border-[#e5e7eb] pb-8">
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
              Onchain Proof Ledger · Celo Mainnet ({CELO_CHAIN_ID}) · Tag{" "}
              {ATTRIBUTION_TAG}
            </p>
            <h1 className="mt-2 text-[36px] leading-[1.05] tracking-[-0.015em] text-[#0c0a08] sm:text-[48px]">
              Verified mainnet receipts.{" "}
              <span className="text-[#0c0a08]/60">
                Every hash anchored on CeloScan.
              </span>
            </h1>
          </div>

          <div className="mt-8">
            <ReceiptsLedgerClient initialReceipts={receipts} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
