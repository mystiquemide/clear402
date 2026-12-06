import {
  SelfAgent,
  SelfAgentVerifier,
  verifyAgent,
  HEADERS as SELF_HEADERS,
  NETWORKS as SELF_NETWORKS,
  type VerificationResult,
} from "@selfxyz/agent-sdk";
import { CELO_RPC_URL, getAgentAccount } from "./celo";

export { SELF_HEADERS };

export const SELF_MAINNET_REGISTRY = SELF_NETWORKS.mainnet.registryAddress;

let cachedVerifier: SelfAgentVerifier | null = null;

export function getSelfVerifier(): SelfAgentVerifier {
  if (!cachedVerifier) {
    cachedVerifier = SelfAgentVerifier.create()
      .network("mainnet")
      .rpc(CELO_RPC_URL)
      .sybilLimit(3)
      .rateLimit({ perMinute: 60 })
      .build();
  }
  return cachedVerifier;
}

export interface SelfGateCheckResult {
  allowed: boolean;
  status: number;
  code:
    | "VERIFIED_SELF_AGENT"
    | "SELF_AGENT_ID_REQUIRED"
    | "SELF_AGENT_ID_UNVERIFIED"
    | "SELF_RATE_LIMITED";
  agentAddress?: string;
  agentId?: string;
  agentCount?: string;
  error?: string;
  registry: string;
}

export async function verifySelfAgentRequest(req: {
  headers: Headers;
  method: string;
  url: string;
  body?: string;
}): Promise<SelfGateCheckResult> {
  const signature = req.headers.get(SELF_HEADERS.SIGNATURE);
  const timestamp = req.headers.get(SELF_HEADERS.TIMESTAMP);
  const keytype = req.headers.get(SELF_HEADERS.KEYTYPE) ?? undefined;
  const agentKey = req.headers.get(SELF_HEADERS.KEY) ?? undefined;

  if (!signature || !timestamp) {
    return {
      allowed: false,
      status: 403,
      code: "SELF_AGENT_ID_REQUIRED",
      error:
        "Missing Self Agent ID headers (x-self-agent-signature, x-self-agent-timestamp). Unverified bots are blocked.",
      registry: SELF_MAINNET_REGISTRY,
    };
  }

  const verifier = getSelfVerifier();
  const parsedUrl = new URL(req.url, "http://localhost");
  const pathAndQuery = `${parsedUrl.pathname}${parsedUrl.search}`;

  let result: VerificationResult;
  try {
    result = await verifier.verify({
      signature,
      timestamp,
      method: req.method,
      url: pathAndQuery,
      body: req.body ?? "",
      keytype,
      agentKey,
    });
  } catch (err) {
    return {
      allowed: false,
      status: 403,
      code: "SELF_AGENT_ID_UNVERIFIED",
      error: err instanceof Error ? err.message : "Onchain Self verification failed",
      registry: SELF_MAINNET_REGISTRY,
    };
  }

  if (!result.valid) {
    const isRateLimited = Boolean(result.retryAfterMs);
    return {
      allowed: false,
      status: isRateLimited ? 429 : 403,
      code: isRateLimited ? "SELF_RATE_LIMITED" : "SELF_AGENT_ID_UNVERIFIED",
      agentAddress: result.agentAddress || undefined,
      error: result.error || "Agent key is not verified on Celo Mainnet SelfAgentRegistry",
      registry: SELF_MAINNET_REGISTRY,
    };
  }

  return {
    allowed: true,
    status: 200,
    code: "VERIFIED_SELF_AGENT",
    agentAddress: result.agentAddress,
    agentId: result.agentId.toString(),
    agentCount: result.agentCount.toString(),
    registry: SELF_MAINNET_REGISTRY,
  };
}

export async function checkAgentSelfStatus(address: string) {
  const agentKey = `0x${address.slice(2).toLowerCase().padStart(64, "0")}`;
  try {
    const res = await verifyAgent(agentKey, {
      network: "mainnet",
      registryAddress: SELF_MAINNET_REGISTRY,
    }, CELO_RPC_URL);
    return {
      registry: SELF_MAINNET_REGISTRY,
      agentKey,
      ...res,
    };
  } catch (err) {
    return {
      registry: SELF_MAINNET_REGISTRY,
      agentKey,
      verified: false,
      reason: err instanceof Error ? err.message : "RPC_ERROR",
    };
  }
}

export async function signSelfAgentHeaders(
  method: string,
  url: string,
  body?: string
): Promise<Record<string, string>> {
  const account = getAgentAccount();
  const pk = process.env.AGENT_PRIVATE_KEY!;
  const agent = new SelfAgent({
    privateKey: pk.startsWith("0x") ? pk : `0x${pk}`,
    network: "mainnet",
    rpcUrl: CELO_RPC_URL,
  });
  const headers = await agent.signRequest(method, url, body);
  return {
    ...headers,
    [SELF_HEADERS.ADDRESS]: account.address,
  };
}
