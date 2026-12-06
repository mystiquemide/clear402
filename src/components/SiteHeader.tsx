"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { Clear402Mark } from "./BrandMark";

export function SiteHeader() {
  const pathname = usePathname();

  const navItems = [
    { label: "Overview", href: "/" },
    { label: "Built on Celo", href: "/#built-on-celo" },
    { label: "Middleware", href: "/#middleware" },
    { label: "Console", href: "/console" },
    { label: "Receipts", href: "/receipts" },
  ];

  return (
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
          aria-label="Main navigation"
          className="hidden items-center gap-1 md:flex"
        >
          {navItems.map((item) => {
            const active =
              item.href === pathname ||
              (item.href === "/" && pathname === "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-[6px] px-3 py-2 text-[14px] transition-colors ${
                  active && !item.href.includes("#")
                    ? "bg-[#f4f2f0] text-[#0c0a08]"
                    : "text-[#0c0a08]/60 hover:bg-[#f4f2f0] hover:text-[#0c0a08]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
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
            href="/console"
            className="inline-flex h-10 items-center justify-center rounded-[6px] bg-[#e4f222] px-4 text-[14px] text-[#0c0a08] transition-colors hover:bg-[#f5ff78]"
          >
            Launch Console
          </Link>
        </div>
      </div>
    </header>
  );
}
