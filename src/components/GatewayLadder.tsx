"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy, RefreshCw } from "lucide-react";

type GateMode = "unverified_bot" | "metered_unpaid" | "metered_paid";
type Corridor = "cNGN" | "wBRL" | "wARS";

interface GateRunResult {
  ok: boolean;
  mode?: GateMode;
  error?: string;
  request?: {
    method: string;
    url: string;
  };
  response?: {
    status: number;
    latencyMs: number;
    headers: Record<string, string>;
    body: Record<string, unknown>;
  };
}

interface QuoteResponse {
  ok: boolean;
  error?: string;
  quote?: {
    corridor: string;
    sellSymbol: string;
    buySymbol: string;
    sellAmountUsdt: string;
    estimatedBuyAmount: string;
  };
}

interface SettleResponse {
  ok: boolean;
  error?: string;
  settlement?: {
    swapTxHash?: string;
    buyAmount?: string;
    buySymbol?: string;
    attributionTag?: string;
    explorerUrl?: string;
  };
}

const CORRIDORS: { symbol: Corridor; rampUrl: string; rampLabel: string }[] = [
  { symbol: "cNGN", rampUrl: "https://cngn.co", rampLabel: "cngn.co" },
  { symbol: "wBRL", rampUrl: "https://www.ripio.com", rampLabel: "Ripio wBRL" },
  { symbol: "wARS", rampUrl: "https://www.ripio.com", rampLabel: "Ripio wARS" },
];

const PRESET_AMOUNTS = ["1.00", "1.50", "2.00"];

function getCurlCommand(mode: GateMode) {
  if (mode === "unverified_bot") {
    return `curl -i "$BASE_URL/api/v1/corridor-intel"`;
  }
  if (mode === "metered_unpaid") {
    return `curl -i "$BASE_URL/api/v1/corridor-intel?mode=metered"`;
  }
  return `curl -s -X POST "$BASE_URL/api/demo/run-gate" -H "Content-Type: application/json" -d '{"mode":"metered_paid"}'`;
}

