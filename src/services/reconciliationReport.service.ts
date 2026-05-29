import { stringify } from "csv-stringify/sync";
import type { ReconciliationResult } from "../types/reconciliation.types"


function safeJson(value: unknown): string {
    if (value === undefined || value === null) {
        return ""
    }
    return JSON.stringify(value)
}

export function buildReconciliationReportCsv(results: ReconciliationResult[]): string {
    const rows = results.map((result) => ({
        category: result.category,
        reason: result.reason,

        user_row_number: result.userTransaction?.rowNumber ?? "",
        user_transaction_id: result.userTransaction?.transactionId ?? "",
        user_timestamp: result.userTransaction?.timestamp?.toISOString() ?? "",
        user_type: result.userTransaction?.type ?? "",
        user_asset: result.userTransaction?.asset ?? "",
        user_quantity: result.userTransaction?.quantity ?? "",
        user_status: result.userTransaction?.status ?? "",
        user_issues: result.userTransaction?.issues.join("|") ?? "",
        user_raw: safeJson(result.userTransaction?.raw),

        exchange_row_number: result.exchangeTransaction?.rowNumber ?? "",
        exchange_transaction_id: result.exchangeTransaction?.transactionId ?? "",
        exchange_timestamp:result.exchangeTransaction?.timestamp?.toISOString() ?? "",
        exchange_type: result.exchangeTransaction?.type ?? "",
        exchange_asset: result.exchangeTransaction?.asset ?? "",
        exchange_quantity: result.exchangeTransaction?.quantity ?? "",
        exchange_status: result.exchangeTransaction?.status ?? "",
        exchange_issues: result.exchangeTransaction?.issues.join("|") ?? "",
        exchange_raw: safeJson(result.exchangeTransaction?.raw),

        timestamp_diff_seconds: result.timestampDiffSeconds ?? "",
        quantity_diff_pct: result.quantityDiffPct ?? "",
    }));
    return stringify(rows, {
        header:true
    })
}