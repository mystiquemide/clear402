import type { SelfGateCheckResult } from "./self-agent-id";

export type AgentAccessTier =
  | "BLOCKED_BOT"
  | "UNVERIFIED_METERED"
  | "VERIFIED_STANDARD"
  | "VERIFIED_PRIORITY";

export interface AgentPolicyDecision {
  tier: AgentAccessTier;
  allowed: boolean;
  priceCngnUnits: string; // 6 decimals
  priceDisplay: string;
  discountPercent: number;
  rateLimitPerMinute: number;
  corridorDepth: "none" | "top" | "full";
  reason: string;
}

/**
 * Self Agent ID policy engine: decides which agents get served, what price
 * they pay over x402, what rate limit applies, and what data depth they unlock.
 */
export function evaluateAgentPolicy(
  selfCheck: SelfGateCheckResult,
  options?: { allowMeteredFallback?: boolean }
): AgentPolicyDecision {
  if (!selfCheck.allowed) {
    if (options?.allowMeteredFallback) {
      return {
        tier: "UNVERIFIED_METERED",
        allowed: true,
        priceCngnUnits: "3000000", // 3.00 cNGN (3x unverified surcharge)
        priceDisplay: "3.00 cNGN (3x unverified surcharge)",
        discountPercent: 0,
        rateLimitPerMinute: 5,
        corridorDepth: "top",
        reason:
          "No Self Agent ID proof provided. Admitted on metered public tier at 3x surcharge (3.00 cNGN), 5 req/min limit, and top-of-book rates only. Verify with Self Agent ID for 67% off and full depth.",
      };
    }

    return {
      tier: "BLOCKED_BOT",
      allowed: false,
      priceCngnUnits: "0",
      priceDisplay: "Blocked",
      discountPercent: 0,
      rateLimitPerMinute: 0,
      corridorDepth: "none",
      reason:
        selfCheck.error ||
        "Unverified agent blocked on strict route. Register a Self Agent ID on Celo mainnet or use ?mode=metered at 3x surcharge.",
    };
  }

  const agentCount = Number(selfCheck.agentCount ?? "1");

  // 1-human-1-agent sybil-clean agents get Priority tier (67% discount vs unverified + full depth)
  if (agentCount <= 1) {
    return {
      tier: "VERIFIED_PRIORITY",
      allowed: true,
      priceCngnUnits: "1000000", // 1.00 cNGN
      priceDisplay: "1.00 cNGN (67% verified-human discount)",
      discountPercent: 67,
      rateLimitPerMinute: 60,
      corridorDepth: "full",
      reason:
        "Unique human-backed Self Agent ID (sybil count = 1). Priority 60 req/min limit, 67% x402 discount, full Textile FX depth and Ripio off-ramps unlocked.",
    };
  }

  // Multi-agent humans (sybilCount 2-3) get Standard verified tier (33% discount vs unverified)
  return {
    tier: "VERIFIED_STANDARD",
    allowed: true,
    priceCngnUnits: "2000000", // 2.00 cNGN
    priceDisplay: "2.00 cNGN (33% verified tier)",
    discountPercent: 33,
    rateLimitPerMinute: 15,
    corridorDepth: "top",
    reason: `Verified human-backed agent with ${agentCount} sibling agents. Standard verified x402 pricing (2.00 cNGN) and 15 req/min limit applied.`,
  };
}
