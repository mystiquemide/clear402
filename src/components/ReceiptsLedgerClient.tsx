"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import type { ProofReceipt } from "@/lib/receipts";

const FILTERS = [
  { id: "ALL", label: "All Transactions" },
  { id: "X402_SETTLEMENT", label: "x402 Payments" },
  { id: "TEXTILE_FX_SWAP", label: "Textile FX Swaps" },
  { id: "ERC8004_REGISTER", label: "ERC-8004 Identity" },
  { id: "LOCAL_PAYOUT", label: "External Payouts" },
] as const;

export function ReceiptsLedgerClient({
  initialReceipts,
}: {
  initialReceipts: ProofReceipt[];
}) {
  const [receipts, setReceipts] = useState<ProofReceipt[]>(initialReceipts);
  const [filter, setFilter] = useState<string>("ALL");
  const [refreshing, setRefreshing] = useState(false);

  async function refresh() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/receipts", { cache: "no-store" });
      const data = await res.json();
      if (data.ok && Array.isArray(data.receipts)) {
        setReceipts(data.receipts);
      }
    } finally {
      setRefreshing(false);
    }
  }

  const visible =
    filter === "ALL" ? receipts : receipts.filter((r) => r.kind === filter);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const count =
              f.id === "ALL"
                ? receipts.length
                : receipts.filter((r) => r.kind === f.id).length;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={`rounded-[6px] border px-3.5 py-2 font-mono text-[12px] transition-colors ${
                  filter === f.id
                    ? "border-[#e4f222] bg-[#e4f222] text-[#0c0a08]"
                    : "border-[#e5e7eb] bg-white text-[#0c0a08]/70 hover:border-[#0c0a08] hover:text-[#0c0a08]"
                }`}
              >
                {f.label} ({count})
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={refresh}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#0c0a08] px-3.5 py-2 font-mono text-[12px] text-[#0c0a08] transition-colors hover:bg-[#f4f2f0] disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            strokeWidth={1.5}
          />
          <span>Refresh</span>
        </button>
      </div>

      <div className="mt-6 overflow-x-auto rounded-[12px] border border-[#e5e7eb] bg-white">
        {visible.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-[15px] text-[#0c0a08]">
              No confirmed Celo Mainnet transactions in this category yet.
            </p>
            <p className="mt-1 text-[13px] text-[#0c0a08]/60">
              Run a live x402 payment or Textile FX swap in the Live Gateway to
              record a new verifiable hash here.
            </p>
            <div className="mt-5">
              <Link
                href="/live-gateway"
                className="inline-flex h-10 items-center justify-center rounded-[6px] bg-[#e4f222] px-4 text-[13px] text-[#0c0a08] transition-colors hover:bg-[#f5ff78]"
              >
                Open Live Gateway
              </Link>
            </div>
          </div>
        ) : (
          <table className="w-full min-w-[780px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[#e5e7eb] bg-[#f4f2f0] font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                <th className="px-5 py-3.5 font-normal">Event</th>
                <th className="px-5 py-3.5 font-normal">Summary &amp; Hash</th>
                <th className="px-5 py-3.5 font-normal">Amount</th>
                <th className="px-5 py-3.5 font-normal">ERC-8021 Tag</th>
                <th className="px-5 py-3.5 font-normal">Time</th>
                <th className="px-5 py-3.5 font-normal text-right">Explorer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e7eb] text-[13.5px]">
              {visible.map((r) => (
                <tr key={r.id} className="hover:bg-[#f4f2f0]/40">
                  <td className="px-5 py-4 font-mono text-[11px] text-[#0c0a08]">
                    {r.kind}
                  </td>
                  <td className="px-5 py-4 text-[#0c0a08]">
                    <div>{r.summary}</div>
                    {r.txHash && (
                      <div className="mt-1 font-mono text-[11px] text-[#6d6c6b]">
                        {r.txHash.slice(0, 14)}...{r.txHash.slice(-10)}
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-4 font-mono text-[12px] tabular-nums text-[#0c0a08]">
                    {r.amountOut
                      ? `${r.amountIn ?? ""} -> ${r.amountOut}`
                      : r.amountIn ||
                        (r.agentId ? `Agent #${r.agentId}` : "Verified")}
                  </td>
                  <td className="px-5 py-4 font-mono text-[11px]">
                    {r.attributionTag ? (
                      <span className="rounded-[6px] border border-[#bbf7d0] bg-[#f0fdf4] px-2 py-0.5 text-[#166534]">
                        {r.attributionTag}
                      </span>
                    ) : (
                      <span className="text-[#6d6c6b]">Facilitator tx</span>
                    )}
                  </td>
                  <td className="px-5 py-4 font-mono text-[11px] tabular-nums text-[#6d6c6b]">
                    {new Date(r.timestamp).toLocaleString("en-US", {
                      month: "short",
                      day: "2-digit",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="px-5 py-4 text-right">
                    {r.explorerUrl && (
                      <a
                        href={r.explorerUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-[6px] border border-[#0c0a08] px-2.5 py-1 font-mono text-[11px] text-[#0c0a08] transition-colors hover:bg-[#e4f222]"
                      >
                        <span>CeloScan</span>
                        <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
