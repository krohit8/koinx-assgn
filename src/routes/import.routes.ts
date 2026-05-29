import { Router } from "express";
import { uploadCsv } from "../middleware/upload.middleware";
import { ingestTransactions } from "../services/transactionIngestion.service";
import type { TransactionSource } from "../types/transaction.types";

export const importRouter = Router()

async function handleImport(filePath: string, source: TransactionSource) {
    const timestamp = new Date().toISOString()

    return ingestTransactions({
        filePath,
        source,
        importId: `${source.toLowerCase()}-${timestamp}`,
    })
}

importRouter.post("/imports/user", uploadCsv.single("file"), async (req, res, next) => {
    try {
        if (!req.file) {
            res.status(400).json({ error: "CSV file is required under field name 'file'" });
            return;
        }

        const summary = await handleImport(req.file.path, "USER");
        res.status(201).json(summary);
    } catch (error) {
        next(error);
    }
});

importRouter.post("/imports/exchange", uploadCsv.single("file"), async (req, res, next) => {
    try {
        if (!req.file) {
            res.status(400).json({ error: "CSV file is required under field name 'file'" });
            return;
        }

        const summary = await handleImport(req.file.path, "EXCHANGE");
        res.status(201).json(summary);
    } catch (error) {
        next(error);
    }
}); 