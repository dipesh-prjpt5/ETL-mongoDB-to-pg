import { connectMongo, closeMongo } from "./database/mongodb.js";
import {
  connectPostgres,
  closePostgres,
  createSyncStatusTable,
} from "./database/postgresql.js";
import {
  startETLScheduler,
  stopETLScheduler,
} from "./scheduler/cronScheduler.js";
import { runParallelETL } from "./etl/orchestrator.js";
import { config } from "./config/env.js";

async function main() {
  try {
    console.log("🚀 ETL System Starting...\n");

    await connectMongo();
    await connectPostgres();

    await createSyncStatusTable();

    const collections = config.mongodb.collections;
    const batchSize = config.etl.batchSize;
    const maxParallel = config.etl.parallelWorkers;

    console.log("\n📌 Running initial ETL sync...");
    await runParallelETL(collections, batchSize, maxParallel);

    startETLScheduler(collections, batchSize, maxParallel);

    process.on("SIGINT", async () => {
      console.log("\n\n🛑 Shutting down gracefully...");
      stopETLScheduler();
      await closeMongo();
      await closePostgres();
      console.log("✓ Cleanup complete");
      process.exit(0);
    });
  } catch (error) {
    console.error("❌ Fatal error:", error.message);
    process.exit(1);
  }
}

main();
