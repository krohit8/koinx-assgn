export type TransactionSource = "USER" | "EXCHANGE";

export type TransactionStatus = "VALID" | "INVALID";

export type DataQualityIssue =
  | "MISSING_TRANSACTION_ID"
  | "DUPLICATE_TRANSACTION_ID"
  | "MISSING_TIMESTAMP"
  | "INVALID_TIMESTAMP"
  | "MISSING_TYPE"
  | "MISSING_ASSET"
  | "MISSING_QUANTITY"
  | "INVALID_QUANTITY";

export type NormalizedTransaction = {
  source: TransactionSource;
  rowNumber: number;
  raw: Record<string, string>;

  transactionId?: string;
  timestamp?: Date;
  type?: string;
  asset?: string;
  quantity?: string;

  status: TransactionStatus;
  issues: DataQualityIssue[];
};
