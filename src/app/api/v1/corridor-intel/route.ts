import { NextResponse } from "next/server";
import { withClear402 } from "@/lib/clear402-middleware";
import { ATTRIBUTION_TAG, CELO_CHAIN_ID, publicClient } from "@/lib/celo";
import { getTextileCorridorLevels } from "@/lib/textile-fx";

export const dynamic = "force-dynamic";

export const GET = withClear402(async (_req, ctx) => {
  const [blockNumber, fxLevels] = await Promise.all([
    publicClient.getBlockNumber(),
    getTextileCorridorLevels(),
  ]);

  return NextResponse.json({
    ok: true,
    product: "Clear402 Celo Corridor Intelligence",
    chainId: CELO_CHAIN_ID,
    blockNumber: blockNumber.toString(),
    attributionTag: ATTRIBUTION_TAG,
    verifiedAgent: {
      address: ctx.selfVerification.agentAddress,
      selfAgentId: ctx.selfVerification.agentId,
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
    corridors: fxLevels.corridors,
    asOf: fxLevels.asOf,
  });
});