export function GatewayLadder() {
  const [results, setResults] = useState<Partial<Record<GateMode, GateRunResult>>>({});
  const [runningMode, setRunningMode] = useState<GateMode | null>(null);
  const [selectedTrace, setSelectedTrace] = useState<GateMode | null>(null);
  const [copiedCurl, setCopiedCurl] = useState(false);

  const [corridor, setCorridor] = useState<Corridor>("cNGN");
  const [usdtAmount, setUsdtAmount] = useState("1.00");
  const [quoting, setQuoting] = useState(false);
  const [settling, setSettling] = useState(false);
  const [quoteData, setQuoteData] = useState<QuoteResponse | null>(null);
  const [settleData, setSettleData] = useState<SettleResponse | null>(null);

  const selectedCorridor =
    CORRIDORS.find((c) => c.symbol === corridor) ?? CORRIDORS[0];

  async function runGate(mode: GateMode) {
    setRunningMode(mode);
    setSelectedTrace(mode);
    try {
      const res = await fetch("/api/demo/run-gate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const data = (await res.json()) as GateRunResult;
      setResults((prev) => ({ ...prev, [mode]: data }));
    } catch {
      setResults((prev) => ({
        ...prev,
        [mode]: {
          ok: false,
          mode,
          error: "Could not reach the gateway endpoint. Try again.",
        },
      }));
    } finally {
      setRunningMode(null);
    }
  }

  async function copyCurl() {
    const mode = selectedTrace ?? "unverified_bot";
    try {
      const origin =
        typeof window !== "undefined"
          ? window.location.origin
          : "http://localhost:3000";
      await navigator.clipboard.writeText(
        getCurlCommand(mode).replace("$BASE_URL", origin)
      );
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 1800);
    } catch {
      setCopiedCurl(false);
    }
  }

  async function fetchQuote() {
    setQuoting(true);
    setSettleData(null);
    try {
      const res = await fetch("/api/fx/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ buySymbol: corridor, usdtAmount }),
      });
      const data = (await res.json()) as QuoteResponse;
      setQuoteData(data);
    } catch {
      setQuoteData({
        ok: false,
        error: "Could not reach Textile FX right now. Retry quote.",
      });
    } finally {
      setQuoting(false);
    }
  }

  async function executeSweep() {
    setSettling(true);
    try {
      const res = await fetch("/api/fx/settle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ buySymbol: corridor, usdtAmount }),
      });
      const data = (await res.json()) as SettleResponse;
      setSettleData(data);
    } catch {
      setSettleData({
        ok: false,
        error: "Could not submit swap. Check gateway USDt balance and retry.",
      });
    } finally {
      setSettling(false);
    }
  }

  const activeTrace = selectedTrace ? results[selectedTrace] : null;
  const activeTxHash =
    activeTrace?.response?.headers["x-clear402-tx"] ||
    (typeof activeTrace?.response?.body?.settlement === "object" &&
    activeTrace.response.body.settlement !== null &&
    "txHash" in activeTrace.response.body.settlement
      ? String(
          (activeTrace.response.body.settlement as Record<string, unknown>)
            .txHash ?? ""
        )
      : "");

  const gateRows: {
    step: string;
    mode: GateMode;
    stage: string;
    protocol: string;
    detail: string;
    expectedBadge: string;
    badgeTone: string;
    actionLabel: string;
    primary?: boolean;
  }[] = [
    {
      step: "01",
      mode: "unverified_bot",
      stage: "Identity gate",
      protocol: "SelfAgentRegistry · 0xaC3D...5944",
      detail: "Blocks unverified bots before any payment facilitator call runs",
      expectedBadge: "403",
      badgeTone: "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]",
      actionLabel: "Test 403 block",
    },
    {
      step: "02",
      mode: "metered_unpaid",
      stage: "Payment challenge",
      protocol: "GET /api/v1/corridor-intel?mode=metered",
      detail: "Unverified metered caller receives 3.00 cNGN Permit2 challenge",
      expectedBadge: "402",
      badgeTone: "border-[#fde68a] bg-[#fffbeb] text-[#92400e]",
      actionLabel: "Test 402 challenge",
    },
    {
      step: "03",
      mode: "metered_paid",
      stage: "Onchain settlement",
      protocol: "Celo x402 · api.x402.celo.org (Permit2)",
      detail: "Signs Permit2 and settles 3.00 cNGN live on Celo Mainnet",
      expectedBadge: "200",
      badgeTone: "border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]",
      actionLabel: "Settle 3.00 cNGN",
      primary: true,
    },
  ];

  const computedRate =
    quoteData?.ok &&
    quoteData.quote &&
    Number(quoteData.quote.sellAmountUsdt) > 0
      ? (
          Number(quoteData.quote.estimatedBuyAmount) /
          Number(quoteData.quote.sellAmountUsdt)
        ).toFixed(4)
      : null;

  return (
    <div className="border-t border-[#e5e7eb]">
      {/* Table Column Header */}
      <div className="hidden grid-cols-12 gap-4 border-b border-[#e5e7eb] py-3 text-[12px] text-[#6d6c6b] md:grid">
        <div className="col-span-1 font-mono">Step</div>
        <div className="col-span-5">Stage and rule</div>
        <div className="col-span-4">Live mainnet state</div>
        <div className="col-span-2 text-right">Action</div>
      </div>

      {/* Rungs 01 - 03: Gate & x402 Execution Ladder */}
      {gateRows.map((row) => {
        const res = results[row.mode];
        const isRunning = runningMode === row.mode;
        const isSelected = selectedTrace === row.mode;
        const status = res?.response?.status;
        const latency = res?.response?.latencyMs;
        const tier = res?.response?.headers["x-clear402-tier"];
        const tx = res?.response?.headers["x-clear402-tx"];

        return (
          <div
            key={row.mode}
            className={`grid grid-cols-1 items-center gap-4 border-b border-[#e5e7eb] py-5 transition-colors md:grid-cols-12 ${
              isSelected ? "bg-[#f4f2f0]/60" : "hover:bg-[#f4f2f0]/35"
            }`}
          >
            <div className="flex items-center gap-3 md:col-span-1">
              <span className="font-mono text-[13px] tabular-nums text-[#6d6c6b]">
                {row.step}
              </span>
            </div>

            <div className="md:col-span-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[15px] text-[#0c0a08]">{row.stage}</span>
                <span className="font-mono text-[12px] text-[#6d6c6b]">
                  {row.protocol}
                </span>
              </div>
              <p className="mt-1 text-[13px] text-[#0c0a08]/60">{row.detail}</p>
            </div>

            <div className="md:col-span-4">
              {isRunning ? (
                <div className="inline-flex items-center gap-2 font-mono text-[12px] text-[#0c0a08]">
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                  <span>
                    {row.mode === "metered_paid"
                      ? "Settling on Celo Mainnet..."
                      : "Running check..."}
                  </span>
                </div>
              ) : res?.ok && status ? (
                <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] tabular-nums">
                  <span
                    className={`rounded-[6px] border px-2 py-0.5 ${row.badgeTone}`}
                  >
                    HTTP {status}
                  </span>
                  {tier && <span className="text-[#0c0a08]">{tier}</span>}
                  {latency !== undefined && (
                    <span className="text-[#6d6c6b]">{latency} ms</span>
                  )}
                  {tx && (
                    <a
                      href={`https://celoscan.io/tx/${tx}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#166534] underline underline-offset-4"
                    >
                      <span>{tx.slice(0, 10)}...</span>
                      <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedTrace(isSelected ? null : row.mode)
                    }
                    className="text-[#6d6c6b] underline underline-offset-4 hover:text-[#0c0a08]"
                  >
                    {isSelected ? "Hide trace" : "Inspect"}
                  </button>
                </div>
              ) : res && !res.ok ? (
                <span className="font-mono text-[12px] text-[#991b1b]">
                  {res.error}
                </span>
              ) : (
                <div className="flex items-center gap-2 font-mono text-[12px] text-[#6d6c6b]">
                  <span className="rounded-[6px] border border-[#e5e7eb] px-2 py-0.5">
                    Expect {row.expectedBadge}
                  </span>
                  <span>Not run yet</span>
                </div>
              )}
            </div>

            <div className="flex md:col-span-2 md:justify-end">
              <button
                type="button"
                disabled={runningMode !== null}
                onClick={() => runGate(row.mode)}
                className={`inline-flex h-9 items-center justify-center rounded-[6px] px-3.5 text-[13px] transition-colors disabled:opacity-50 ${
                  row.primary
                    ? "bg-[#e4f222] text-[#0c0a08] hover:bg-[#f5ff78]"
                    : "border border-[#0c0a08] bg-white text-[#0c0a08] hover:bg-[#f4f2f0]"
                }`}
              >
                {row.actionLabel}
              </button>
            </div>
          </div>
        );
      })}

      {/* Inline Trace Drawer Row (opens cleanly beneath rung 03 when any step is inspected) */}
      {selectedTrace && activeTrace?.ok && activeTrace.response && (
        <div
          aria-live="polite"
          className="border-b border-[#e5e7eb] bg-[#f4f2f0]/70 px-4 py-5 sm:px-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 font-mono text-[12px]">
              <span className="text-[#0c0a08]">
                {activeTrace.request?.method} {activeTrace.request?.url}
              </span>
              <span className="text-[#6d6c6b]">
                Stage: {activeTrace.response.headers["x-clear402-stage"] || "done"}
              </span>
              <span className="text-[#6d6c6b]">
                Limit: {activeTrace.response.headers["x-clear402-ratelimit"] || "0 req/min"}
              </span>
              {activeTxHash && (
                <a
                  href={`https://celoscan.io/tx/${activeTxHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#166534] underline underline-offset-4"
                >
                  CeloScan tx
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </a>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyCurl}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#d2cecb] bg-white px-2.5 font-mono text-[11px] text-[#0c0a08] hover:border-[#0c0a08]"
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
              <button
                type="button"
                onClick={() => setSelectedTrace(null)}
                className="inline-flex h-8 items-center rounded-[6px] px-2.5 font-mono text-[11px] text-[#6d6c6b] hover:text-[#0c0a08]"
              >
                Close
              </button>
            </div>
          </div>

          <pre className="mt-3 max-h-[280px] overflow-auto rounded-[8px] bg-[#1a1919] p-4 font-mono text-[11.5px] leading-[1.6] text-white/90">
            <code>{JSON.stringify(activeTrace.response.body, null, 2)}</code>
          </pre>
        </div>
      )}

      {/* Rung 04: Textile FX Quote Row */}
      <div className="grid grid-cols-1 items-center gap-4 border-b border-[#e5e7eb] py-5 md:grid-cols-12">
        <div className="md:col-span-1">
          <span className="font-mono text-[13px] tabular-nums text-[#6d6c6b]">
            04
          </span>
        </div>

        <div className="md:col-span-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] text-[#0c0a08]">Local FX quote</span>
            <span className="font-mono text-[12px] text-[#6d6c6b]">
              Textile FX v2 · 0xa9AA...35b3
            </span>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            {CORRIDORS.map((item) => (
              <button
                key={item.symbol}
                type="button"
                onClick={() => {
                  setCorridor(item.symbol);
                  setQuoteData(null);
                  setSettleData(null);
                }}
                className={`h-8 rounded-[6px] border px-2.5 font-mono text-[12px] transition-colors ${
                  corridor === item.symbol
                    ? "border-[#1a1919] bg-[#1a1919] text-white"
                    : "border-[#e5e7eb] bg-white text-[#0c0a08] hover:border-[#0c0a08]"
                }`}
              >
                USDt -&gt; {item.symbol}
              </button>
            ))}

            <input
              aria-label="Sell amount in USDt"
              type="text"
              inputMode="decimal"
              value={usdtAmount}
              onChange={(e) => setUsdtAmount(e.target.value)}
              className="h-8 w-20 rounded-[6px] border border-[#d2cecb] bg-white px-2.5 font-mono text-[12px] tabular-nums text-[#0c0a08] outline-none focus:border-[#0c0a08]"
            />

            <div className="flex items-center gap-1">
              {PRESET_AMOUNTS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setUsdtAmount(preset)}
                  className={`rounded-[4px] px-1.5 py-1 font-mono text-[11px] ${
                    usdtAmount === preset
                      ? "bg-[#f4f2f0] text-[#0c0a08]"
                      : "text-[#6d6c6b] hover:text-[#0c0a08]"
                  }`}
                >
                  ${preset}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div aria-live="polite" className="md:col-span-4">
          {quoting ? (
            <div className="inline-flex items-center gap-2 font-mono text-[12px] text-[#0c0a08]">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
              <span>Fetching Textile FX liquidity...</span>
            </div>
          ) : quoteData?.ok && quoteData.quote ? (
            <div className="font-mono text-[12px] tabular-nums">
              <div className="text-[#0c0a08]">
                {quoteData.quote.sellAmountUsdt} {quoteData.quote.sellSymbol} -&gt;{" "}
                {quoteData.quote.estimatedBuyAmount} {quoteData.quote.buySymbol}
              </div>
              <div className="mt-0.5 text-[#6d6c6b]">
                Rate {computedRate} {quoteData.quote.buySymbol}/USDt · Cap $2.00
              </div>
            </div>
          ) : quoteData && !quoteData.ok ? (
            <span className="font-mono text-[12px] text-[#991b1b]">
              {quoteData.error}
            </span>
          ) : (
            <span className="font-mono text-[12px] text-[#6d6c6b]">
              Hard cap $2.00 · Pre-flight eth_call ready
            </span>
          )}
        </div>

        <div className="flex md:col-span-2 md:justify-end">
          <button
            type="button"
            disabled={quoting}
            onClick={fetchQuote}
            className="inline-flex h-9 items-center justify-center rounded-[6px] bg-[#1a1919] px-3.5 text-[13px] text-white transition-colors hover:bg-[#0c0a08] disabled:opacity-50"
          >
            Get live quote
          </button>
        </div>
      </div>

      {/* Rung 05: Local Currency Settlement & Off-Ramp Row */}
      <div className="grid grid-cols-1 items-center gap-4 border-b border-[#e5e7eb] py-5 md:grid-cols-12">
        <div className="md:col-span-1">
          <span className="font-mono text-[13px] tabular-nums text-[#6d6c6b]">
            05
          </span>
        </div>

        <div className="md:col-span-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[15px] text-[#0c0a08]">
              Mainnet sweep and off-ramp
            </span>
            <span className="font-mono text-[12px] text-[#6d6c6b]">
              ERC-8021 · celo_28beb86ba178
            </span>
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-3 font-mono text-[12px]">
            <a
              href={selectedCorridor.rampUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#0c0a08] underline underline-offset-4"
            >
              <span>{selectedCorridor.rampLabel}</span>
              <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
            </a>
            <a
              href="https://celoscan.io/tx/0x182a5d939280bc9fc625d7ef5a17c1d34c718098532e42d51c40de3760402326"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[#6d6c6b] underline underline-offset-4 hover:text-[#0c0a08]"
            >
              <span>Confirmed swap proof</span>
              <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
            </a>
          </div>
        </div>

        <div aria-live="polite" className="md:col-span-4">
          {settling ? (
            <div className="inline-flex items-center gap-2 font-mono text-[12px] text-[#0c0a08]">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
              <span>Simulating and broadcasting...</span>
            </div>
          ) : settleData?.ok && settleData.settlement ? (
            <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] text-[#166534]">
              <span>
                Settled {settleData.settlement.buyAmount}{" "}
                {settleData.settlement.buySymbol}
              </span>
              {settleData.settlement.explorerUrl && (
                <a
                  href={settleData.settlement.explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 underline underline-offset-4"
                >
                  CeloScan
                  <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                </a>
              )}
            </div>
          ) : settleData && !settleData.ok ? (
            <span className="font-mono text-[12px] text-[#92400e]">
              {settleData.error}
            </span>
          ) : (
            <span className="font-mono text-[12px] text-[#6d6c6b]">
              Non-self-payout guard active · Requires live quote
            </span>
          )}
        </div>

        <div className="flex md:col-span-2 md:justify-end">
          <button
            type="button"
            disabled={settling || !quoteData?.ok}
            onClick={executeSweep}
            className="inline-flex h-9 items-center justify-center rounded-[6px] bg-[#e4f222] px-3.5 text-[13px] text-[#0c0a08] transition-colors hover:bg-[#f5ff78] disabled:cursor-not-allowed disabled:opacity-45"
          >
            Execute swap
          </button>
        </div>
      </div>

      {/* Quiet Footer Note on Self Agent ID Discount */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-4 font-mono text-[11px] text-[#6d6c6b]">
        <span>
          Self Agent ID holders on Celo Mainnet automatically unlock 1.00 cNGN
          priority pricing (67% off, 60 req/min)
        </span>
        <span>Chain ID 42220</span>
      </div>
    </div>
  );
}
