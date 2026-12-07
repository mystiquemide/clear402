import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Clear402Mark } from "./BrandMark";

export function SiteFooter() {
  return (
    <footer className="bg-[#1a1919] text-white">
      <div className="mx-auto max-w-[1200px] px-6 py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 text-[16px] tracking-[-0.02em] text-white"
            >
              <Clear402Mark variant="dark" size={20} />
              <span>Clear402</span>
            </Link>
            <p className="mt-4 text-[13px] leading-[1.55] text-white/60">
              Verified x402 API gateway and local-currency FX settlement rail on
              Celo Mainnet (Chain ID 42220).
            </p>
            <p className="mt-4 font-mono text-[11px] uppercase tracking-[0.06em] text-white/50">
              ERC-8021: celo_28beb86ba178
            </p>
          </div>

          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-white/50">
              Product
            </p>
            <ul className="mt-4 space-y-2.5 text-[14px] text-white/80">
              <li>
                <Link href="/" className="hover:text-white">
                  Overview
                </Link>
              </li>
              <li>
                <Link href="/live-gateway" className="hover:text-white">
                  Live Gateway
                </Link>
              </li>
              <li>
                <Link href="/mainnet-log" className="hover:text-white">
                  Mainnet Log
                </Link>
              </li>
              <li>
                <Link href="/#middleware" className="hover:text-white">
                  withClear402 Middleware
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-white/50">
              API &amp; Agent Discovery
            </p>
            <ul className="mt-4 space-y-2.5 font-mono text-[12px] text-white/75">
              <li>
                <a
                  href="/api/v1/corridor-intel"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  /api/v1/corridor-intel
                  <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                </a>
              </li>
              <li>
                <a
                  href="/api/receipts"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  /api/receipts
                  <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                </a>
              </li>
              <li>
                <a
                  href="/.well-known/agent-card.json"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  /.well-known/agent-card.json
                  <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                </a>
              </li>
              <li>
                <a
                  href="/api/openapi.json"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  /api/openapi.json
                  <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                </a>
              </li>
            </ul>
          </div>

          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-white/50">
              Celo Mainnet Contracts
            </p>
            <ul className="mt-4 space-y-2.5 font-mono text-[12px] text-white/75">
              <li>
                <a
                  href="https://8004scan.io/agents/celo/10285"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  ERC-8004 Agent #10285
                  <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                </a>
              </li>
              <li>
                <a
                  href="https://celoscan.io/address/0xaC3DF9ABf80d0F5c020C06B04Cced27763355944"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  SelfAgentRegistry
                  <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                </a>
              </li>
              <li>
                <a
                  href="https://celoscan.io/address/0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  Textile LimitOrderReactor
                  <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                </a>
              </li>
              <li>
                <a
                  href="https://github.com/mystiquemide/clear402"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 hover:text-white"
                >
                  GitHub: mystiquemide/clear402
                  <ArrowUpRight className="h-3 w-3" strokeWidth={1.5} />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/15 pt-8 text-[12px] text-white/50 sm:flex-row sm:items-center">
          <p>Clear402 · Built on Celo Mainnet (eip155:42220) · MIT License</p>
          <p className="font-mono">
            Receiving wallet: 0xE04De30EBb6fb4C6Dc22F6EF58Ee0e8Dd14EFa98
          </p>
        </div>
      </div>
    </footer>
  );
}
