import { randomUUID } from "crypto";
import { Router } from "express";
import { ReconciliationRunModel } from "../models/reconciliationRun.model";
import { TransactionalModel as TransactionModel } from "../models/transaction.model";
import {
  reconcileTransactions,
  summarizeReconciliation,
} from "../services/reconciliation.service";
import type { ReconciliationResult } from "../types/reconciliation.types";
import type { NormalizedTransaction } from "../types/transaction.types";

export const reconciliationRouter = Router();

function readNumber(value: unknown): number | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  const numberValue = Number(value);
  return Number.isFinite(numberValue) ? numberValue : undefined;
}

async function getLatestImportId(source: "USER" | "EXCHANGE") {
  const latestTransaction = await TransactionModel.findOne({ source })
    .sort({ createdAt: -1 })
    .lean();

  if (!latestTransaction) {
    throw new Error(`No transactions found for source ${source}`);
  }

  return latestTransaction.importId;
}

function buildInvalidRowResults(
  transactions: NormalizedTransaction[]
): ReconciliationResult[] {
  return transactions
    .filter((transaction) => transaction.status === "INVALID")
    .map((transaction) => {
      if (transaction.source === "USER") {
        return {
          category: "UNMATCHED_USER_ONLY",
          reason: `Invalid user row skipped from matching: ${transaction.issues.join(
            ", "
          )}`,
          userTransaction: transaction,
        };
      }

      return {
        category: "UNMATCHED_EXCHANGE_ONLY",
        reason: `Invalid exchange row skipped from matching: ${transaction.issues.join(
          ", "
        )}`,
        exchangeTransaction: transaction,
      };
    });
}

reconciliationRouter.post("/reconcile", async (req, res, next) => {
  try {
    const userImportId = req.body.userImportId ?? (await getLatestImportId("USER"));
    const exchangeImportId =
      req.body.exchangeImportId ?? (await getLatestImportId("EXCHANGE"));

    const userTransactions = (await TransactionModel.find({
      importId: userImportId,
      source: "USER",
    })
      .sort({ rowNumber: 1 })
      .lean()) as unknown as NormalizedTransaction[];

    const exchangeTransactions = (await TransactionModel.find({
      importId: exchangeImportId,
      source: "EXCHANGE",
    })
      .sort({ rowNumber: 1 })
      .lean()) as unknown as NormalizedTransaction[];

    if (userTransactions.length === 0) {
      res.status(404).json({ error: "No user transactions found for userImportId" });
      return;
    }

    if (exchangeTransactions.length === 0) {
      res
        .status(404)
        .json({ error: "No exchange transactions found for exchangeImportId" });
      return;
    }

    const config = {
      timestampToleranceSeconds:
        readNumber(req.body.timestampToleranceSeconds) ??
        readNumber(process.env.TIMESTAMP_TOLERANCE_SECONDS) ??
        300,
      quantityTolerancePct:
        readNumber(req.body.quantityTolerancePct) ??
        readNumber(process.env.QUANTITY_TOLERANCE_PCT) ??
        0.01,
      conflictTimestampWindowSeconds:
        readNumber(req.body.conflictTimestampWindowSeconds) ?? 900,
    };

    const matchedResults = reconcileTransactions(
      userTransactions,
      exchangeTransactions,
      config
    );

    const results = [
      ...matchedResults,
      ...buildInvalidRowResults(userTransactions),
      ...buildInvalidRowResults(exchangeTransactions),
    ];

    const summary = summarizeReconciliation(results);
    const runId = randomUUID();

    await ReconciliationRunModel.create({
      runId,
      userImportId,
      exchangeImportId,
      config,
      summary,
      results,
    });

    res.status(201).json({
      runId,
      userImportId,
      exchangeImportId,
      config,
      summary,
      reportUrl: `/report/${runId}`,
      summaryUrl: `/report/${runId}/summary`,
      unmatchedUrl: `/report/${runId}/unmatched`,
    });
  } catch (error) {
    next(error);
  }
});
