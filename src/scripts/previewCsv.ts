import path from "path";
import { parseCsvFile } from "../services/csvParser.service";

const userFile = path.resolve("user_transactions.csv");
const exchangeFile = path.resolve("exchange_transactions.csv");

const userRows = parseCsvFile(userFile);
const exchangeRows = parseCsvFile(exchangeFile);

console.log("user rows", userRows.length);
console.log("exchange rows", exchangeRows.length);

console.log("first user row", userRows[0]);
console.log("first exchange row", exchangeRows[0]);
