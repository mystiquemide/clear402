"use client";

import { useState } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";

type Corridor = "cNGN" | "wBRL" | "wARS";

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
    payoutTxHash?: string;
    buyAmount?: string;
    buySymbol?: string;
    attributionTag?: string;
    attributionVerified?: boolean;
    explorerUrl?: string;
    offRampUrl?: string;
  };
}

const CORRIDORS: {
  symbol: Corridor;
  label: string;
  rampUrl: string;
  rampLabel: string;
}[] = [
  {
    symbol: "cNGN",
    label: "USDt -> cNGN",
    rampUrl: "https://cngn.co",
    rampLabel: "cngn.co Off-Ramp",
  },
  {
    symbol: "wBRL",
    label: "USDt -> wBRL",
    rampUrl: "https://www.ripio.com",
    rampLabel: "Ripio wBRL Ramp",
  },
  {
    symbol: "wARS",
    label: "USDt -> wARS",
    rampUrl: "https://www.ripio.com",
    rampLabel: "Ripio wARS Ramp",
  },
];

const PRESET_AMOUNTS = ["1.00", "1.50", "2.00"];

export function TextileFxRail() {
  const [corridor, setCorridor] = useState<Corridor>("cNGN");
  const [usdtAmount, setUsdtAmount] = useState("1.00");
  const [quoting, setQuoting] = useState(false);
  const [settling, setSettling] = useState(false);
  const [quoteData, setQuoteData] = useState<QuoteResponse | null>(null);
  const [settleData, setSettleData] = useState<SettleResponse | null>(null);

  const selectedMeta =
    CORRIDORS.find((c) => c.symbol === corridor) ?? CORRIDORS[0];

  async function fetchQuote(overrideAmount?: string) {
    const amount = overrideAmount ?? usdtAmount;
    setQuoting(true);
    setSettleData(null);
    try {
      const res = await fetch("/api/fx/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ buySymbol: corridor, usdtAmount: amount }),
      });
      const data = (await res.json()) as QuoteResponse;
      setQuoteData(data);
    } catch {
      setQuoteData({
        ok: false,
        error:
          "Could not reach Textile FX right now. Try fetching the quote again.",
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
        error:
          "Could not submit the swap right now. Check the gateway wallet USDt balance and retry.",
      });
    } finally {
      setSettling(false);
    }
  }

  return (
    <div className="rounded-[12px] border border-[rgba(33,33,33,0.1)] bg-[#f4f2f0] p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(33,33,33,0.1)] pb-4">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
            Textile FX v2 · LimitOrderReactor 0xa9AA...35b3
          </p>
          <p className="mt-1 text-[16px] text-[#0c0a08]">
            Convert USDt Revenue to Local Currency
          </p>
        </div>
        <span className="rounded-[6px] border border-[rgba(33,33,33,0.1)] bg-white px-2.5 py-1 font-mono text-[11px] text-[#0c0a08]">
          ERC-8021: celo_28beb86ba178
        </span>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Controls */}
        <div className="space-y-4 lg:col-span-5">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
              1. Pick Local Corridor
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {CORRIDORS.map((item) => (
                <button
                  key={item.symbol}
                  type="button"
                  onClick={() => {
                    setCorridor(item.symbol);
                    setQuoteData(null);
                    setSettleData(null);
                  }}
                  className={`rounded-[6px] border px-3 py-2 font-mono text-[12px] transition-colors ${
                    corridor === item.symbol
                      ? "border-[#1a1919] bg-[#1a1919] text-white"
                      : "border-[rgba(33,33,33,0.1)] bg-white text-[#0c0a08] hover:border-[#0c0a08]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="usdt-amount"
                className="block font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]"
              >
                2. Amount in USDt (Cap $2.00)
              </label>
              <div className="flex gap-1.5">
                {PRESET_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setUsdtAmount(preset)}
                    className={`rounded-[4px] px-1.5 py-0.5 font-mono text-[10px] ${
                      usdtAmount === preset
                        ? "bg-[#0c0a08] text-white"
                        : "bg-white text-[#6d6c6b] hover:text-[#0c0a08]"
                    }`}
                  >
                    ${preset}
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-2 flex gap-2">
              <input
                id="usdt-amount"
                type="text"
                inputMode="decimal"
                value={usdtAmount}
                onChange={(e) => setUsdtAmount(e.target.value)}
                className="h-11 flex-1 rounded-[10px] border border-[rgba(33,33,33,0.15)] bg-white px-3.5 font-mono text-[14px] tabular-nums text-[#0c0a08] outline-none focus:border-[#0c0a08]"
                placeholder="1.00"
              />
              <button
                type="button"
                disabled={quoting}
                onClick={() => fetchQuote()}
                className="inline-flex h-11 items-center gap-2 rounded-[6px] bg-[#1a1919] px-4 text-[14px] text-white transition-colors hover:bg-[#0c0a08] disabled:opacity-60"
              >
                {quoting && (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                )}
                <span>Get Live Quote</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <a
              href={selectedMeta.rampUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-[6px] border border-[rgba(33,33,33,0.15)] bg-white px-3 py-1.5 font-mono text-[11px] text-[#0c0a08] hover:border-[#0c0a08]"
            >
              <span>{selectedMeta.rampLabel}</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </a>
            <a
              href="https://celoscan.io/tx/0x182a5d939280bc9fc625d7ef5a17c1d34c718098532e42d51c40de3760402326"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-[6px] border border-[rgba(33,33,33,0.15)] bg-white px-3 py-1.5 font-mono text-[11px] text-[#0c0a08] hover:border-[#0c0a08]"
            >
              <span>Verified Swap Proof</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </a>
          </div>
        </div>

        {/* Live Quote & Settlement Readout */}
        <div
          aria-live="polite"
          className="rounded-[10px] border border-[#e5e7eb] bg-white p-5 lg:col-span-7"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
            Live Textile FX v2 Quote &amp; Mainnet Sweep
          </p>

          {quoting && (
            <div className="mt-4 grid grid-cols-3 gap-3">
              <div className="h-16 animate-pulse rounded-[8px] bg-[#f4f2f0]" />
              <div className="h-16 animate-pulse rounded-[8px] bg-[#f4f2f0]" />
              <div className="h-16 animate-pulse rounded-[8px] bg-[#f4f2f0]" />
            </div>
          )}

          {!quoteData && !quoting && (
            <div className="mt-4 space-y-2">
              <p className="text-[14px] text-[#0c0a08]">
                Click Get Live Quote to fetch real Celo Mainnet liquidity from
                Textile FX v2.
              </p>
              <p className="text-[13px] leading-[1.55] text-[#0c0a08]/60">
                Swaps sign an EIP-712 TakerControl proof, simulate with eth_call
                first, append ERC-8021 celo_28beb86ba178, and block any
                self-payout before sending local currency.
              </p>
            </div>
          )}

          {!quoting && quoteData && !quoteData.ok && (
            <div className="mt-4 rounded-[8px] border border-[#fecaca] bg-[#fef2f2] p-4 text-[13px] text-[#991b1b]">
              <p>{quoteData.error}</p>
              <button
                type="button"
                onClick={() => fetchQuote()}
                className="mt-3 rounded-[6px] border border-[#991b1b] px-3 py-1.5 font-mono text-[11px] text-[#991b1b] hover:bg-white"
              >
                Retry quote
              </button>
            </div>
          )}

          {!quoting && quoteData?.ok && quoteData.quote && (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-[8px] bg-[#f4f2f0] p-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                    Sell
                  </p>
                  <p className="mt-1 font-mono text-[14px] tabular-nums text-[#0c0a08]">
                    {quoteData.quote.sellAmountUsdt} {quoteData.quote.sellSymbol}
                  </p>
                </div>
                <div className="rounded-[8px] bg-[#f4f2f0] p-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                    Indicative Out
                  </p>
                  <p className="mt-1 font-mono text-[14px] tabular-nums text-[#0c0a08]">
                    {quoteData.quote.estimatedBuyAmount}{" "}
                    {quoteData.quote.buySymbol}
                  </p>
                </div>
                <div className="rounded-[8px] bg-[#f4f2f0] p-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-[#6d6c6b]">
                    Rate / USDt
                  </p>
                  <p className="mt-1 font-mono text-[14px] tabular-nums text-[#0c0a08]">
                    {Number(quoteData.quote.sellAmountUsdt) > 0
                      ? (
                          Number(quoteData.quote.estimatedBuyAmount) /
                          Number(quoteData.quote.sellAmountUsdt)
                        ).toFixed(4)
                      : "0.0000"}{" "}
                    {quoteData.quote.buySymbol}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e7eb] pt-4">
                <span className="font-mono text-[11px] text-[#6d6c6b]">
                  Pre-flight: eth_call + ERC-8021 celo_28beb86ba178
                </span>
                <button
                  type="button"
                  disabled={settling}
                  onClick={executeSweep}
                  className="inline-flex h-10 items-center gap-2 rounded-[6px] bg-[#e4f222] px-4 text-[14px] text-[#0c0a08] transition-colors hover:bg-[#f5ff78] disabled:opacity-60"
                >
                  {settling && (
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
                  )}
                  <span>Execute Mainnet Swap</span>
                </button>
              </div>
            </div>
          )}

          {settleData && !settleData.ok && (
            <div className="mt-4 rounded-[8px] border border-[#fde68a] bg-[#fffbeb] p-3.5 font-mono text-[12px] text-[#92400e]">
              {settleData.error}
            </div>
          )}

          {settleData?.ok && settleData.settlement && (
            <div className="mt-4 rounded-[8px] border border-[#bbf7d0] bg-[#f0fdf4] p-4 font-mono text-[12px] text-[#166534]">
              <p>
                Settled {settleData.settlement.buyAmount}{" "}
                {settleData.settlement.buySymbol} (Tag:{" "}
                {settleData.settlement.attributionTag})
              </p>
              {settleData.settlement.explorerUrl && (
                <a
                  href={settleData.settlement.explorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1 underline underline-offset-4"
                >
                  Inspect on CeloScan
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
