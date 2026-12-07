import { NextRequest, NextResponse } from "next/server";
import { ATTRIBUTION_TAG, CELO_CHAIN_ID, STABLECOINS } from "@/lib/celo";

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

  return NextResponse.json({
    openapi: "3.1.0",
    info: {
      title: "Clear402 API",
      version: "1.0.0",
      description:
        "Self Agent ID gated + Celo native x402 monetized API with Textile FX local-currency settlement (cNGN, wBRL, wARS).",
    },
    servers: [{ url: origin }],
    "x-celo": {
      chainId: CELO_CHAIN_ID,
      attributionTag: ATTRIBUTION_TAG,
      erc8004AgentId: process.env.ERC8004_AGENT_ID || "10285",
    },
    paths: {
      "/api/v1/corridor-intel": {
        get: {
          summary: "Live Celo Textile FX Corridor Intelligence (Self Agent ID + x402 gated)",
          parameters: [
            { name: "x-self-agent-signature", in: "header", required: true, schema: { type: "string" } },
            { name: "x-self-agent-timestamp", in: "header", required: true, schema: { type: "string" } },
            { name: "PAYMENT-SIGNATURE", in: "header", required: false, schema: { type: "string" } },
          ],
          responses: {
            "200": { description: "Verified & paid corridor intelligence payload with x402 settlement receipt" },
            "402": { description: "Payment Required (x402 v2 challenge in cNGN on Celo mainnet)" },
            "403": { description: "Blocked: missing or unverified Self Agent ID" },
          },
        },
      },
      "/api/fx/quote": {
        post: {
          summary: "Preview live Textile FX v2 swap rate (USDt -> cNGN/wBRL/wARS)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    buySymbol: { type: "string", enum: ["cNGN", "wBRL", "wARS", "wMXN", "wCOP"] },
                    usdtAmount: { type: "string", example: "1.00" },
                  },
                },
              },
            },
          },
          responses: { "200": { description: "Live indicative quote from Textile FX v2" } },
        },
      },
      "/api/fx/settle": {
        post: {
          summary: "Execute tagged Textile FX swap (celo_28beb86ba178) and transfer local stablecoin to external owner wallet",
          responses: { "200": { description: "Swap + external payout transaction hashes with ERC-8021 verification" } },
        },
      },
      "/api/health": {
        get: { summary: "Live Celo mainnet balances, ERC-8004 ID, Self Agent ID status, and Textile FX corridors" },
      },
      "/api/receipts": {
        get: { summary: "Chronological ledger of verified Celo mainnet proofs" },
      },
    },
    components: {
      schemas: {
        SupportedStablecoins: {
          type: "object",
          example: STABLECOINS,
        },
      },
    },
  });
}
