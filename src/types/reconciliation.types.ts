import type { NormalizedTransaction } from "./transaction.types";

export type ReconciliationCategory =
    | "MATCHED"
    | "CONFLICTING"
    | "UNMATCHED_USER_ONLY"
    | "UNMATCHED_EXCHANGE_ONLY";

export type ReconciliationConfig = {
    timestampToleranceSeconds?: number;
    quantityTolerancePct?: number;
    conflictTimestampWindowSeconds?: number;
};

export type ReconciliationResult = {
    category: ReconciliationCategory;
    reason: string;
    userTransaction?: NormalizedTransaction;
    exchangeTransaction?: NormalizedTransaction;
    timestampDiffSeconds?: number;
    quantityDiffPct?: string;
};

export type ReconciliationSummary = {
    matched: number;
    conflicting: number;
    unmatchedUserOnly: number;
    unmatchedExchangeOnly: number;
    total: number;
};
