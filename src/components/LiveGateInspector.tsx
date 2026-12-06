"use client";

import { useState } from "react";
import { ArrowUpRight, RefreshCw, ShieldAlert, ShieldCheck, Wallet } from "lucide-react";

type GateMode = "unverified_bot" | "metered_unpaid" | "metered_paid";

interface GateRunResult {
  ok: boolean;
  mode?: GateMode;
  error?: string;
  request?: {
    method: string;
    url: string;
    sentSelfHeaders: boolean;
    sentPaymentHeader: boolean;
  };
  response?: {
    status: number;
    latencyMs: number;
    headers: Record<string, string>;
    body: Record<string, unknown>;
  };
}

function getStatusPillStyle(status?: number) {
  if (status === 403) {
    return "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]";
  }
  if (status === 402) {
    return "border-[#fde68a] bg-[#fffbeb] text-[#92400e]";
  }
  if (status === 200) {
    return "border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]";
  }
  return "border-[#e5e7eb] bg-white text-[#6d6c6b]";
}

export function LiveGateInspector({ compact = false }: { compact?: boolean }) {
  const [activeMode, setActiveMode] = useState<GateMode>("unverified_bot");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GateRunResult | null>(null);

  async function runScenario(mode: GateMode) {
    setActiveMode(mode);
    setLoading(true);
    try {
      const res = await fetch("/api/demo/run-gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const data = (await res.json()) as GateRunResult;
      setResult(data);
    } catch (err) {
      setResult({
        ok: false,
        mode,
        error: err instanceof Error ? err.message : "Network request failed",
      });
    } finally {
      setLoading(false);
    }
  }

  const status = result?.response?.status;
  const headers = result?.response?.headers ?? {};
  const body = result?.response?.body ?? {};
  const txHash =
    headers["x-clear402-tx"] ||
    (typeof body.settlement === "object" &&
    body.settlement !== null &&
    "txHash" in body.settlement
      ? String((body.settlement as Record<string, unknown>).txHash ?? "")
      : "");

  return (
    <div className="rounded-[12px] border border-[rgba(33,33,33,0.1)] bg-[#f4f2f0] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(33,33,33,0.1)] pb-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
            Live Endpoint · GET /api/v1/corridor-intel
          </p>
          <p className="mt-1 text-[16px] text-[#0c0a08]">
            3-State Self Agent ID &amp; x402 Gate Inspector
          </p>
        </div>
        <div className="flex items-center gap-2 font-mono text-[11px] text-[#6d6c6b]">
          <span>SelfAgentRegistry: 0xaC3D...5944</span>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Rail: Scenario Triggers */}
        <div className="flex flex-col gap-3 lg:col-span-5">
          <button
            type="button"
            disabled={loading}
            onClick={() => runScenario("unverified_bot")}
            className={`flex w-full items-start justify-between gap-3 rounded-[8px] border p-4 text-left transition-colors ${
              activeMode === "unverified_bot"
                ? "border-[#0c0a08] bg-white"
                : "border-[rgba(33,33,33,0.1)] bg-white/75 hover:bg-white"
            }`}
          >
            <div>
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#0c0a08]" strokeWidth={1.5} />
                <span className="text-[14px] text-[#0c0a08]">
                  1. Unverified Bot (Strict)
                </span>
              </div>
              <p className="mt-1 text-[12px] text-[#0c0a08]/60">
                Calls /api/v1/corridor-intel with no Self Agent ID headers.
              </p>
            </div>
            <span className="shrink-0 rounded-[6px] border border-[#fecaca] bg-[#fef2f2] px-2 py-0.5 font-mono text-[11px] text-[#991b1b]">
              403
            </span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => runScenario("metered_unpaid")}
            className={`flex w-full items-start justify-between gap-3 rounded-[8px] border p-4 text-left transition-colors ${
              activeMode === "metered_unpaid"
                ? "border-[#0c0a08] bg-white"
                : "border-[rgba(33,33,33,0.1)] bg-white/75 hover:bg-white"
            }`}
          >
            <div>
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-[#0c0a08]" strokeWidth={1.5} />
                <span className="text-[14px] text-[#0c0a08]">
                  2. Metered Unpaid (?mode=metered)
                </span>
              </div>
              <p className="mt-1 text-[12px] text-[#0c0a08]/60">
                Unverified caller gets 3x surcharge challenge (3.00 cNGN).
              </p>
            </div>
            <span className="shrink-0 rounded-[6px] border border-[#fde68a] bg-[#fffbeb] px-2 py-0.5 font-mono text-[11px] text-[#92400e]">
              402
            </span>
          </button>

          <button
            type="button"
            disabled={loading}
            onClick={() => runScenario("metered_paid")}
            className="flex w-full items-start justify-between gap-3 rounded-[8px] bg-[#e4f222] p-4 text-left text-[#0c0a08] transition-colors hover:bg-[#f5ff78] disabled:opacity-60"
          >
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#0c0a08]" strokeWidth={1.5} />
                <span className="text-[14px] text-[#0c0a08]">
                  3. Metered + Pay x402 on Celo
                </span>
              </div>
              <p className="mt-1 text-[12px] text-[#0c0a08]/75">
                Signs Permit2 &amp; settles 3.00 cNGN live via api.x402.celo.org.
              </p>
            </div>
            <span className="shrink-0 rounded-[6px] border border-[#0c0a08]/20 bg-white/80 px-2 py-0.5 font-mono text-[11px] text-[#0c0a08]">
              200
            </span>
          </button>

          <p className="font-mono text-[11px] leading-[1.5] text-[#6d6c6b]">
            Self-verified agents holding a mainnet Self Agent ID NFT unlock the
            1.00 cNGN priority tier (67% discount, 60 req/min).
          </p>
        </div>

        {/* Right Pane: Live Split HTTP Trace */}
        <div className="flex flex-col rounded-[10px] border border-[#e5e7eb] bg-white p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e7eb] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                HTTP Trace
              </span>
              {status ? (
                <span
                  className={`rounded-[6px] border px-2 py-0.5 font-mono text-[11px] tabular-nums ${getStatusPillStyle(
                    status
                  )}`}
                >
                  HTTP {status}
                </span>
              ) : (
                <span className="rounded-[6px] border border-[#e5e7eb] bg-[#f4f2f0] px-2 py-0.5 font-mono text-[11px] text-[#6d6c6b]">
                  READY
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-[#6d6c6b]">
              {loading && (
                <span className="inline-flex items-center gap-1.5 text-[#0c0a08]">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                  Executing on Celo Mainnet...
                </span>
              )}
              {!loading && result?.response?.latencyMs !== undefined && (
                <span>{result.response.latencyMs} ms</span>
              )}
            </div>
          </div>

          {!result && !loading && (
            <div className="flex flex-1 flex-col justify-center py-8">
              <p className="text-[14px] text-[#0c0a08]">
                Select any scenario on the left to fire a live request.
              </p>
              <p className="mt-2 text-[13px] text-[#0c0a08]/60">
                Scenario 1 proves Self Agent ID blocks bots before x402 runs.
                Scenario 2 returns a live HTTP 402 Permit2 challenge. Scenario 3
                settles real cNGN on Celo Mainnet and returns a CeloScan tx hash.
              </p>
            </div>
          )}

          {result && !result.ok && (
            <div className="mt-4 rounded-[8px] border border-[#fecaca] bg-[#fef2f2] p-4 font-mono text-[12px] text-[#991b1b]">
              Error: {result.error || "Request failed"}
            </div>
          )}

          {result?.ok && result.response && (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="rounded-[8px] bg-[#f4f2f0] px-3 py-2.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                    Gate Stage
                  </p>
                  <p className="mt-1 font-mono text-[12px] text-[#0c0a08]">
                    {headers["x-clear402-stage"] || "completed"}
                  </p>
                </div>
                <div className="rounded-[8px] bg-[#f4f2f0] px-3 py-2.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                    Policy Tier
                  </p>
                  <p className="mt-1 font-mono text-[12px] text-[#0c0a08]">
                    {headers["x-clear402-tier"] || "BLOCKED_BOT"}
                  </p>
                </div>
                <div className="rounded-[8px] bg-[#f4f2f0] px-3 py-2.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                    Rate Limit
                  </p>
                  <p className="mt-1 font-mono text-[12px] tabular-nums text-[#0c0a08]">
                    {headers["x-clear402-ratelimit"] || "0 req/min"}
                  </p>
                </div>
              </div>

              {txHash && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#bbf7d0] bg-[#f0fdf4] px-3.5 py-2.5 font-mono text-[12px] text-[#166534]">
                  <span className="truncate">
                    Celo Mainnet Tx: {txHash.slice(0, 14)}...{txHash.slice(-10)}
                  </span>
                  <a
                    href={`https://celoscan.io/tx/${txHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 underline underline-offset-4"
                  >
                    CeloScan
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </a>
                </div>
              )}

              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                  Response JSON ({result.request?.method} {result.request?.url})
                </p>
                <pre
                  className={`mt-2 overflow-auto rounded-[8px] border border-[#e5e7eb] bg-[#1a1919] p-4 font-mono text-[11.5px] leading-[1.6] text-white/90 ${
                    compact ? "max-h-[220px]" : "max-h-[340px]"
                  }`}
                >
                  <code>{JSON.stringify(body, null, 2)}</code>
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
