import fs from "fs";
import path from "path";
import { celoscanTxUrl } from "./celo";

export type ReceiptKind =
  | "ERC8004_REGISTER"
  | "X402_SETTLEMENT"
  | "TEXTILE_FX_SWAP"
  | "LOCAL_PAYOUT"
  | "BUY_SERVICE_CALL";

export interface ProofReceipt {
  id: string;
  timestamp: string;
  kind: ReceiptKind;
  summary: string;
  txHash?: string;
  explorerUrl?: string;
  attributionTag?: string;
  attributionVerified?: boolean;
  corridor?: string;
  amountIn?: string;
  amountOut?: string;
  recipient?: string;
  agentId?: string;
  meta?: Record<string, unknown>;
}

const DATA_DIR = path.join(process.cwd(), "data");
const RECEIPTS_FILE = path.join(DATA_DIR, "receipts.json");

function readDiskReceipts(): ProofReceipt[] {
  try {
    if (!fs.existsSync(RECEIPTS_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(RECEIPTS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeDiskReceipts(receipts: ProofReceipt[]): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(RECEIPTS_FILE, JSON.stringify(receipts, null, 2), "utf8");
  } catch {
    // Serverless read-only filesystems (e.g. Vercel runtime) fall back to in-memory cache
  }
}

let memoryCache: ProofReceipt[] | null = null;

function ensureLoaded(): ProofReceipt[] {
  if (memoryCache === null) {
    memoryCache = readDiskReceipts();
  }
  return memoryCache;
}

export function listReceipts(): ProofReceipt[] {
  const items = ensureLoaded();
  return [...items].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

export function recordReceipt(
  input: Omit<ProofReceipt, "id" | "timestamp" | "explorerUrl"> & {
    explorerUrl?: string;
  }
): ProofReceipt {
  const items = ensureLoaded();
  const receipt: ProofReceipt = {
    ...input,
    id: `${input.kind.toLowerCase()}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    explorerUrl:
      input.explorerUrl ?? (input.txHash ? celoscanTxUrl(input.txHash) : undefined),
  };
  items.unshift(receipt);
  writeDiskReceipts(items);
  return receipt;
}
