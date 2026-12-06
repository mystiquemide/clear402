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

/**
 * Reusable Clear402 middleware wrapper for Next.js App Router routes.
 * Enforces:
 *   1. Self Agent ID proof-of-human verification (HTTP 403 on unverified bots)
 *   2. Tiered Self Agent ID policy (dynamic x402 pricing, rate limits, data depth)
 *   3. Celo native x402 payment settlement via api.x402.celo.org (HTTP 402 -> HTTP 200)
 */
export function withClear402(handler: Clear402Handler) {
  return async function wrappedHandler(req: NextRequest): Promise<NextResponse> {
    const rawBody =
      req.method === "GET" || req.method === "HEAD" ? "" : await req.clone().text();

    // Stage 1: Self Agent ID proof-of-human gate (runs BEFORE x402)
    const selfCheck = await verifySelfAgentRequest({
      headers: req.headers,
      method: req.method,
      url: req.url,
      body: rawBody,
    });
    const policy = evaluateAgentPolicy(selfCheck);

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
            "Sign request headers (x-self-agent-signature, x-self-agent-timestamp) with an agent registered on Celo Mainnet SelfAgentRegistry.",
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
        description: `Clear402 Verified Celo Corridor Intelligence (${policy.priceDisplay})`,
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
            verified: true,
            agentAddress: selfCheck.agentAddress,
            agentId: selfCheck.agentId,
            agentCount: selfCheck.agentCount,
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
