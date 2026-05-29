import {
    connectToDb,
    disconnectFromDb,
} from "../db/mongoose";
import { TransactionalModel as TransactionModel } from "../models/transaction.model";
import type { NormalizedTransaction } from "../types/transaction.types";
import {
    reconcileTransactions,
    summarizeReconciliation,
} from "../services/reconciliation.service";

async function getLatestImportId(source: "USER" | "EXCHANGE") {
    const latestTransaction = await TransactionModel.findOne({ source })
        .sort({ createdAt: -1 })
        .lean();

    if (!latestTransaction) {
        throw new Error(`No transactions found for source ${source}`);
    }

    return latestTransaction.importId;
}

async function main() {
    await connectToDb();

    const userImportId = await getLatestImportId("USER");
    const exchangeImportId = await getLatestImportId("EXCHANGE");

    const userTransactions = await TransactionModel.find({
        importId: userImportId,
        source: "USER",
    })
        .sort({ rowNumber: 1 })
        .lean();

    const exchangeTransactions = await TransactionModel.find({
        importId: exchangeImportId,
        source: "EXCHANGE",
    })
        .sort({ rowNumber: 1 })
        .lean();

    const results = reconcileTransactions(
        userTransactions as unknown as NormalizedTransaction[],
        exchangeTransactions as unknown as NormalizedTransaction[]
    );

    const summary = summarizeReconciliation(results);

    console.log("User import:", userImportId);
    console.log("Exchange import:", exchangeImportId);
    console.log("Summary:", summary);

    console.log("Conflicts:");
    for (const result of results.filter((r) => r.category === "CONFLICTING")) {
        console.log({
            reason: result.reason,
            userRow: result.userTransaction?.rowNumber,
            exchangeRow: result.exchangeTransaction?.rowNumber,
            userId: result.userTransaction?.transactionId,
            exchangeId: result.exchangeTransaction?.transactionId,
        });
    }

    await disconnectFromDb();
}

main().catch(async (error) => {
    console.error(error);
    await disconnectFromDb();
    process.exit(1);
});     