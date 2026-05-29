import express from "express";
import { healthRouter } from "./routes/health.routes";
import { importRouter } from "./routes/import.routes";
import { reconciliationRouter } from "./routes/reconciliation.routes";
import { reportRouter } from "./routes/report.routes";

export const app = express();

app.use(express.json());

app.use(healthRouter);
app.use(importRouter);
app.use(reconciliationRouter);
app.use(reportRouter);

app.use((error: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    res.status(500).json({
        error: error.message || "Internal server error",
    });
});
