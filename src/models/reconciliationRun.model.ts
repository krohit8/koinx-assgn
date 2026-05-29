import { Schema, model } from "mongoose";

const reconciliationRunSchema = new Schema(
  {
    runId: { type: String, required: true, unique: true },
    userImportId: { type: String, required: true },
    exchangeImportId: { type: String, required: true },
    config: { type: Schema.Types.Mixed, required: true },
    summary: { type: Schema.Types.Mixed, required: true },
    results: { type: [Schema.Types.Mixed], required: true },
  },
  {
    timestamps: true,
  }
);

export const ReconciliationRunModel = model(
  "reconciliation_run",
  reconciliationRunSchema
);
