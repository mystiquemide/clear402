import { NextRequest, NextResponse } from "next/server";
import { verifySelfAgentRequest, type SelfGateCheckResult } from "./self-agent-id";
import {
  buildPaymentRequiredResponse,
  verifyAndSettleX402,
  type X402SettlementOutcome,
} from "./x402";

export interface Clear402Context {
  selfVerification: SelfGateCheckResult;
  payment: X402SettlementOutcome;
}

export type Clear402Handler = (
  req: NextRequest,
  ctx: Clear402Context
) => Promise<NextResponse>;

/**
 * Reusable Clear402 middleware wrapper for Next.js App Router routes.
 * Enforces:
 *   1. Self Agent ID proof-of-human verification (HTTP 403 on missing/unverified bots)
 *   2. Celo native x402 payment settlement in USDt (HTTP 402 -> HTTP 200)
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

    if (!selfCheck.allowed) {
      return NextResponse.json(
        {
          ok: false,
          stage: "SELF_AGENT_ID_GATE",
          code: selfCheck.code,
          error: selfCheck.error,
          registry: selfCheck.registry,
          howToPass:
            "Sign request headers (x-self-agent-signature, x-self-agent-timestamp) with an agent registered on Celo Mainnet SelfAgentRegistry.",
        },
        {
          status: selfCheck.status,
          headers: {
            "X-Clear402-Stage": "SELF_AGENT_ID_BLOCKED",
          },
        }
      );
    }

    // Stage 2: Celo native x402 payment gate
    const paymentHeader =
      req.headers.get("payment-signature") ||
      req.headers.get("x-payment") ||
      "";
    const { payload, encodedHeader, requirements } =
      buildPaymentRequiredResponse(req.url);

    if (!paymentHeader) {
      return NextResponse.json(
        {
          ...payload,
          stage: "X402_PAYMENT_GATE",
          selfAgent: {
            verified: true,
            agentAddress: selfCheck.agentAddress,
            agentId: selfCheck.agentId,
          },
        },
        {
          status: 402,
          headers: {
            "PAYMENT-REQUIRED": encodedHeader,
            "X-Clear402-Stage": "X402_PAYMENT_REQUIRED",
          },
        }
      );
    }

    const settlement = await verifyAndSettleX402(paymentHeader, requirements);
    if (!settlement.settled) {
      return NextResponse.json(
        {
          ...payload,
          stage: "X402_PAYMENT_REJECTED",
          settlementError: settlement.error,
        },
        {
          status: 402,
          headers: {
            "PAYMENT-REQUIRED": encodedHeader,
            "X-Clear402-Stage": "X402_PAYMENT_REJECTED",
          },
        }
      );
    }

    // Stage 3: Execute protected API handler
    const response = await handler(req, {
      selfVerification: selfCheck,
      payment: settlement,
    });

    response.headers.set("X-Clear402-Stage", "VERIFIED_AND_SETTLED");
    if (settlement.txHash) {
      response.headers.set("X-Clear402-Tx", settlement.txHash);
    }
    return response;
  };
}
