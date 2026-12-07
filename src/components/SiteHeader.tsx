"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Clear402Mark } from "./BrandMark";

export function SiteHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: "Built on Celo", href: "/#built-on-celo" },
    { label: "How it works", href: "/#how-it-works" },
    { label: "Middleware", href: "/#middleware" },
    { label: "Mainnet Log", href: "/receipts" },
  ];

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[6px] focus:bg-[#e4f222] focus:px-4 focus:py-2 focus:text-[13px] focus:text-[#0c0a08]"
      >
        Skip to main content
      </a>
      <header className="sticky top-0 z-40 border-b border-[#e5e7eb] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-[16px] tracking-[-0.02em] text-[#0c0a08]"
          >
            <Clear402Mark variant="light" size={20} />
            <span>Clear402</span>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-[6px] px-3 py-2 text-[14px] text-[#0c0a08]/65 transition-colors hover:bg-[#f4f2f0] hover:text-[#0c0a08]"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href="https://8004scan.io/agents/celo/10285"
              target="_blank"
              rel="noreferrer"
              className="hidden items-center gap-1 rounded-[6px] border border-[#0c0a08] px-3 py-2 font-mono text-[12px] text-[#0c0a08] transition-colors hover:bg-[#f4f2f0] sm:inline-flex"
            >
              <span>8004scan #10285</span>
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
            </a>
            <Link
              href="/live-gateway"
              className="inline-flex h-10 items-center justify-center rounded-[6px] bg-[#e4f222] px-4 text-[14px] text-[#0c0a08] transition-colors hover:bg-[#f5ff78]"
            >
              Try Live Gateway
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded-[6px] border border-[#e5e7eb] text-[#0c0a08] md:hidden"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <Menu className="h-4 w-4" strokeWidth={1.5} />
              )}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#e5e7eb] bg-white px-6 py-4 md:hidden">
            <div className="flex flex-col gap-2">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-[6px] px-3 py-2 text-[14px] text-[#0c0a08] hover:bg-[#f4f2f0]"
                >
                  {item.label}
                </Link>
              ))}
              <a
                href="https://8004scan.io/agents/celo/10285"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-[6px] px-3 py-2 font-mono text-[12px] text-[#0c0a08]/75 hover:bg-[#f4f2f0]"
              >
                <span>8004scan #10285</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
              </a>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
