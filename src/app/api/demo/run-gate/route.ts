import { NextRequest, NextResponse } from "next/server";
import { buildPaymentRequirements, signX402PaymentHeader } from "@/lib/x402";

export const dynamic = "force-dynamic";

type GateTestMode = "unverified_bot" | "metered_unpaid" | "metered_paid";

export async function POST(req: NextRequest) {
  const started = Date.now();
  try {
    const body = await req.json().catch(() => ({}));
    const mode: GateTestMode = body.mode || body.scenario || "unverified_bot";

    const origin = req.nextUrl.origin;
    const targetPath =
      mode === "unverified_bot"
        ? "/api/v1/corridor-intel"
        : "/api/v1/corridor-intel?mode=metered";
    const targetUrl = `${origin}${targetPath}`;

    const outboundHeaders: Record<string, string> = {
      Accept: "application/json",
    };

    if (mode === "metered_paid") {
      // Metered unverified tier requires 3.00 cNGN (3x surcharge vs 1.00 cNGN Self-verified price)
      const requirements = buildPaymentRequirements("3000000", "cNGN");
      const { headerValue } = await signX402PaymentHeader(
        requirements,
        targetUrl
      );
      outboundHeaders["PAYMENT-SIGNATURE"] = headerValue;
    }

    const upstream = await fetch(targetUrl, {
      method: "GET",
      headers: outboundHeaders,
      cache: "no-store",
    });

    const latencyMs = Date.now() - started;
    const responseBody = await upstream.json().catch(() => ({}));

    const capturedHeaders: Record<string, string> = {};
    for (const key of [
      "x-clear402-stage",
      "x-clear402-tier",
      "x-clear402-ratelimit",
      "x-clear402-tx",
      "payment-required",
      "content-type",
    ]) {
      const v = upstream.headers.get(key);
      if (v) capturedHeaders[key] = v;
    }

    return NextResponse.json({
      ok: true,
      mode,
      request: {
        method: "GET",
        url: targetPath,
        sentSelfHeaders: false,
        sentPaymentHeader: mode === "metered_paid",
      },
      response: {
        status: upstream.status,
        latencyMs,
        headers: capturedHeaders,
        body: responseBody,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Gate runner failed",
      },
      { status: 500 }
    );
  }
}
