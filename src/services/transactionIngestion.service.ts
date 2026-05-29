import { TransactionalModel } from "../models/transaction.model";
import { TransactionSource } from "../types/transaction.types";
import { parseCsvFile } from "./csvParser.service";
import { normalizeTransactions } from "./transactionNormalizer.service";

type IngestTransactionsInput = {
    filePath: string;
    source: TransactionSource;
    importId: string;
}

export async function ingestTransactions(input: IngestTransactionsInput) {
    const parsedRows = parseCsvFile(input.filePath)
    const transactions = normalizeTransactions(parsedRows, input.source)

    const docs = transactions.map((transaction) => ({
        importId: input.importId,
        source: input.source,
        rowNumber: transaction.rowNumber,
        raw: transaction.raw,
        transactionId: transaction.transactionId,
        timestamp: transaction.timestamp,
        type: transaction.type,
        asset: transaction.asset,
        quantity: transaction.quantity,
        status: transaction.status,
        issues: transaction.issues
    }))
    await TransactionalModel.insertMany(docs)

    const validRows = transactions.filter((tx) => tx.status ==="VALID").length;
    const invalidRows = transactions.filter((tx) => tx.status ==="INVALID").length;

    return {
        importId:input.importId,
        source:input.source,
        totalRows:transactions.length,
        validRows,
        invalidRows
    }
}