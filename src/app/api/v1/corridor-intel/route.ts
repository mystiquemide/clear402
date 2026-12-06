import { NextResponse } from "next/server";
import { withClear402 } from "@/lib/clear402-middleware";
import { ATTRIBUTION_TAG, CELO_CHAIN_ID, publicClient } from "@/lib/celo";
import { getTextileCorridorLevels, type LocalCorridorSymbol } from "@/lib/textile-fx";
import { buildLocalOfframpLink } from "@/lib/ripio";

export const dynamic = "force-dynamic";

export const GET = withClear402(async (_req, ctx) => {
  const [blockNumber, fxLevels] = await Promise.all([
    publicClient.getBlockNumber(),
    getTextileCorridorLevels(),
  ]);

  const enrichedCorridors = fxLevels.corridors.map((c) => ({
    ...c,
    offramp: buildLocalOfframpLink({
      symbol: c.buySymbol as LocalCorridorSymbol,
      amount: c.ratePerUsdt,
      recipientAddress: process.env.EXTERNAL_RECIPIENT_ADDRESS || undefined,
    }),
  }));

  const corridors =
    ctx.policy.corridorDepth === "full"
      ? enrichedCorridors
      : enrichedCorridors.slice(0, 2);

  return NextResponse.json({
    ok: true,
    product: "Clear402 Celo Corridor Intelligence",
    chainId: CELO_CHAIN_ID,
    blockNumber: blockNumber.toString(),
    attributionTag: ATTRIBUTION_TAG,
    accessTier: ctx.policy.tier,
    policy: ctx.policy,
    verifiedAgent: {
      address: ctx.selfVerification.agentAddress,
      selfAgentId: ctx.selfVerification.agentId,
      agentCount: ctx.selfVerification.agentCount,
      registry: ctx.selfVerification.registry,
    },
    x402Receipt: {
      settled: ctx.payment.settled,
      amount: ctx.payment.amount,
      assetSymbol: ctx.payment.assetSymbol,
      txHash: ctx.payment.txHash,
      explorerUrl: ctx.payment.explorerUrl,
      payer: ctx.payment.payer,
    },
    corridors,
    asOf: fxLevels.asOf,
  });
});
