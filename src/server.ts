import { app } from "./app";
import { env } from "./config/env";
import { connectToDb } from "./db/mongoose";

async function main() {
    await connectToDb();

    app.listen(env.port, () => {
        console.log(`Server is running on port ${env.port}`);
    });
}

main().catch((error) => {
    console.error(error);
    process.exit(1);
}); 
