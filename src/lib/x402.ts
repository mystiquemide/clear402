import crypto from "node:crypto";
import { ExactEvmScheme } from "@x402/evm/exact/client";
import { toClientEvmSigner } from "@x402/evm";
import { privateKeyToAccount } from "viem/accounts";
import type { Address, Hex } from "viem";
import {
  STABLECOINS,
  celoscanTxUrl,
  getAgentAccount,
  publicClient,
} from "./celo";
import { recordReceipt } from "./receipts";

export const X402_FACILITATOR_URL =
  process.env.X402_FACILITATOR_URL || "https://api.x402.celo.org";
export const X402_NETWORK = "eip155:42220" as const;

// Default route price: 1.00 cNGN (6 decimals = 1000000) via Celo x402 Permit2
export const X402_PRICE_CNGN_UNITS = "1000000";

export interface X402PaymentRequirements {
  scheme: "exact";
  network: `${string}:${string}`;
  amount: string;
  asset: Address;
  payTo: Address;
  maxTimeoutSeconds: number;
  extra: {
    name: string;
    version: string;
    assetTransferMethod: "eip3009" | "permit2";
  };
}

export function getPayToAddress(): Address {
  const payTo = process.env.PAYTO_ADDRESS || process.env.AGENT_ADDRESS;
  if (!payTo) {
    throw new Error("PAYTO_ADDRESS is not configured");
  }
  return payTo as Address;
}

export function getBuyerAccount() {
  const buyerPk = process.env.BUYER_PRIVATE_KEY;
  if (buyerPk) {
    const normalized = (buyerPk.startsWith("0x") ? buyerPk : `0x${buyerPk}`) as Hex;
    return privateKeyToAccount(normalized);
  }
  return getAgentAccount();
}

export function buildPaymentRequirements(
  amountUnits: string = X402_PRICE_CNGN_UNITS,
  assetSymbol: "cNGN" | "USDt" = "cNGN"
): X402PaymentRequirements {
  if (assetSymbol === "USDt") {
    return {
      scheme: "exact",
      network: X402_NETWORK,
      amount: amountUnits,
      asset: STABLECOINS.USDt.address,
      payTo: getPayToAddress(),
      maxTimeoutSeconds: 300,
      extra: {
        name: "Tether USD",
        version: "1",
        assetTransferMethod: "eip3009",
      },
    };
  }

  return {
    scheme: "exact",
    network: X402_NETWORK,
    amount: amountUnits,
    asset: STABLECOINS.cNGN.address,
    payTo: getPayToAddress(),
    maxTimeoutSeconds: 300,
    extra: {
      name: "cNGN",
      version: "1",
      assetTransferMethod: "permit2",
    },
  };
}

export function buildPaymentRequiredResponse(resourceUrl: string) {
  const requirements = buildPaymentRequirements();
  const payload = {
    x402Version: 2,
    error: "Payment Required",
    resource: {
      url: resourceUrl,
      description:
        "Clear402 Verified Celo Corridor FX & Market Intelligence API (1.00 cNGN per request)",
      mimeType: "application/json",
    },
    accepts: [requirements],
  };
  const encodedHeader = Buffer.from(JSON.stringify(payload)).toString("base64");
  return { payload, encodedHeader, requirements };
}

export async function signX402PaymentHeader(
  requirements: X402PaymentRequirements,
  resourceUrl: string
): Promise<{ headerValue: string; paymentPayload: Record<string, unknown> }> {
  const buyer = getBuyerAccount();
  const signer = toClientEvmSigner(buyer, publicClient);
  const scheme = new ExactEvmScheme(signer);
  const partial = await scheme.createPaymentPayload(2, requirements);

  const paymentPayload = {
    ...partial,
    resource: {
      url: resourceUrl,
      description:
        "Clear402 Verified Celo Corridor FX & Market Intelligence API",
      mimeType: "application/json",
    },
    accepted: requirements,
  };

  const headerValue = Buffer.from(JSON.stringify(paymentPayload)).toString(
    "base64"
  );
  return { headerValue, paymentPayload };
}

