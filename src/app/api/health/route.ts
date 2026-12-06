import { NextResponse } from "next/server";
import type { Address } from "viem";
import {
  ATTRIBUTION_TAG,
  CELO_CHAIN_ID,
  CONTRACTS,
  getAgentAccount,
  readWalletBalances,
} from "@/lib/celo";
import { checkAgentSelfStatus } from "@/lib/self-agent-id";
import { X402_FACILITATOR_URL } from "@/lib/x402";
import { getTextileCorridorLevels } from "@/lib/textile-fx";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const account = getAgentAccount();
    const [balances, selfStatus, levels] = await Promise.all([
      readWalletBalances(account.address),
      checkAgentSelfStatus(account.address),
      getTextileCorridorLevels().catch(() => ({ asOf: "", corridors: [] })),
    ]);

    const externalRecipient = (process.env.EXTERNAL_RECIPIENT_ADDRESS ||
      "") as Address | "";

    return NextResponse.json({
      ok: true,
      service: "Clear402",
      chainId: CELO_CHAIN_ID,
      network: "celo-mainnet",
      attributionTag: ATTRIBUTION_TAG,
      erc8004AgentId: process.env.ERC8004_AGENT_ID || "10285",
      erc8004ScanUrl: `https://8004scan.io/agents/celo/${process.env.ERC8004_AGENT_ID || "10285"}`,
      contracts: CONTRACTS,
      agent: {
        address: account.address,
        payTo: process.env.PAYTO_ADDRESS || account.address,
        balances,
        selfAgentId: selfStatus,
      },
      facilitator: {
        url: X402_FACILITATOR_URL,
        apiKeyConfigured: Boolean(process.env.X402_FACILITATOR_API_KEY),
      },
      externalRecipient: {
        configured:
          Boolean(externalRecipient) &&
          externalRecipient.toLowerCase() !== account.address.toLowerCase(),
        address: externalRecipient || null,
        name: process.env.EXTERNAL_RECIPIENT_NAME || null,
        role: process.env.EXTERNAL_RECIPIENT_ROLE || null,
      },
      textileCorridors: levels.corridors,
      asOf: levels.asOf,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Health check failed",
      },
      { status: 500 }
    );
  }
}
