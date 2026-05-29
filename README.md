# Crypto Transaction Reconciliation Engine

TypeScript/Node.js service for reconciling user-exported crypto transactions with exchange-exported transactions.

## Features

- Parses messy CSV files.
- Normalizes asset/type/timestamp/quantity fields.
- Flags invalid rows instead of dropping them.
- Stores imported rows in MongoDB.
- Matches transactions using configurable timestamp and quantity tolerances.
- Generates reconciliation reports with matched, conflicting, and unmatched rows.

## Setup

```bash
npm install
```

Create a `.env` file:

```env
PORT=3000
MONGODB_URI=mongodb+srv://username:password@cluster/koinx_reconciliation
TIMESTAMP_TOLERANCE_SECONDS=300
QUANTITY_TOLERANCE_PCT=0.01
```

## Run Locally

```bash
npm run dev
```

Health check:

```bash
GET http://localhost:3000/health
```

## Import CSV Files

Upload using form-data field name `file`.

```bash
POST http://localhost:3000/imports/user
POST http://localhost:3000/imports/exchange
```

Each endpoint returns an `importId`.

## Run Reconciliation

```bash
POST http://localhost:3000/reconcile
```

Example body:

```json
{
  "userImportId": "user-...",
  "exchangeImportId": "exchange-...",
  "timestampToleranceSeconds": 300,
  "quantityTolerancePct": 0.01
}
```

If import IDs are omitted, the latest user and exchange imports are used.

## Report Endpoints

```bash
GET /report/:runId
GET /report/:runId/summary
GET /report/:runId/unmatched
```

- `/report/:runId` downloads the full CSV report.
- `/report/:runId/summary` returns counts.
- `/report/:runId/unmatched` returns unmatched rows with reasons.

## Useful Scripts

```bash
npm run preview:normalization
npm run ingest:csv
npm run preview:reconciliation
npm run report:csv
npm run build
```

## Matching Rules

- Asset match is case-insensitive and supports aliases like `Bitcoin -> BTC`.
- Type must match, except user `TRANSFER_OUT` can match exchange `TRANSFER_IN`.
- Timestamp tolerance defaults to 300 seconds.
- Quantity tolerance defaults to 0.01 percent.
- Invalid rows are stored and included as unmatched rows with reasons.
