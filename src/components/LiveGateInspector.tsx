"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from "lucide-react";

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

function getCurlCommand(mode: GateMode) {
  if (mode === "unverified_bot") {
    return `curl -i "$BASE_URL/api/v1/corridor-intel"`;
  }
  if (mode === "metered_unpaid") {
    return `curl -i "$BASE_URL/api/v1/corridor-intel?mode=metered"`;
  }
  return `curl -s -X POST "$BASE_URL/api/demo/run-gate" -H "Content-Type: application/json" -d '{"mode":"metered_paid"}'`;
}

export function LiveGateInspector({ compact = false }: { compact?: boolean }) {
  const [activeMode, setActiveMode] = useState<GateMode>("unverified_bot");
  const [loading, setLoading] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);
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
    } catch {
      setResult({
        ok: false,
        mode,
        error:
          "Could not reach the gateway endpoint. Check your connection and try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  async function copyCurl() {
    try {
      const origin =
        typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
      await navigator.clipboard.writeText(
        getCurlCommand(activeMode).replace("$BASE_URL", origin)
      );
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 1800);
    } catch {
      setCopiedCurl(false);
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
            Protected Endpoint · GET /api/v1/corridor-intel
          </p>
          <p className="mt-1 text-[16px] text-[#0c0a08]">
            Test Self Agent ID &amp; Celo x402 Gate Live
          </p>
        </div>
        <button
          type="button"
          onClick={copyCurl}
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[rgba(33,33,33,0.15)] bg-white px-2.5 py-1.5 font-mono text-[11px] text-[#0c0a08] transition-colors hover:border-[#0c0a08]"
        >
          {copiedCurl ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#166534]" strokeWidth={1.5} />
              <span>Copied curl</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Copy curl</span>
            </>
          )}
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Rail: Action-Driven Triggers */}
        <div className="flex flex-col gap-3 lg:col-span-5">
          <button
            type="button"
            disabled={loading}
            onClick={() => runScenario("unverified_bot")}
            className={`flex w-full items-start justify-between gap-3 rounded-[8px] border p-4 text-left transition-colors disabled:opacity-60 ${
              activeMode === "unverified_bot"
                ? "border-[#0c0a08] bg-white"
                : "border-[rgba(33,33,33,0.1)] bg-white/75 hover:bg-white"
            }`}
          >
            <div>
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#0c0a08]" strokeWidth={1.5} />
                <span className="text-[14px] text-[#0c0a08]">
                  Block unverified bot
                </span>
              </div>
              <p className="mt-1 text-[12px] text-[#0c0a08]/60">
                Hits strict route with no Self Agent ID proof. Rejected before
                x402 runs.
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
            className={`flex w-full items-start justify-between gap-3 rounded-[8px] border p-4 text-left transition-colors disabled:opacity-60 ${
              activeMode === "metered_unpaid"
                ? "border-[#0c0a08] bg-white"
                : "border-[rgba(33,33,33,0.1)] bg-white/75 hover:bg-white"
            }`}
          >
            <div>
              <div className="flex items-center gap-2">
                <Wallet className="h-4 w-4 text-[#0c0a08]" strokeWidth={1.5} />
                <span className="text-[14px] text-[#0c0a08]">
                  Challenge unpaid agent
                </span>
              </div>
              <p className="mt-1 text-[12px] text-[#0c0a08]/60">
                Calls ?mode=metered without payment. Returns 3.00 cNGN surcharge
                challenge.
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
                  Settle 3.00 cNGN via x402
                </span>
              </div>
              <p className="mt-1 text-[12px] text-[#0c0a08]/75">
                Signs Permit2 and settles live on Celo Mainnet through
                api.x402.celo.org.
              </p>
            </div>
            <span className="shrink-0 rounded-[6px] border border-[#0c0a08]/20 bg-white/80 px-2 py-0.5 font-mono text-[11px] text-[#0c0a08]">
              200
            </span>
          </button>

          <p className="font-mono text-[11px] leading-[1.5] text-[#6d6c6b]">
            Agents holding a Celo Mainnet Self Agent ID NFT automatically unlock
            1.00 cNGN priority pricing (67% off, 60 req/min).
          </p>
        </div>

        {/* Right Pane: Live Split HTTP Trace */}
        <div
          aria-live="polite"
          className="flex flex-col rounded-[10px] border border-[#e5e7eb] bg-white p-5 lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e5e7eb] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                Live HTTP Trace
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
                  {activeMode === "metered_paid"
                    ? "Settling on Celo Mainnet..."
                    : "Querying SelfAgentRegistry..."}
                </span>
              )}
              {!loading && result?.response?.latencyMs !== undefined && (
                <span>{result.response.latencyMs} ms</span>
              )}
            </div>
          </div>

          {loading && (
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="h-14 animate-pulse rounded-[8px] bg-[#f4f2f0]" />
                <div className="h-14 animate-pulse rounded-[8px] bg-[#f4f2f0]" />
                <div className="h-14 animate-pulse rounded-[8px] bg-[#f4f2f0]" />
              </div>
              <div className="h-44 animate-pulse rounded-[8px] bg-[#f4f2f0]" />
            </div>
          )}

          {!result && !loading && (
            <div className="flex flex-1 flex-col justify-center py-8">
              <p className="text-[14px] text-[#0c0a08]">
                Pick a test on the left to inspect a real Celo Mainnet response.
              </p>
              <p className="mt-2 text-[13px] leading-[1.55] text-[#0c0a08]/60">
                Every button fires a live HTTP request to /api/v1/corridor-intel
                and prints the exact headers, Self Agent ID tier, and onchain
                settlement hash.
              </p>
            </div>
          )}

          {!loading && result && !result.ok && (
            <div className="mt-4 rounded-[8px] border border-[#fecaca] bg-[#fef2f2] p-4 text-[13px] text-[#991b1b]">
              <p>{result.error || "The request did not complete."}</p>
              <button
                type="button"
                onClick={() => runScenario(activeMode)}
                className="mt-3 rounded-[6px] border border-[#991b1b] px-3 py-1.5 font-mono text-[11px] text-[#991b1b] hover:bg-white"
              >
                Try again
              </button>
            </div>
          )}

          {!loading && result?.ok && result.response && (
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
                    Settled Tx: {txHash.slice(0, 14)}...{txHash.slice(-10)}
                  </span>
                  <a
                    href={`https://celoscan.io/tx/${txHash}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 underline underline-offset-4"
                  >
                    Inspect on CeloScan
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                  </a>
                </div>
              )}

              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                  Response Payload ({result.request?.method} {result.request?.url})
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
