import cron from "node-cron";
import { runParallelETL } from "../etl/orchestrator.js";
import { config } from "../config/env.js";

let scheduledTask;

export function startETLScheduler(collections, batchSize, maxParallel) {
  scheduledTask = cron.schedule(config.etl.syncInterval, async () => {
    console.log(
      `\n⏰ [${new Date().toISOString()}] Cron triggered - Starting ETL sync`
    );

    try {
      await runParallelETL(collections, batchSize, maxParallel);
    } catch (error) {
      console.error("❌ Cron ETL execution failed:", error.message);
    }
  });

  console.log(`\n✓ ETL scheduler started`);
  console.log(`  Interval: ${config.etl.syncInterval}`);
  console.log(`  Collections: ${collections.join(", ")}`);
  console.log(`  Batch size: ${batchSize}`);
  console.log(`  Max parallel workers: ${maxParallel}`);

  return scheduledTask;
}

export function stopETLScheduler() {
  if (scheduledTask) {
    scheduledTask.stop();
    console.log("✓ ETL scheduler stopped");
  }
}
