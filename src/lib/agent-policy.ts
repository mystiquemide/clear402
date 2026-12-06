import type { SelfGateCheckResult } from "./self-agent-id";

export type AgentAccessTier =
  | "BLOCKED_BOT"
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
  selfCheck: SelfGateCheckResult
): AgentPolicyDecision {
  if (!selfCheck.allowed) {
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
        "Unverified agent blocked. Register a Self Agent ID on Celo mainnet to access Clear402.",
    };
  }

  const agentCount = Number(selfCheck.agentCount ?? "1");

  // 1-human-1-agent sybil-clean agents get Priority tier (50% x402 discount + full orderbook depth)
  if (agentCount <= 1) {
    return {
      tier: "VERIFIED_PRIORITY",
      allowed: true,
      priceCngnUnits: "1000000", // 1.00 cNGN
      priceDisplay: "1.00 cNGN (50% verified-human discount)",
      discountPercent: 50,
      rateLimitPerMinute: 60,
      corridorDepth: "full",
      reason:
        "Unique human-backed Self Agent ID (sybil count = 1). Priority rate limit, 50% x402 discount, full Textile FX depth unlocked.",
    };
  }

  // Multi-agent humans (sybilCount 2-3) get Standard tier
  return {
    tier: "VERIFIED_STANDARD",
    allowed: true,
    priceCngnUnits: "2000000", // 2.00 cNGN
    priceDisplay: "2.00 cNGN (standard verified tier)",
    discountPercent: 0,
    rateLimitPerMinute: 15,
    corridorDepth: "top",
    reason: `Verified human-backed agent with ${agentCount} sibling agents. Standard x402 pricing and 15 req/min limit applied.`,
  };
}
