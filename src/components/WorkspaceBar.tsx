"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Clear402Mark } from "./BrandMark";

export function WorkspaceBar({
  activeView,
}: {
  activeView: "gateway" | "log";
}) {
  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[6px] focus:bg-[#e4f222] focus:px-4 focus:py-2 focus:text-[13px] focus:text-[#0c0a08]"
      >
        Skip to main content
      </a>
      <header className="sticky top-0 z-40 border-b border-[#e5e7eb] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-2 px-4 sm:px-6">
          {/* Left: Explicit Back button + current workspace breadcrumb */}
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] border border-[#e5e7eb] bg-[#f4f2f0] px-2.5 text-[12.5px] text-[#0c0a08] transition-colors hover:border-[#0c0a08]"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Back</span>
            </Link>

            <span className="text-[#d2cecb]" aria-hidden="true">
              /
            </span>

            <div className="inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap text-[13px] text-[#0c0a08] sm:text-[14px]">
              <Clear402Mark variant="light" size={16} />
              <span className="truncate">
                {activeView === "gateway" ? "Live Gateway" : "Mainnet Log"}
              </span>
            </div>
          </div>

          {/* Right: Single contextual switch link (never duplicates active route) + chain badge */}
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden rounded-[6px] bg-[#f4f2f0] px-2.5 py-1 font-mono text-[11px] text-[#6d6c6b] md:inline-block">
              Celo 42220 · celo_28beb86ba178
            </span>

            {activeView === "gateway" ? (
              <Link
                href="/mainnet-log"
                className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] border border-[#0c0a08] px-2.5 text-[12.5px] text-[#0c0a08] transition-colors hover:bg-[#f4f2f0]"
              >
                <span>Mainnet Log</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </Link>
            ) : (
              <Link
                href="/live-gateway"
                className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-[6px] bg-[#e4f222] px-2.5 text-[12.5px] text-[#0c0a08] transition-colors hover:bg-[#f5ff78]"
              >
                <span>Live Gateway</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </Link>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
