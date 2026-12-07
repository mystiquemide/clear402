import { NextRequest, NextResponse } from "next/server";
import { ATTRIBUTION_TAG, CELO_CHAIN_ID, CONTRACTS, STABLECOINS } from "@/lib/celo";
import { X402_FACILITATOR_URL } from "@/lib/x402";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const forwardedHost =
    req.headers.get("x-forwarded-host") || req.headers.get("host");
  const forwardedProto = req.headers.get("x-forwarded-proto") || "https";
  const origin =
    forwardedHost &&
    !forwardedHost.startsWith("localhost") &&
    !forwardedHost.startsWith("127.0.0.1")
      ? `${forwardedProto}://${forwardedHost}`
      : req.nextUrl.origin;
  const erc8004Id = process.env.ERC8004_AGENT_ID || "10285";

  return NextResponse.json({
    name: "Clear402 Gateway Agent",
    description:
      "Verified x402 API gateway and Textile FX local-currency settlement rail on Celo mainnet. Blocks unverified bots with Self Agent ID (HTTP 403), applies sybil-aware tiered x402 pricing (1.00 cNGN priority / 2.00 cNGN standard), and settles revenue to local stablecoins via Textile FX with ERC-8021 attribution.",
    version: "1.0.0",
    url: origin,
    chainId: CELO_CHAIN_ID,
    attributionTag: ATTRIBUTION_TAG,
    identity: {
      erc8004Registry: CONTRACTS.ERC8004_IDENTITY_REGISTRY,
      erc8004AgentId: erc8004Id,
      scan8004: `https://8004scan.io/agents/celo/${erc8004Id}`,
      selfAgentRegistry: CONTRACTS.SELF_AGENT_REGISTRY,
    },
    payments: {
      protocol: "x402",
      version: 2,
      network: `eip155:${CELO_CHAIN_ID}`,
      facilitator: X402_FACILITATOR_URL,
      payTo: process.env.PAYTO_ADDRESS || process.env.AGENT_ADDRESS,
      tiers: [
        {
          tier: "BLOCKED_BOT",
          requirement: "No Self Agent ID",
          httpStatus: 403,
        },
        {
          tier: "VERIFIED_PRIORITY",
          requirement: "Self Agent ID (sybilCount <= 1)",
          price: "1.00 cNGN",
          asset: STABLECOINS.cNGN.address,
          discountPercent: 50,
          rateLimitPerMinute: 60,
        },
        {
          tier: "VERIFIED_STANDARD",
          requirement: "Self Agent ID (sybilCount 2-3)",
          price: "2.00 cNGN",
          asset: STABLECOINS.cNGN.address,
          discountPercent: 0,
          rateLimitPerMinute: 15,
        },
      ],
    },
    skills: [
      {
        id: "corridor-intel",
        name: "Celo Corridor FX Intelligence",
        endpoint: `${origin}/api/v1/corridor-intel`,
        method: "GET",
        auth: ["self-agent-id", "x402"],
      },
      {
        id: "textile-fx-quote",
        name: "Textile FX v2 Live Quote",
        endpoint: `${origin}/api/fx/quote`,
        method: "POST",
      },
      {
        id: "textile-fx-settle",
        name: "Textile FX Tagged Swap & Local Payout",
        endpoint: `${origin}/api/fx/settle`,
        method: "POST",
      },
      {
        id: "onchain-receipts",
        name: "Onchain Proof Ledger",
        endpoint: `${origin}/api/receipts`,
        method: "GET",
      },
    ],
  });
}
