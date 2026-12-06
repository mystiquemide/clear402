import {
  toDataSuffix,
  verifyTx,
  fromDataSuffix,
  type DecodedSuffix,
} from "@celo/attribution-tags";
import type { Hex } from "viem";
import { ATTRIBUTION_TAG, publicClient } from "./celo";

export function getAttributionSuffix(code: string = ATTRIBUTION_TAG): Hex {
  return toDataSuffix(code) as Hex;
}

export function appendAttributionTag(
  calldata: Hex,
  code: string = ATTRIBUTION_TAG
): Hex {
  const existing = fromDataSuffix(calldata);
  if (existing && existing.codes.includes(code)) {
    return calldata;
  }
  const suffix = toDataSuffix(code);
  const rawSuffix = suffix.startsWith("0x") ? suffix.slice(2) : suffix;
  return `${calldata}${rawSuffix}` as Hex;
}

export async function verifyTransactionAttribution(
  hash: Hex
): Promise<{
  verified: boolean;
  codes: string[];
  expectedTag: string;
  decoded: DecodedSuffix | null;
}> {
  const decoded = await verifyTx({
    client: publicClient,
    hash,
  });

  const codes = decoded?.codes ?? [];
  return {
    verified: codes.includes(ATTRIBUTION_TAG),
    codes,
    expectedTag: ATTRIBUTION_TAG,
    decoded,
  };
}
