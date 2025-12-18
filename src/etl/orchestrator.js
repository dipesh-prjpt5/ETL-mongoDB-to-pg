import { extractFromMongoByCount } from "./extractor.js";
import { transformMongoToString } from "./transformer.js";
import { loadToPostgres } from "./loader.js";
import {
  getLastSyncTimestamp,
  updateSyncStatus,
  initializeSyncStatus,
} from "../database/postgresql.js";

export async function runETLForCollection(collectionName, batchSize) {
  console.log(`\n🔄 Starting ETL for collection: "${collectionName}"`);

  try {
    await initializeSyncStatus(collectionName);

    const { lastSyncTimestamp, totalSyncedCount } = await getLastSyncTimestamp(
      collectionName
    );

    if (lastSyncTimestamp) {
      console.log(`⏱️  Last sync: ${lastSyncTimestamp.toLocaleString()}`);
      console.log(`📊 Total documents synced so far: ${totalSyncedCount}`);
    } else {
      console.log(`ℹ️  First sync for this collection`);
    }

    const mongoData = await extractFromMongoByCount(
      collectionName,
      batchSize,
      totalSyncedCount
    );

    if (mongoData.length === 0) {
      console.log(`✅ No new documents to sync`);
      return {
        success: true,
        collection: collectionName,
        count: 0,
        message: "No new data",
      };
    }

    const transformedData = transformMongoToString(mongoData);

    await loadToPostgres(collectionName, transformedData);

    await updateSyncStatus(collectionName, mongoData.length, "success", null);

    console.log(
      `✅ ETL completed for "${collectionName}" - ${mongoData.length} new documents synced\n`
    );
    return {
      success: true,
      collection: collectionName,
      count: mongoData.length,
      message: "New documents synced",
    };
  } catch (error) {
    console.error(`❌ ETL failed for "${collectionName}":`, error.message);

    try {
      await updateSyncStatus(collectionName, 0, "failed", error.message);
    } catch (updateError) {
      console.error(`Failed to update sync status:`, updateError.message);
    }

    return {
      success: false,
      collection: collectionName,
      error: error.message,
    };
  }
}

export async function runParallelETL(collections, batchSize, maxParallel = 4) {
  console.log(
    `\n🚀 Running parallel ETL for ${collections.length} collections`
  );
  console.log(`⚙️  Max parallel workers: ${maxParallel}`);

  const results = [];

  for (let i = 0; i < collections.length; i += maxParallel) {
    const batch = collections.slice(i, i + maxParallel);
    console.log(`\n📦 Processing batch: ${batch.join(", ")}`);

    const batchPromises = batch.map((col) =>
      runETLForCollection(col, batchSize)
    );
    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);
  }

  const successful = results.filter((r) => r.success).length;
  const totalSynced = results.reduce((sum, r) => sum + r.count, 0);

  console.log(`\n📊 Sync Summary:`);
  console.log(`  Collections processed: ${successful}/${results.length}`);
  console.log(`  Total documents synced: ${totalSynced}`);

  return results;
}
