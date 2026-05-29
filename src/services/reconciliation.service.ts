import Decimal from "decimal.js";
import type { NormalizedTransaction } from "../types/transaction.types";
import type {
    ReconciliationConfig,
    ReconciliationResult,
    ReconciliationSummary,
} from "../types/reconciliation.types";

const DEFAULT_CONFIG = {
    timestampToleranceSeconds: 300,
    quantityTolerancePct: 0.01,
    conflictTimestampWindowSeconds: 900,
};

function isUsable(tx: NormalizedTransaction): boolean {
    return (
        tx.status === "VALID" &&
        Boolean(tx.timestamp) &&
        Boolean(tx.asset) &&
        Boolean(tx.type) &&
        Boolean(tx.quantity)
    )
}

function areTypesCompatible(userType: string, exchangeType: string): boolean {
    if (userType === exchangeType) return true;
    if (userType === "TRANSFER_OUT" && exchangeType === "TRANSFER_IN") {
        return true;
    }
    if (userType === "TRANSFER_IN" && exchangeType === "TRANSFER_OUT") {
        return true;
    }
    return false
}

function getTimestampDiffSeconds(userTx: NormalizedTransaction, exchangeTx: NormalizedTransaction): number {
    const userTime = userTx.timestamp!.getTime()
    const exchangeTime = exchangeTx.timestamp!.getTime()
    return Math.abs(userTime - exchangeTime) / 1000
}

function getQuantityDiffPct(userTx: NormalizedTransaction, exchangeTx: NormalizedTransaction): Decimal {
    const userQty = new Decimal(userTx.quantity!);
    const exchangeQty = new Decimal(exchangeTx.quantity!);

    return userQty.minus(exchangeQty).abs().div(exchangeQty.abs()).mul(100)
}

function buildConflictReason(timestampOk: boolean, quantityOk: boolean, timestampDiffSeconds: number, quantityDiffPct: Decimal, config: Required<ReconciliationConfig>): string {
    const reasons: string[] = []
    if (!timestampOk) {
        reasons.push(`timestamp diff ${timestampDiffSeconds}s exceeds tolerance ${config.timestampToleranceSeconds}s`)
    }
    if (!quantityOk) {
        reasons.push(`quantity diff ${quantityDiffPct.toFixed(6)}% exceeds tolerance ${config.quantityTolerancePct}%`);
    }
    return reasons.join("; ");
}

export function reconcileTransactions(userTransactions: NormalizedTransaction[], exchangeTransactions: NormalizedTransaction[], configInput: ReconciliationConfig = {}): ReconciliationResult[] {
    const config = {
        ...DEFAULT_CONFIG,
        ...configInput,
    }
    const validUserTransactions = userTransactions.filter(isUsable).sort((a, b) => a.timestamp!.getTime() - b.timestamp!.getTime());

    const validExchangeTransactions = exchangeTransactions.filter(isUsable).sort((a, b) => a.timestamp!.getTime() - b.timestamp!.getTime())

    const usedExchangeIndexes = new Set<number>()
    const results: ReconciliationResult[] = []

    for (const userTx of validUserTransactions) {
        const candidates = validExchangeTransactions.map((exchangeTx, index) => ({ exchangeTx, index }))
            .filter(({ exchangeTx, index }) => {
                return (
                    !usedExchangeIndexes.has(index) && userTx.asset === exchangeTx.asset && areTypesCompatible(userTx.type!, exchangeTx.type!)
                )
            })
            .map(({ exchangeTx, index }) => ({
                exchangeTx,
                index,
                timestampDiffSeconds: getTimestampDiffSeconds(userTx, exchangeTx),
                quantityDiffPct: getQuantityDiffPct(userTx, exchangeTx)
            }))
            .sort((a, b) => {
                if (a.timestampDiffSeconds !== b.timestampDiffSeconds) {
                    return a.timestampDiffSeconds - b.timestampDiffSeconds
                }
                return a.quantityDiffPct.comparedTo(b.quantityDiffPct)
            })
        const bestCandidate = candidates[0]
        if (!bestCandidate) {
            results.push({
                category: "UNMATCHED_USER_ONLY",
                reason: "No exchange transaction found with compatible asset and type",
                userTransaction: userTx,
            });
            continue;
        }
        const timestampOk = bestCandidate.timestampDiffSeconds <= config.timestampToleranceSeconds;
        const quantityOk = bestCandidate.quantityDiffPct.lte(config.quantityTolerancePct)
        const closeEnoughToInvestigate = bestCandidate.timestampDiffSeconds <= config.conflictTimestampWindowSeconds;

        if (timestampOk && quantityOk) {
            usedExchangeIndexes.add(bestCandidate.index);
            results.push({
                category: "MATCHED",
                reason: "Matched within timestamp and quantity tolerance",
                userTransaction: userTx,
                exchangeTransaction: bestCandidate.exchangeTx,
                timestampDiffSeconds: bestCandidate.timestampDiffSeconds,
                quantityDiffPct: bestCandidate.quantityDiffPct.toFixed(6)
            })
            continue;
        }
        if (closeEnoughToInvestigate) {
            usedExchangeIndexes.add(bestCandidate.index);
            results.push({
                category: "CONFLICTING",
                reason: buildConflictReason(
                    timestampOk,
                    quantityOk,
                    bestCandidate.timestampDiffSeconds,
                    bestCandidate.quantityDiffPct,
                    config
                ),
                userTransaction: userTx,
                exchangeTransaction: bestCandidate.exchangeTx,
                timestampDiffSeconds: bestCandidate.timestampDiffSeconds,
                quantityDiffPct: bestCandidate.quantityDiffPct.toFixed(6)
            });
            continue;
        }
        results.push({
            category: "UNMATCHED_USER_ONLY",
            reason: "Closest comatible exchange transaction is outside conflict window",
            userTransaction: userTx,
        })
    }
    validExchangeTransactions.forEach((exchangeTx, index) => {
        if (!usedExchangeIndexes.has(index)) {
            results.push({
                category: "UNMATCHED_EXCHANGE_ONLY",
                reason: "Exchange transaction was not matched to any user transaction",
                exchangeTransaction: exchangeTx,
            });
        }
    });

    return results;
};

export function summarizeReconciliation(results:ReconciliationResult[]):ReconciliationSummary{
    return {
        matched: results.filter((r) => r.category === "MATCHED").length,
        conflicting:results.filter((r) => r.category === "CONFLICTING").length,
        unmatchedUserOnly:results.filter((r) => r.category === "UNMATCHED_USER_ONLY").length,
        unmatchedExchangeOnly:results.filter((r) => r.category === "UNMATCHED_EXCHANGE_ONLY").length,
        total:results.length,
    }
}