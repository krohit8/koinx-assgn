import type { ParsedCsvRow } from "../types/csv.types";
import type {
  DataQualityIssue,
  NormalizedTransaction,
  TransactionSource,
} from "../types/transaction.types";

const ASSET_ALIASES: Record<string, string> = {
  BTC: "BTC",
  BITCOIN: "BTC",
  XBT: "BTC",
  ETH: "ETH",
  ETHEREUM: "ETH",
  USDT: "USDT",
  TETHER: "USDT",
  SOL: "SOL",
  SOLANA: "SOL",
  MATIC: "MATIC",
  POLYGON: "MATIC",
  LINK: "LINK",
  CHAINLINK: "LINK",
};

function cleanString(value: string | undefined): string | undefined {
  const cleaned = value?.trim();
  return cleaned ? cleaned : undefined;
}

function normalizeAsset(value: string | undefined): string | undefined {
  const cleaned = cleanString(value);
  if (!cleaned) {
    return undefined;
  }

  const key = cleaned.toUpperCase();
  return ASSET_ALIASES[key] ?? key;
}

function normalizeType(value: string | undefined): string | undefined {
  return cleanString(value)?.toUpperCase();
}

function parseTimestamp(value: string | undefined): Date | undefined {
  const cleaned = cleanString(value);
  if (!cleaned) {
    return undefined;
  }

  const date = new Date(cleaned);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function isValidPositiveQuantity(value: string | undefined): boolean {
  const cleaned = cleanString(value);
  if (!cleaned) {
    return false;
  }

  const numericValue = Number(cleaned);
  return Number.isFinite(numericValue) && numericValue > 0;
}

export function normalizeTransaction(
  row: ParsedCsvRow,
  source: TransactionSource
): NormalizedTransaction {
  const issues: DataQualityIssue[] = [];

  const transactionId = cleanString(row.raw.transaction_id);
  if (!transactionId) {
    issues.push("MISSING_TRANSACTION_ID");
  }

  const rawTimestamp = cleanString(row.raw.timestamp);
  if (!rawTimestamp) {
    issues.push("MISSING_TIMESTAMP");
  }

  const timestamp = parseTimestamp(rawTimestamp);
  if (rawTimestamp && !timestamp) {
    issues.push("INVALID_TIMESTAMP");
  }

  const type = normalizeType(row.raw.type);
  if (!type) {
    issues.push("MISSING_TYPE");
  }

  const asset = normalizeAsset(row.raw.asset);
  if (!asset) {
    issues.push("MISSING_ASSET");
  }

  const quantity = cleanString(row.raw.quantity);
  if (!quantity) {
    issues.push("MISSING_QUANTITY");
  } else if (!isValidPositiveQuantity(quantity)) {
    issues.push("INVALID_QUANTITY");
  }

  return {
    source,
    rowNumber: row.rowNumber,
    raw: row.raw,
    transactionId,
    timestamp,
    type,
    asset,
    quantity,
    status: issues.length > 0 ? "INVALID" : "VALID",
    issues,
  };
}

export function normalizeTransactions(
  rows: ParsedCsvRow[],
  source: TransactionSource
): NormalizedTransaction[] {
  const transactions = rows.map((row) => normalizeTransaction(row, source));
  const transactionIdCounts = new Map<string, number>();

  for (const transaction of transactions) {
    if (!transaction.transactionId) {
      continue;
    }

    transactionIdCounts.set(
      transaction.transactionId,
      (transactionIdCounts.get(transaction.transactionId) ?? 0) + 1
    );
  }

  for (const transaction of transactions) {
    if (
      transaction.transactionId &&
      (transactionIdCounts.get(transaction.transactionId) ?? 0) > 1
    ) {
      transaction.issues.push("DUPLICATE_TRANSACTION_ID");
      transaction.status = "INVALID";
    }
  }

  return transactions;
}
