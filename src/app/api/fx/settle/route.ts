import { NextRequest, NextResponse } from "next/server";
import type { Address } from "viem";
import {
  executeTaggedFxSweepAndPayout,
  type LocalCorridorSymbol,
} from "@/lib/textile-fx";

export const dynamic = "force-dynamic";

const ALLOWED_CORRIDORS = new Set<LocalCorridorSymbol>([
  "cNGN",
  "wBRL",
  "wARS",
  "wMXN",
  "wCOP",
]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const buySymbol = (body.buySymbol || "cNGN") as LocalCorridorSymbol;
    const usdtAmount = String(body.usdtAmount || "1.00");
    const recipientAddress = body.recipientAddress
      ? (String(body.recipientAddress) as Address)
      : undefined;

    if (!ALLOWED_CORRIDORS.has(buySymbol)) {
      return NextResponse.json(
        { ok: false, error: `Unsupported corridor token: ${buySymbol}` },
        { status: 400 }
      );
    }

    const settlement = await executeTaggedFxSweepAndPayout({
      buySymbol,
      usdtAmountHuman: usdtAmount,
      recipientAddress,
    });

    return NextResponse.json({ ok: true, settlement });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error:
          err instanceof Error ? err.message : "Textile FX settlement failed",
      },
      { status: 400 }
    );
  }
}
