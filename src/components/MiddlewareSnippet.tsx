"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

const SNIPPET = `import { NextResponse } from "next/server";
import { withClear402 } from "@/lib/clear402-middleware";

export const GET = withClear402(async (_req, ctx) => {
  return NextResponse.json({
    tier: ctx.policy.tier,
    payer: ctx.payment.payer,
    settlementTx: ctx.payment.txHash,
    data: { corridor: "USDt-cNGN", status: "settled" },
  });
});`;

export function MiddlewareSnippet() {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-[12px] border border-[#0c0a08]/15 bg-[#1a1919] text-white">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-white/60">
          src/app/api/v1/corridor-intel/route.ts
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-white/20 px-2.5 py-1 font-mono text-[11px] text-white/80 transition-colors hover:border-white/40 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#e4f222]" strokeWidth={1.5} />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto p-5 font-mono text-[12.5px] leading-[1.65] text-white/90">
        <code>{SNIPPET}</code>
      </pre>
    </div>
  );
}
