import path from "path";
import type { NormalizedTransaction } from "../types/transaction.types";
import { parseCsvFile } from "../services/csvParser.service";
import { normalizeTransactions } from "../services/transactionNormalizer.service";

function printSummary(label: string, transactions: NormalizedTransaction[]) {
  const validRows = transactions.filter((transaction) => transaction.status === "VALID");
  const invalidRows = transactions.filter(
    (transaction) => transaction.status === "INVALID"
  );

  console.log(`${label} total: ${transactions.length}`);
  console.log(`${label} valid: ${validRows.length}`);
  console.log(`${label} invalid: ${invalidRows.length}`);

  if (invalidRows.length === 0) {
    console.log(`${label} invalid rows: none`);
    console.log("");
    return;
  }

  console.log(`${label} invalid rows:`);
  for (const transaction of invalidRows) {
    console.log(`Row ${transaction.rowNumber}: ${transaction.issues.join(", ")}`);
  }
  console.log("");
}

const userFile = path.resolve("user_transactions.csv");
const exchangeFile = path.resolve("exchange_transactions.csv");

const userRows = parseCsvFile(userFile);
const exchangeRows = parseCsvFile(exchangeFile);

const userTransactions = normalizeTransactions(userRows, "USER");
const exchangeTransactions = normalizeTransactions(exchangeRows, "EXCHANGE");

printSummary("User", userTransactions);
printSummary("Exchange", exchangeTransactions);
