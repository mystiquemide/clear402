import { NextRequest, NextResponse } from "next/server";
import { signSelfAgentHeaders } from "@/lib/self-agent-id";
import { buildPaymentRequirements, signEip3009PaymentHeader } from "@/lib/x402";

export const dynamic = "force-dynamic";

type GateTestMode = "unverified_bot" | "verified_unpaid" | "verified_paid";

export async function POST(req: NextRequest) {
  const started = Date.now();
  try {
    const body = await req.json().catch(() => ({}));
    const mode: GateTestMode = body.mode || "unverified_bot";

    const origin = req.nextUrl.origin;
    const targetPath = "/api/v1/corridor-intel";
    const targetUrl = `${origin}${targetPath}`;

    const outboundHeaders: Record<string, string> = {
      Accept: "application/json",
    };

    if (mode === "verified_unpaid" || mode === "verified_paid") {
      const selfHeaders = await signSelfAgentHeaders("GET", targetPath, "");
      Object.assign(outboundHeaders, selfHeaders);
    }

    if (mode === "verified_paid") {
      const requirements = buildPaymentRequirements();
      const { headerValue } = await signEip3009PaymentHeader(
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
        sentSelfHeaders: mode !== "unverified_bot",
        sentPaymentHeader: mode === "verified_paid",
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
