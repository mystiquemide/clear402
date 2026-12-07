"use client";

import { useState } from "react";
import { ArrowUpRight, Check, Copy, RefreshCw } from "lucide-react";

type GateMode = "unverified_bot" | "metered_unpaid" | "metered_paid";
type MobileStage = "01" | "02" | "03" | "04";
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

const MOBILE_STAGES: { id: MobileStage; short: string; title: string }[] = [
  { id: "01", short: "01 Gate", title: "Identity gate" },
  { id: "02", short: "02 402", title: "Payment challenge" },
  { id: "03", short: "03 x402", title: "x402 settlement" },
  { id: "04", short: "04 FX", title: "Local FX sweep" },
];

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
  const [results, setResults] = useState<Partial<Record<GateMode, GateRunResult>>>(
    {}
  );
  const [runningMode, setRunningMode] = useState<GateMode | null>(null);
  const [selectedTrace, setSelectedTrace] = useState<GateMode | null>(null);
  const [mobileStage, setMobileStage] = useState<MobileStage>("01");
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
          error: "Could not reach gateway endpoint",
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
        error: "Could not reach Textile FX",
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
        error: "Swap failed. Check USDt balance.",
      });
    } finally {
      setSettling(false);
    }
  }

  const r403 = results.unverified_bot;
  const r402 = results.metered_unpaid;
  const r200 = results.metered_paid;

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

  const computedRate =
    quoteData?.ok &&
    quoteData.quote &&
    Number(quoteData.quote.sellAmountUsdt) > 0
      ? (
          Number(quoteData.quote.estimatedBuyAmount) /
          Number(quoteData.quote.sellAmountUsdt)
        ).toFixed(4)
      : null;

  function renderGateState(
    mode: GateMode,
    res: GateRunResult | undefined,
    expected: string,
    tone: string
  ) {
    if (runningMode === mode) {
      return (
        <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-[#0c0a08]">
          <RefreshCw className="h-3 w-3 animate-spin" strokeWidth={1.5} />
          <span>Running...</span>
        </span>
      );
    }
    if (res?.ok && res.response) {
      const tx = res.response.headers["x-clear402-tx"];
      return (
        <div className="space-y-1 font-mono text-[11.5px] tabular-nums">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`rounded-[4px] border px-1.5 py-0.5 ${tone}`}>
              HTTP {res.response.status}
            </span>
            <span className="text-[#6d6c6b]">{res.response.latencyMs} ms</span>
          </div>
          <div className="text-[#0c0a08]">
            {res.response.headers["x-clear402-tier"] || "BLOCKED_BOT"}
          </div>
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
        </div>
      );
    }
    if (res && !res.ok) {
      return (
        <span className="font-mono text-[11.5px] text-[#991b1b]">
          {res.error}
        </span>
      );
    }
    return (
      <div className="font-mono text-[11.5px] text-[#6d6c6b]">
        Ready to test (HTTP {expected})
      </div>
    );
  }

  function renderFxState() {
    if (quoting || settling) {
      return (
        <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-[#0c0a08]">
          <RefreshCw className="h-3 w-3 animate-spin" strokeWidth={1.5} />
          <span>{quoting ? "Quoting..." : "Swapping..."}</span>
        </span>
      );
    }
    if (settleData?.ok && settleData.settlement) {
      return (
        <div className="space-y-1 font-mono text-[11.5px] text-[#166534]">
          <div>
            Settled {settleData.settlement.buyAmount}{" "}
            {settleData.settlement.buySymbol}
          </div>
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
      );
    }
    if (settleData && !settleData.ok) {
      return (
        <span className="font-mono text-[11.5px] text-[#92400e]">
          {settleData.error}
        </span>
      );
    }
    if (quoteData?.ok && quoteData.quote) {
      return (
        <div className="font-mono text-[11.5px] tabular-nums">
          <div className="text-[#0c0a08]">
            {quoteData.quote.sellAmountUsdt} USDt -&gt;{" "}
            {quoteData.quote.estimatedBuyAmount} {quoteData.quote.buySymbol}
          </div>
          <div className="mt-0.5 text-[11px] text-[#6d6c6b]">
            {computedRate} {quoteData.quote.buySymbol}/USDt
          </div>
        </div>
      );
    }
    if (quoteData && !quoteData.ok) {
      return (
        <span className="font-mono text-[11.5px] text-[#991b1b]">
          {quoteData.error}
        </span>
      );
    }
    return (
      <div className="font-mono text-[11.5px] text-[#6d6c6b]">
        Cap $2.00 USDt · eth_call ready
      </div>
    );
  }

  function renderFxInputs() {
    return (
      <div>
        <div className="flex flex-wrap gap-1.5">
          {CORRIDORS.map((item) => (
            <button
              key={item.symbol}
              type="button"
              onClick={() => {
                setCorridor(item.symbol);
                setQuoteData(null);
                setSettleData(null);
              }}
              className={`h-7 rounded-[4px] border px-2 font-mono text-[11px] transition-colors ${
                corridor === item.symbol
                  ? "border-[#1a1919] bg-[#1a1919] text-white"
                  : "border-[#e5e7eb] bg-white text-[#0c0a08] hover:border-[#0c0a08]"
              }`}
            >
              {item.symbol}
            </button>
          ))}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <input
            aria-label="Sell amount in USDt"
            type="text"
            inputMode="decimal"
            value={usdtAmount}
            onChange={(e) => setUsdtAmount(e.target.value)}
            className="h-7 w-16 rounded-[4px] border border-[#d2cecb] bg-white px-2 font-mono text-[11.5px] tabular-nums text-[#0c0a08] outline-none focus:border-[#0c0a08]"
          />
          {PRESET_AMOUNTS.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setUsdtAmount(preset)}
              className={`rounded-[4px] px-1.5 py-0.5 font-mono text-[10.5px] ${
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
    );
  }

  const mobileStageMeta =
    MOBILE_STAGES.find((s) => s.id === mobileStage) ?? MOBILE_STAGES[0];

  return (
    <div>
      {/* MOBILE (< md): Compact 2-Column Cross-Labeled Matrix with Zero Horizontal Scroll */}
      <div className="md:hidden">
        <div
          role="tablist"
          aria-label="Gateway stages"
          className="grid grid-cols-4 border-x border-t border-[#d2cecb] bg-[#f4f2f0]"
        >
          {MOBILE_STAGES.map((st, idx) => (
            <button
              key={st.id}
              role="tab"
              aria-selected={mobileStage === st.id}
              type="button"
              onClick={() => setMobileStage(st.id)}
              className={`py-2.5 text-center font-mono text-[11px] transition-colors ${
                idx < 3 ? "border-r border-[#d2cecb]" : ""
              } ${
                mobileStage === st.id
                  ? "bg-white text-[#0c0a08]"
                  : "text-[#6d6c6b]"
              }`}
            >
              {st.short}
            </button>
          ))}
        </div>

        <table className="w-full table-fixed border-collapse border border-[#d2cecb] bg-white text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-[#d2cecb] bg-[#f4f2f0]/70">
              <th className="w-[100px] border-r border-[#d2cecb] px-3 py-2.5 font-mono text-[11px] font-normal text-[#6d6c6b]">
                Layer
              </th>
              <th className="px-3 py-2.5 font-normal text-[#0c0a08]">
                <span className="font-mono text-[11px] text-[#6d6c6b]">
                  {mobileStageMeta.id}
                </span>{" "}
                {mobileStageMeta.title}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e5e7eb] align-top">
            <tr>
              <th className="border-r border-[#d2cecb] bg-[#f4f2f0]/50 px-3 py-2.5 font-mono text-[11px] font-normal text-[#0c0a08]">
                Protocol
              </th>
              <td className="px-3 py-2.5">
                {mobileStage === "01" && (
                  <>
                    <div>SelfAgentRegistry</div>
                    <div className="font-mono text-[11px] text-[#6d6c6b]">
                      0xaC3D...5944
                    </div>
                  </>
                )}
                {mobileStage === "02" && (
                  <>
                    <div>Clear402 middleware</div>
                    <div className="break-all font-mono text-[11px] text-[#6d6c6b]">
                      /api/v1/corridor-intel?mode=metered
                    </div>
                  </>
                )}
                {mobileStage === "03" && (
                  <>
                    <div>Celo x402 facilitator</div>
                    <div className="font-mono text-[11px] text-[#6d6c6b]">
                      api.x402.celo.org · Permit2
                    </div>
                  </>
                )}
                {mobileStage === "04" && (
                  <>
                    <div>Textile FX v2 Reactor</div>
                    <div className="font-mono text-[11px] text-[#6d6c6b]">
                      0xa9AA...35b3 · celo_28beb86ba178
                    </div>
                  </>
                )}
              </td>
            </tr>

            <tr>
              <th className="border-r border-[#d2cecb] bg-[#f4f2f0]/50 px-3 py-2.5 font-mono text-[11px] font-normal text-[#0c0a08]">
                Rule
              </th>
              <td className="px-3 py-2.5 text-[#0c0a08]/75">
                {mobileStage === "01" &&
                  "Strict route rejects unverified bots before payment runs (0 req/min)"}
                {mobileStage === "02" &&
                  "Metered route quotes 3.00 cNGN surcharge (5 req/min) vs 1.00 cNGN verified"}
                {mobileStage === "03" &&
                  "Signs Permit2 header and settles 3.00 cNGN directly to PayTo on Celo"}
                {mobileStage === "04" && renderFxInputs()}
              </td>
            </tr>

            <tr>
              <th className="border-r border-[#d2cecb] bg-[#f4f2f0]/50 px-3 py-2.5 font-mono text-[11px] font-normal text-[#0c0a08]">
                Live state
              </th>
              <td aria-live="polite" className="px-3 py-2.5">
                {mobileStage === "01" &&
                  renderGateState(
                    "unverified_bot",
                    r403,
                    "403",
                    "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]"
                  )}
                {mobileStage === "02" &&
                  renderGateState(
                    "metered_unpaid",
                    r402,
                    "402",
                    "border-[#fde68a] bg-[#fffbeb] text-[#92400e]"
                  )}
                {mobileStage === "03" &&
                  renderGateState(
                    "metered_paid",
                    r200,
                    "200",
                    "border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]"
                  )}
                {mobileStage === "04" && renderFxState()}
              </td>
            </tr>

            <tr>
              <th className="border-r border-[#d2cecb] bg-[#f4f2f0]/50 px-3 py-2.5 font-mono text-[11px] font-normal text-[#0c0a08]">
                Proof
              </th>
              <td className="px-3 py-2.5 font-mono text-[11.5px]">
                {mobileStage === "01" &&
                  (r403?.ok ? (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedTrace(
                          selectedTrace === "unverified_bot"
                            ? null
                            : "unverified_bot"
                        )
                      }
                      className="text-[#0c0a08] underline underline-offset-4"
                    >
                      {selectedTrace === "unverified_bot"
                        ? "Hide JSON trace"
                        : "Inspect JSON trace"}
                    </button>
                  ) : (
                    <span className="text-[#6d6c6b]">Run step 01 first</span>
                  ))}
                {mobileStage === "02" &&
                  (r402?.ok ? (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedTrace(
                          selectedTrace === "metered_unpaid"
                            ? null
                            : "metered_unpaid"
                        )
                      }
                      className="text-[#0c0a08] underline underline-offset-4"
                    >
                      {selectedTrace === "metered_unpaid"
                        ? "Hide JSON trace"
                        : "Inspect JSON trace"}
                    </button>
                  ) : (
                    <span className="text-[#6d6c6b]">Run step 02 first</span>
                  ))}
                {mobileStage === "03" &&
                  (r200?.ok ? (
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedTrace(
                          selectedTrace === "metered_paid"
                            ? null
                            : "metered_paid"
                        )
                      }
                      className="text-[#0c0a08] underline underline-offset-4"
                    >
                      {selectedTrace === "metered_paid"
                        ? "Hide JSON trace"
                        : "Inspect JSON trace"}
                    </button>
                  ) : (
                    <a
                      href="https://celoscan.io/tx/0xf378e2d59dca5ca19d6745dc443e44ab3b91249814b5a6ff17e880f572dac150"
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[#6d6c6b] underline underline-offset-4"
                    >
                      <span>Last live tx</span>
                      <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                    </a>
                  ))}
                {mobileStage === "04" && (
                  <div className="flex flex-wrap gap-3">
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
                      className="inline-flex items-center gap-1 text-[#6d6c6b] underline underline-offset-4"
                    >
                      <span>Swap tx</span>
                      <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                    </a>
                  </div>
                )}
              </td>
            </tr>

            <tr className="bg-[#f4f2f0]/30">
              <th className="border-r border-[#d2cecb] bg-[#f4f2f0]/50 px-3 py-3 font-mono text-[11px] font-normal text-[#0c0a08]">
                Action
              </th>
              <td className="px-3 py-3">
                {mobileStage === "01" && (
                  <button
                    type="button"
                    disabled={runningMode !== null}
                    onClick={() => runGate("unverified_bot")}
                    className="inline-flex h-9 w-full items-center justify-center rounded-[6px] border border-[#0c0a08] bg-white px-3 text-[13px] text-[#0c0a08]"
                  >
                    Test 403 block
                  </button>
                )}
                {mobileStage === "02" && (
                  <button
                    type="button"
                    disabled={runningMode !== null}
                    onClick={() => runGate("metered_unpaid")}
                    className="inline-flex h-9 w-full items-center justify-center rounded-[6px] border border-[#0c0a08] bg-white px-3 text-[13px] text-[#0c0a08]"
                  >
                    Test 402 challenge
                  </button>
                )}
                {mobileStage === "03" && (
                  <button
                    type="button"
                    disabled={runningMode !== null}
                    onClick={() => runGate("metered_paid")}
                    className="inline-flex h-9 w-full items-center justify-center rounded-[6px] bg-[#e4f222] px-3 text-[13px] text-[#0c0a08]"
                  >
                    Settle 3.00 cNGN
                  </button>
                )}
                {mobileStage === "04" && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={quoting}
                      onClick={fetchQuote}
                      className="inline-flex h-9 flex-1 items-center justify-center rounded-[6px] bg-[#1a1919] px-3 text-[13px] text-white"
                    >
                      Quote
                    </button>
                    <button
                      type="button"
                      disabled={settling || !quoteData?.ok}
                      onClick={executeSweep}
                      className="inline-flex h-9 flex-1 items-center justify-center rounded-[6px] bg-[#e4f222] px-3 text-[13px] text-[#0c0a08] disabled:opacity-45"
                    >
                      Swap
                    </button>
                  </div>
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* DESKTOP (md+): Compact 2D Cross-Labeled Matrix Table */}
      <div className="hidden overflow-x-auto border border-[#d2cecb] bg-white md:block">
        <table className="w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="border-b border-[#d2cecb] bg-[#f4f2f0]">
              <th className="w-[128px] border-r border-[#d2cecb] px-3 py-2.5 font-mono text-[11px] font-normal text-[#6d6c6b]">
                Layer / Stage
              </th>
              <th className="border-r border-[#e5e7eb] px-3 py-2.5 font-normal">
                <span className="font-mono text-[11px] text-[#6d6c6b]">01</span>{" "}
                <span className="text-[13px] text-[#0c0a08]">Identity gate</span>
              </th>
              <th className="border-r border-[#e5e7eb] px-3 py-2.5 font-normal">
                <span className="font-mono text-[11px] text-[#6d6c6b]">02</span>{" "}
                <span className="text-[13px] text-[#0c0a08]">
                  Payment challenge
                </span>
              </th>
              <th className="border-r border-[#e5e7eb] px-3 py-2.5 font-normal">
                <span className="font-mono text-[11px] text-[#6d6c6b]">03</span>{" "}
                <span className="text-[13px] text-[#0c0a08]">
                  x402 settlement
                </span>
              </th>
              <th className="px-3 py-2.5 font-normal">
                <span className="font-mono text-[11px] text-[#6d6c6b]">04</span>{" "}
                <span className="text-[13px] text-[#0c0a08]">Local FX sweep</span>
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#e5e7eb] align-top text-[12.5px]">
            <tr>
              <th
                scope="row"
                className="border-r border-[#d2cecb] bg-[#f4f2f0]/60 px-3 py-2.5 font-mono text-[11.5px] font-normal text-[#0c0a08]"
              >
                Protocol
              </th>
              <td className="border-r border-[#e5e7eb] px-3 py-2.5">
                <div>SelfAgentRegistry</div>
                <div className="font-mono text-[11px] text-[#6d6c6b]">
                  0xaC3D...5944
                </div>
              </td>
              <td className="border-r border-[#e5e7eb] px-3 py-2.5">
                <div>Clear402 middleware</div>
                <div className="truncate font-mono text-[11px] text-[#6d6c6b]">
                  /api/v1/corridor-intel?mode=metered
                </div>
              </td>
              <td className="border-r border-[#e5e7eb] px-3 py-2.5">
                <div>Celo x402 facilitator</div>
                <div className="font-mono text-[11px] text-[#6d6c6b]">
                  api.x402.celo.org · Permit2
                </div>
              </td>
              <td className="px-3 py-2.5">
                <div>Textile FX v2 Reactor</div>
                <div className="font-mono text-[11px] text-[#6d6c6b]">
                  0xa9AA...35b3 · celo_28beb86ba178
                </div>
              </td>
            </tr>

            <tr>
              <th
                scope="row"
                className="border-r border-[#d2cecb] bg-[#f4f2f0]/60 px-3 py-2.5 font-mono text-[11.5px] font-normal text-[#0c0a08]"
              >
                Rule &amp; inputs
              </th>
              <td className="border-r border-[#e5e7eb] px-3 py-2.5 text-[#0c0a08]/75">
                Rejects unverified bots before payment runs (0 req/min)
              </td>
              <td className="border-r border-[#e5e7eb] px-3 py-2.5 text-[#0c0a08]/75">
                3.00 cNGN metered surcharge (5 rpm) vs 1.00 cNGN verified
              </td>
              <td className="border-r border-[#e5e7eb] px-3 py-2.5 text-[#0c0a08]/75">
                Signs Permit2 and settles 3.00 cNGN directly to PayTo
              </td>
              <td className="px-3 py-2.5">{renderFxInputs()}</td>
            </tr>

            <tr>
              <th
                scope="row"
                className="border-r border-[#d2cecb] bg-[#f4f2f0]/60 px-3 py-2.5 font-mono text-[11.5px] font-normal text-[#0c0a08]"
              >
                Live state
              </th>
              <td
                aria-live="polite"
                className="border-r border-[#e5e7eb] px-3 py-2.5"
              >
                {renderGateState(
                  "unverified_bot",
                  r403,
                  "403",
                  "border-[#fecaca] bg-[#fef2f2] text-[#991b1b]"
                )}
              </td>
              <td
                aria-live="polite"
                className="border-r border-[#e5e7eb] px-3 py-2.5"
              >
                {renderGateState(
                  "metered_unpaid",
                  r402,
                  "402",
                  "border-[#fde68a] bg-[#fffbeb] text-[#92400e]"
                )}
              </td>
              <td
                aria-live="polite"
                className="border-r border-[#e5e7eb] px-3 py-2.5"
              >
                {renderGateState(
                  "metered_paid",
                  r200,
                  "200",
                  "border-[#bbf7d0] bg-[#f0fdf4] text-[#166534]"
                )}
              </td>
              <td aria-live="polite" className="px-3 py-2.5">
                {renderFxState()}
              </td>
            </tr>

            <tr>
              <th
                scope="row"
                className="border-r border-[#d2cecb] bg-[#f4f2f0]/60 px-3 py-2.5 font-mono text-[11.5px] font-normal text-[#0c0a08]"
              >
                Trace &amp; proof
              </th>
              <td className="border-r border-[#e5e7eb] px-3 py-2.5 font-mono text-[11.5px]">
                {r403?.ok ? (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedTrace(
                        selectedTrace === "unverified_bot"
                          ? null
                          : "unverified_bot"
                      )
                    }
                    className="text-[#0c0a08] underline underline-offset-4"
                  >
                    {selectedTrace === "unverified_bot"
                      ? "Hide trace"
                      : "Inspect trace"}
                  </button>
                ) : (
                  <span className="text-[#6d6c6b]">Run step 01</span>
                )}
              </td>
              <td className="border-r border-[#e5e7eb] px-3 py-2.5 font-mono text-[11.5px]">
                {r402?.ok ? (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedTrace(
                        selectedTrace === "metered_unpaid"
                          ? null
                          : "metered_unpaid"
                      )
                    }
                    className="text-[#0c0a08] underline underline-offset-4"
                  >
                    {selectedTrace === "metered_unpaid"
                      ? "Hide trace"
                      : "Inspect trace"}
                  </button>
                ) : (
                  <span className="text-[#6d6c6b]">Run step 02</span>
                )}
              </td>
              <td className="border-r border-[#e5e7eb] px-3 py-2.5 font-mono text-[11.5px]">
                {r200?.ok ? (
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedTrace(
                        selectedTrace === "metered_paid" ? null : "metered_paid"
                      )
                    }
                    className="text-[#0c0a08] underline underline-offset-4"
                  >
                    {selectedTrace === "metered_paid"
                      ? "Hide trace"
                      : "Inspect trace"}
                  </button>
                ) : (
                  <a
                    href="https://celoscan.io/tx/0xf378e2d59dca5ca19d6745dc443e44ab3b91249814b5a6ff17e880f572dac150"
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[#6d6c6b] underline underline-offset-4 hover:text-[#0c0a08]"
                  >
                    <span>Last live tx</span>
                    <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                  </a>
                )}
              </td>
              <td className="px-3 py-2.5 font-mono text-[11.5px]">
                <div className="flex flex-wrap gap-3">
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
                    <span>Swap tx</span>
                    <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                  </a>
                </div>
              </td>
            </tr>

            <tr className="bg-[#f4f2f0]/30">
              <th
                scope="row"
                className="border-r border-[#d2cecb] bg-[#f4f2f0]/60 px-3 py-3 font-mono text-[11.5px] font-normal text-[#0c0a08]"
              >
                Action
              </th>
              <td className="border-r border-[#e5e7eb] px-3 py-3">
                <button
                  type="button"
                  disabled={runningMode !== null}
                  onClick={() => runGate("unverified_bot")}
                  className="inline-flex h-8 w-full items-center justify-center rounded-[6px] border border-[#0c0a08] bg-white px-2.5 text-[12.5px] text-[#0c0a08] transition-colors hover:bg-[#f4f2f0] disabled:opacity-50"
                >
                  Test 403 block
                </button>
              </td>
              <td className="border-r border-[#e5e7eb] px-3 py-3">
                <button
                  type="button"
                  disabled={runningMode !== null}
                  onClick={() => runGate("metered_unpaid")}
                  className="inline-flex h-8 w-full items-center justify-center rounded-[6px] border border-[#0c0a08] bg-white px-2.5 text-[12.5px] text-[#0c0a08] transition-colors hover:bg-[#f4f2f0] disabled:opacity-50"
                >
                  Test 402 challenge
                </button>
              </td>
              <td className="border-r border-[#e5e7eb] px-3 py-3">
                <button
                  type="button"
                  disabled={runningMode !== null}
                  onClick={() => runGate("metered_paid")}
                  className="inline-flex h-8 w-full items-center justify-center rounded-[6px] bg-[#e4f222] px-2.5 text-[12.5px] text-[#0c0a08] transition-colors hover:bg-[#f5ff78] disabled:opacity-50"
                >
                  Settle 3.00 cNGN
                </button>
              </td>
              <td className="px-3 py-3">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    disabled={quoting}
                    onClick={fetchQuote}
                    className="inline-flex h-8 flex-1 items-center justify-center rounded-[6px] bg-[#1a1919] px-2 text-[12.5px] text-white transition-colors hover:bg-[#0c0a08] disabled:opacity-50"
                  >
                    Quote
                  </button>
                  <button
                    type="button"
                    disabled={settling || !quoteData?.ok}
                    onClick={executeSweep}
                    className="inline-flex h-8 flex-1 items-center justify-center rounded-[6px] bg-[#e4f222] px-2 text-[12.5px] text-[#0c0a08] transition-colors hover:bg-[#f5ff78] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Swap
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Inline Trace Panel directly beneath the matrix when inspecting a stage */}
      {selectedTrace && activeTrace?.ok && activeTrace.response && (
        <div
          aria-live="polite"
          className="border-x border-b border-[#d2cecb] bg-[#f4f2f0]/70 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3 font-mono text-[11.5px]">
              <span className="break-all text-[#0c0a08]">
                {activeTrace.request?.method} {activeTrace.request?.url}
              </span>
              <span className="text-[#6d6c6b]">
                Stage: {activeTrace.response.headers["x-clear402-stage"] || "done"}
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
                className="inline-flex h-7 items-center gap-1.5 rounded-[4px] border border-[#d2cecb] bg-white px-2 font-mono text-[11px] text-[#0c0a08] hover:border-[#0c0a08]"
              >
                {copiedCurl ? (
                  <>
                    <Check
                      className="h-3 w-3 text-[#166534]"
                      strokeWidth={1.5}
                    />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" strokeWidth={1.5} />
                    <span>Copy curl</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setSelectedTrace(null)}
                className="inline-flex h-7 items-center rounded-[4px] px-2 font-mono text-[11px] text-[#6d6c6b] hover:text-[#0c0a08]"
              >
                Close
              </button>
            </div>
          </div>

          <pre className="mt-3 max-h-[240px] overflow-auto rounded-[6px] bg-[#1a1919] p-3.5 font-mono text-[11px] leading-[1.55] text-white/90">
            <code>{JSON.stringify(activeTrace.response.body, null, 2)}</code>
          </pre>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 font-mono text-[11px] text-[#6d6c6b]">
        <span>
          Self Agent ID holders unlock 1.00 cNGN priority pricing (67% off, 60
          req/min)
        </span>
        <span>Chain ID 42220</span>
      </div>
    </div>
  );
}
