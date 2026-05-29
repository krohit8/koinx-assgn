import { Router } from "express";
import { ReconciliationRunModel } from "../models/reconciliationRun.model";
import { buildReconciliationReportCsv } from "../services/reconciliationReport.service";
import type { ReconciliationResult } from "../types/reconciliation.types";

export const reportRouter = Router();

async function findRun(runId: string) {
  return ReconciliationRunModel.findOne({ runId }).lean();
}

reportRouter.get("/report/:runId/summary", async (req, res, next) => {
  try {
    const run = await findRun(req.params.runId);

    if (!run) {
      res.status(404).json({ error: "Reconciliation run not found" });
      return;
    }

    res.json({
      runId: run.runId,
      userImportId: run.userImportId,
      exchangeImportId: run.exchangeImportId,
      config: run.config,
      summary: run.summary,
      createdAt: run.createdAt,
    });
  } catch (error) {
    next(error);
  }
});

reportRouter.get("/report/:runId/unmatched", async (req, res, next) => {
  try {
    const run = await findRun(req.params.runId);

    if (!run) {
      res.status(404).json({ error: "Reconciliation run not found" });
      return;
    }

    const results = run.results as ReconciliationResult[];
    const unmatched = results.filter(
      (result) =>
        result.category === "UNMATCHED_USER_ONLY" ||
        result.category === "UNMATCHED_EXCHANGE_ONLY"
    );

    res.json({
      runId: run.runId,
      count: unmatched.length,
      unmatched,
    });
  } catch (error) {
    next(error);
  }
});

reportRouter.get("/report/:runId", async (req, res, next) => {
  try {
    const run = await findRun(req.params.runId);

    if (!run) {
      res.status(404).json({ error: "Reconciliation run not found" });
      return;
    }

    const csv = buildReconciliationReportCsv(run.results as ReconciliationResult[]);

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="reconciliation-${run.runId}.csv"`
    );
    res.send(csv);
  } catch (error) {
    next(error);
  }
});
