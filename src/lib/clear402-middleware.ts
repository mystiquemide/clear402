import { NextRequest, NextResponse } from "next/server";
import { verifySelfAgentRequest, type SelfGateCheckResult } from "./self-agent-id";
import { evaluateAgentPolicy, type AgentPolicyDecision } from "./agent-policy";
import {
  buildPaymentRequirements,
  verifyAndSettleX402,
  type X402SettlementOutcome,
} from "./x402";

export interface Clear402Context {
  selfVerification: SelfGateCheckResult;
  policy: AgentPolicyDecision;
  payment: X402SettlementOutcome;
}

export type Clear402Handler = (
  req: NextRequest,
  ctx: Clear402Context
) => Promise<NextResponse>;

// Lightweight sliding-window rate limiter for unverified metered callers
const meteredRateBuckets = new Map<string, number[]>();

function checkMeteredRateLimit(key: string, limitPerMinute: number): boolean {
  const now = Date.now();
  const windowStart = now - 60_000;
  const recent = (meteredRateBuckets.get(key) ?? []).filter((t) => t > windowStart);
  if (recent.length >= limitPerMinute) {
    meteredRateBuckets.set(key, recent);
    return false;
  }
  recent.push(now);
  meteredRateBuckets.set(key, recent);
  return true;
}

/**
 * Reusable Clear402 middleware wrapper for Next.js App Router routes.
 * Enforces:
 *   1. Self Agent ID proof-of-human verification (HTTP 403 on strict route; 3x surcharge on ?mode=metered)
 *   2. Tiered Self Agent ID policy (dynamic x402 pricing, rate limits, data depth)
 *   3. Celo native x402 payment settlement via api.x402.celo.org (HTTP 402 -> HTTP 200)
 */
export function withClear402(handler: Clear402Handler) {
  return async function wrappedHandler(req: NextRequest): Promise<NextResponse> {
    const rawBody =
      req.method === "GET" || req.method === "HEAD" ? "" : await req.clone().text();
    const allowMeteredFallback = req.nextUrl.searchParams.get("mode") === "metered";

    // Stage 1: Self Agent ID proof-of-human gate (runs BEFORE x402)
    const selfCheck = await verifySelfAgentRequest({
      headers: req.headers,
      method: req.method,
      url: req.url,
      body: rawBody,
    });
    const policy = evaluateAgentPolicy(selfCheck, { allowMeteredFallback });

    if (!policy.allowed) {
      return NextResponse.json(
        {
          ok: false,
          stage: "SELF_AGENT_ID_GATE",
          tier: policy.tier,
          code: selfCheck.code,
          error: selfCheck.error,
          registry: selfCheck.registry,
          policy,
          howToPass:
            "Sign request headers (x-self-agent-signature, x-self-agent-timestamp) with an agent registered on Celo Mainnet SelfAgentRegistry, or pass ?mode=metered for 3x surcharge access.",
        },
        {
          status: selfCheck.status,
          headers: {
            "X-Clear402-Stage": "SELF_AGENT_ID_BLOCKED",
            "X-Clear402-Tier": policy.tier,
          },
        }
      );
    }

    if (policy.tier === "UNVERIFIED_METERED") {
      const clientIp =
        req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
      if (!checkMeteredRateLimit(clientIp, policy.rateLimitPerMinute)) {
        return NextResponse.json(
          {
            ok: false,
            stage: "RATE_LIMIT_EXCEEDED",
            tier: policy.tier,
            error: `Unverified metered tier is capped at ${policy.rateLimitPerMinute} req/min. Register a Self Agent ID for 60 req/min.`,
          },
          { status: 429, headers: { "X-Clear402-Tier": policy.tier } }
        );
      }
    }

    // Stage 2: Tiered Celo native x402 payment gate
    const paymentHeader =
      req.headers.get("payment-signature") ||
      req.headers.get("x-payment") ||
      "";
    const requirements = buildPaymentRequirements(policy.priceCngnUnits, "cNGN");
    const challengePayload = {
      x402Version: 2,
      error: "Payment Required",
      resource: {
        url: req.url,
        description: `Clear402 Celo Corridor Intelligence (${policy.priceDisplay})`,
        mimeType: "application/json",
      },
      accepts: [requirements],
    };
    const encodedHeader = Buffer.from(JSON.stringify(challengePayload)).toString(
      "base64"
    );

    if (!paymentHeader) {
      return NextResponse.json(
        {
          ...challengePayload,
          stage: "X402_PAYMENT_GATE",
          tier: policy.tier,
          policy,
          selfAgent: {
            verified: selfCheck.allowed,
            agentAddress: selfCheck.agentAddress ?? null,
            agentId: selfCheck.agentId ?? null,
            agentCount: selfCheck.agentCount ?? null,
          },
        },
        {
          status: 402,
          headers: {
            "PAYMENT-REQUIRED": encodedHeader,
            "X-Clear402-Stage": "X402_PAYMENT_REQUIRED",
            "X-Clear402-Tier": policy.tier,
          },
        }
      );
    }

    const settlement = await verifyAndSettleX402(paymentHeader, requirements);
    if (!settlement.settled) {
      return NextResponse.json(
        {
          ...challengePayload,
          stage: "X402_PAYMENT_REJECTED",
          tier: policy.tier,
          settlementError: settlement.error,
        },
        {
          status: 402,
          headers: {
            "PAYMENT-REQUIRED": encodedHeader,
            "X-Clear402-Stage": "X402_PAYMENT_REJECTED",
            "X-Clear402-Tier": policy.tier,
          },
        }
      );
    }

    // Stage 3: Execute protected API handler with verified identity, policy, and payment proof
    const response = await handler(req, {
      selfVerification: selfCheck,
      policy,
      payment: settlement,
    });

    response.headers.set("X-Clear402-Stage", "VERIFIED_AND_SETTLED");
    response.headers.set("X-Clear402-Tier", policy.tier);
    response.headers.set(
      "X-Clear402-RateLimit",
      `${policy.rateLimitPerMinute}/min`
    );
    if (settlement.txHash) {
      response.headers.set("X-Clear402-Tx", settlement.txHash);
    }
    return response;
  };
}