export interface X402SettlementOutcome {
  settled: boolean;
  txHash?: string;
  explorerUrl?: string;
  payer?: string;
  amount: string;
  assetSymbol: string;
  error?: string;
}

const usedPaymentHashes = new Set<string>();

export async function verifyAndSettleX402(
  paymentHeader: string,
  requirements: X402PaymentRequirements
): Promise<X402SettlementOutcome> {
  const assetSymbol =
    requirements.asset.toLowerCase() === STABLECOINS.cNGN.address.toLowerCase()
      ? "cNGN"
      : "USDt";
  const amountHuman = (Number(requirements.amount) / 1e6).toFixed(4);

  const hashKey = crypto.createHash("sha256").update(paymentHeader).digest("hex");
  if (usedPaymentHashes.has(hashKey)) {
    return {
      settled: false,
      amount: amountHuman,
      assetSymbol,
      error: "Replay detected: payment header was already settled",
    };
  }

  let paymentPayload: Record<string, unknown>;
  try {
    const decoded = Buffer.from(paymentHeader, "base64").toString("utf8");
    paymentPayload = JSON.parse(decoded);
  } catch {
    try {
      paymentPayload = JSON.parse(paymentHeader);
    } catch {
      return {
        settled: false,
        amount: amountHuman,
        assetSymbol,
        error: "Malformed PAYMENT-SIGNATURE / X-PAYMENT header",
      };
    }
  }

  const apiKey =
    process.env.X402_API_KEY || process.env.X402_FACILITATOR_API_KEY;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }

  const body = JSON.stringify({
    x402Version: 2,
    paymentPayload,
    paymentRequirements: requirements,
  });

  // 1. Verify signature & authorization with Celo facilitator
  const verifyRes = await fetch(`${X402_FACILITATOR_URL}/verify`, {
    method: "POST",
    headers,
    body,
    signal: AbortSignal.timeout(20_000),
  });
  const verifyJson = await verifyRes.json().catch(() => ({}));
  if (!verifyRes.ok || verifyJson.isValid === false) {
    return {
      settled: false,
      amount: amountHuman,
      assetSymbol,
      error:
        verifyJson.invalidReasonDetails ||
        verifyJson.invalidReason ||
        verifyJson.error ||
        `Facilitator /verify failed (${verifyRes.status})`,
    };
  }

  // 2. Settle on Celo mainnet via facilitator
  const settleRes = await fetch(`${X402_FACILITATOR_URL}/settle`, {
    method: "POST",
    headers: {
      ...headers,
      "X-Idempotency-Key": hashKey.slice(0, 32),
    },
    body,
    signal: AbortSignal.timeout(30_000),
  });
  const settleJson = await settleRes.json().catch(() => ({}));
  if (!settleRes.ok || settleJson.success === false) {
    return {
      settled: false,
      amount: amountHuman,
      assetSymbol,
      error:
        settleJson.errorReason ||
        settleJson.error ||
        `Facilitator /settle failed (${settleRes.status})`,
    };
  }

  usedPaymentHashes.add(hashKey);
  const txHash: string | undefined =
    settleJson.transaction || settleJson.txHash || undefined;
  const payer: string | undefined = settleJson.payer || undefined;

  recordReceipt({
    kind: "X402_SETTLEMENT",
    summary: `Settled ${amountHuman} ${assetSymbol} via Celo native x402 facilitator`,
    txHash,
    amountIn: `${amountHuman} ${assetSymbol}`,
    recipient: requirements.payTo,
    meta: {
      network: requirements.network,
      payer,
      asset: requirements.asset,
      method: requirements.extra.assetTransferMethod,
      facilitator: X402_FACILITATOR_URL,
    },
  });

  return {
    settled: true,
    txHash,
    explorerUrl: txHash ? celoscanTxUrl(txHash) : undefined,
    payer,
    amount: amountHuman,
    assetSymbol,
  };
}
