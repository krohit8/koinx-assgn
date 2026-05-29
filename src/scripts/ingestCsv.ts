import path from "path";
import { connectToDb, disconnectFromDb } from "../db/mongoose";
import { ingestTransactions } from "../services/transactionIngestion.service";


async function main() {
    await connectToDb()

    const timestamp = new Date().toISOString()

    const userSummary = await ingestTransactions({
        filePath: path.resolve("user_transactions.csv"),
        source: "USER",
        importId: `user-dev-${timestamp}`
    })

    const exchangeSummary = await ingestTransactions({
        filePath: path.resolve("exchange_transactions.csv"),
        source: "EXCHANGE",
        importId: `exchange-dev-${timestamp}`
    })
    console.log("User import:", userSummary);
    console.log("Exchange import:", exchangeSummary);

    await disconnectFromDb();
}

main().catch(async (error) => {
    console.log(error)
    await disconnectFromDb()
    process.exit(1)
})