import { WorkspaceBar } from "@/components/WorkspaceBar";
import { GatewayLadder } from "@/components/GatewayLadder";
import { ATTRIBUTION_TAG, CELO_CHAIN_ID } from "@/lib/celo";

export const dynamic = "force-dynamic";

export default function LiveGatewayPage() {
  const receivingWallet =
    process.env.PAYTO_ADDRESS || "0xE04De30EBb6fb4C6Dc22F6EF58Ee0e8Dd14EFa98";

  return (
    <div className="min-h-screen bg-white">
      <WorkspaceBar activeView="gateway" />

      <main
        id="main-content"
        className="mx-auto max-w-[1200px] px-4 pb-12 pt-6 sm:px-6 sm:pt-8"
      >
        <div className="flex flex-wrap items-end justify-between gap-2 pb-4">
          <div>
            <p className="font-mono text-[11px] text-[#6d6c6b]">
              Celo Mainnet ({CELO_CHAIN_ID}) · Attribution {ATTRIBUTION_TAG}
            </p>
            <h1 className="mt-1 text-[24px] leading-[1.1] tracking-[-0.015em] text-[#0c0a08] sm:text-[32px]">
              Live Gateway{" "}
              <span className="text-[#0c0a08]/55">
                test bot blocking, x402 payment, and FX
              </span>
            </h1>
          </div>

          <div
            title="Wallet address that receives x402 API payments on Celo Mainnet"
            className="font-mono text-[11px] tabular-nums text-[#6d6c6b]"
          >
            Receiving wallet: {receivingWallet.slice(0, 8)}...
            {receivingWallet.slice(-4)}
          </div>
        </div>

        {/* Plain-English newbie guide: zero wallet or signup required */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border border-[#e5e7eb] bg-[#f4f2f0]/60 px-3.5 py-2.5 text-[12.5px] text-[#0c0a08]">
          <span>
            No wallet or signup needed. Click steps 01 through 04 to test a real
            Celo Mainnet API call from bot block to local currency quote.
          </span>
          <span className="font-mono text-[11px] text-[#6d6c6b]">
            Uses live test buyer wallet
          </span>
        </div>

        <GatewayLadder />
      </main>
    </div>
  );
}
