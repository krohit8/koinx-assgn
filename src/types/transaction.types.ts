export type TransactionSource = "USER" | "EXCHANGE"

export type NormalizedTransaction = {
    source: TransactionSource;
    rowNumber: number;
    raw: Record<string, string>;

    transactionId?: string;
    timestamp?: Date;
    type?: string;
    asset?: string;
    quantity?: string;

    status: "VALID" | "INVALID";
    issues: string[];
}