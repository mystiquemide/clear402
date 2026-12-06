import { NextResponse } from "next/server";
import { listReceipts } from "@/lib/receipts";
import { ATTRIBUTION_TAG, CELO_CHAIN_ID } from "@/lib/celo";

export const dynamic = "force-dynamic";

export async function GET() {
  const receipts = listReceipts();
  return NextResponse.json({
    ok: true,
    chainId: CELO_CHAIN_ID,
    attributionTag: ATTRIBUTION_TAG,
    count: receipts.length,
    receipts,
  });
}
