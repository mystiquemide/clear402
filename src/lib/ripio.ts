import type { Address } from "viem";
import type { LocalCorridorSymbol } from "./textile-fx";

const RIPIO_COUNTRY_BY_TOKEN: Partial<Record<LocalCorridorSymbol, string>> = {
  wARS: "AR",
  wBRL: "BR",
  wMXN: "MX",
  wCOP: "CO",
};

/**
 * Builds an official Ripio wFIAT on/off-ramp link for Celo Mainnet (42220).
 * For cNGN (Nigeria), returns the official cngn.co rail info.
 */
export function buildLocalOfframpLink(params: {
  symbol: LocalCorridorSymbol;
  amount: string;
  recipientAddress?: Address | string;
}): { provider: string; url: string } {
  const country = RIPIO_COUNTRY_BY_TOKEN[params.symbol];
  if (country) {
    const query = new URLSearchParams({
      country,
      chain: "42220",
      token: params.symbol.toUpperCase(),
      amount: params.amount,
      ...(params.recipientAddress ? { address: params.recipientAddress } : {}),
    });
    return {
      provider: "Ripio wFIAT Ramp",
      url: `https://ramp.ripio.com/?${query.toString()}`,
    };
  }

  return {
    provider: "cNGN (Africa Stablecoin Consortium)",
    url: "https://cngn.co",
  };
}
