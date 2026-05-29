import fs from "fs"
import path from "path"
import { connectToDb, disconnectFromDb } from "../db/mongoose"
import { TransactionalModel as TransactionModel } from "../models/transaction.model"
import type { NormalizedTransaction } from "../types/transaction.types"
import { reconcileTransactions, summarizeReconciliation } from "../services/reconciliation.service"
import { buildReconciliationReportCsv } from "../services/reconciliationReport.service"

async function getLatestImportId(source: "USER" | "EXCHANGE") {
    const latestTransaction = await TransactionModel.findOne({ source }).sort({ createdAt: -1 }).lean()

    if (!latestTransaction) {
        throw new Error(`No transactions found for source ${source}`)
    }
    return latestTransaction.importId
}
async function main() {
    await connectToDb()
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

    const csv = buildReconciliationReportCsv(results);

    const reportsDir = path.resolve("reports");
    fs.mkdirSync(reportsDir, { recursive: true });

    const reportPath = path.join(
        reportsDir,
        `reconciliation-${Date.now()}.csv`
    );

    fs.writeFileSync(reportPath, csv, "utf-8");

    console.log("User import:", userImportId);
    console.log("Exchange import:", exchangeImportId);
    console.log("Summary:", summarizeReconciliation(results));
    console.log("Report written:", reportPath);

    await disconnectFromDb();
}

main().catch(async (error) => {
    console.error(error);
    await disconnectFromDb();
    process.exit(1);
});  