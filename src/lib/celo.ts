import {
  createPublicClient,
  createWalletClient,
  formatUnits,
  http,
  parseAbi,
  type Address,
  type Hex,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { celo } from "viem/chains";
import { withAttribution } from "@celo/attribution-tags";

export const CELO_CHAIN_ID = 42220;
export const CELO_RPC_URL =
  process.env.CELO_RPC_URL || "https://forno.celo.org";
export const ATTRIBUTION_TAG =
  process.env.ATTRIBUTION_TAG || "celo_28beb86ba178";

export const CONTRACTS = {
  ERC8004_IDENTITY_REGISTRY:
    "0x8004A169FB4a3325136EB29fA0ceB6D2e539a432" as Address,
  SELF_AGENT_REGISTRY:
    "0xaC3DF9ABf80d0F5c020C06B04Cced27763355944" as Address,
  TEXTILE_LIMIT_ORDER_REACTOR:
    "0xa9AA0a64769cBed4d3B1Ceb4Df01CdE915C235b3" as Address,
} as const;

export interface StablecoinSpec {
  symbol: "USDt" | "cNGN" | "wBRL" | "wARS" | "wMXN" | "wCOP" | "USDC";
  name: string;
  address: Address;
  decimals: number;
  corridorLabel: string;
}

export const STABLECOINS: Record<StablecoinSpec["symbol"], StablecoinSpec> = {
  USDt: {
    symbol: "USDt",
    name: "Tether USD",
    address: "0x48065fbBE25f71C9282ddf5e1cD6D6A887483D5e",
    decimals: 6,
    corridorLabel: "US Dollar",
  },
  USDC: {
    symbol: "USDC",
    name: "USD Coin",
    address: "0xcebA9300f2b948710d2653dD7B07f33A8B32118C",
    decimals: 6,
    corridorLabel: "US Dollar",
  },
  cNGN: {
    symbol: "cNGN",
    name: "Compliant Nigerian Naira",
    address: "0xF6829D7393dAe24509eb1E52eE8e572e2E271a4f",
    decimals: 6,
    corridorLabel: "Nigeria (NGN)",
  },
  wBRL: {
    symbol: "wBRL",
    name: "Ripio Wrapped BRL",
    address: "0xD76f5Faf6888e24D9F04Bf92a0c8B921FE4390e0",
    decimals: 18,
    corridorLabel: "Brazil (BRL)",
  },
  wARS: {
    symbol: "wARS",
    name: "Ripio Wrapped ARS",
    address: "0x0DC4F92879B7670e5f4e4e6e3c801D229129D90D",
    decimals: 18,
    corridorLabel: "Argentina (ARS)",
  },
  wMXN: {
    symbol: "wMXN",
    name: "Ripio Wrapped MXN",
    address: "0x337E7456B420bD3481e7FA61fA9850343d610d34",
    decimals: 18,
    corridorLabel: "Mexico (MXN)",
  },
  wCOP: {
    symbol: "wCOP",
    name: "Ripio Wrapped COP",
    address: "0x8a1D45e102e886510e891d2Ec656a708991e2D76",
    decimals: 18,
    corridorLabel: "Colombia (COP)",
  },
};

export const ERC20_ABI = parseAbi([
  "function balanceOf(address owner) view returns (uint256)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 value) returns (bool)",
  "function transfer(address to, uint256 value) returns (bool)",
  "function decimals() view returns (uint8)",
]);

export const ERC8004_ABI = parseAbi([
  "function register(string agentURI) returns (uint256 agentId)",
  "function balanceOf(address owner) view returns (uint256)",
  "function tokenURI(uint256 tokenId) view returns (string)",
  "event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)",
]);

export const publicClient = createPublicClient({
  chain: celo,
  transport: http(CELO_RPC_URL),
});

export function getAgentAccount() {
  const pk = process.env.AGENT_PRIVATE_KEY;
  if (!pk) {
    throw new Error("AGENT_PRIVATE_KEY is not configured in environment");
  }
  const normalized = (pk.startsWith("0x") ? pk : `0x${pk}`) as Hex;
  return privateKeyToAccount(normalized);
}

export function getAttributedWalletClient() {
  const account = getAgentAccount();
  return createWalletClient({
    account,
    chain: celo,
    transport: http(CELO_RPC_URL),
  }).extend(withAttribution(ATTRIBUTION_TAG));
}

export interface WalletBalances {
  address: Address;
  celo: string;
  usdt: string;
  cngn: string;
  wbrl: string;
  wars: string;
  blockNumber: string;
}

export async function readWalletBalances(
  address: Address
): Promise<WalletBalances> {
  const [celoWei, usdtRaw, cngnRaw, wbrlRaw, warsRaw, blockNumber] =
    await Promise.all([
      publicClient.getBalance({ address }),
      publicClient.readContract({
        address: STABLECOINS.USDt.address,
        abi: ERC20_ABI,
        functionName: "balanceOf",
        args: [address],
      }),
      publicClient.readContract({
        address: STABLECOINS.cNGN.address,
        abi: ERC20_ABI,
        functionName: "balanceOf",
        args: [address],
      }),
      publicClient.readContract({
        address: STABLECOINS.wBRL.address,
        abi: ERC20_ABI,
        functionName: "balanceOf",
        args: [address],
      }),
      publicClient.readContract({
        address: STABLECOINS.wARS.address,
        abi: ERC20_ABI,
        functionName: "balanceOf",
        args: [address],
      }),
      publicClient.getBlockNumber(),
    ]);

  return {
    address,
    celo: Number(formatUnits(celoWei, 18)).toFixed(4),
    usdt: Number(formatUnits(usdtRaw, STABLECOINS.USDt.decimals)).toFixed(4),
    cngn: Number(formatUnits(cngnRaw, STABLECOINS.cNGN.decimals)).toFixed(2),
    wbrl: Number(formatUnits(wbrlRaw, STABLECOINS.wBRL.decimals)).toFixed(4),
    wars: Number(formatUnits(warsRaw, STABLECOINS.wARS.decimals)).toFixed(2),
    blockNumber: blockNumber.toString(),
  };
}

export function celoscanTxUrl(hash: string): string {
  return `https://celoscan.io/tx/${hash}`;
}

export function celoscanAddressUrl(address: string): string {
  return `https://celoscan.io/address/${address}`;
}
