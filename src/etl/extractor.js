import { getCollectionDataByCount } from "../database/mongodb.js";

export async function extractFromMongoByCount(
  collectionName,
  batchSize,
  lastSyncedCount = 0
) {
  try {
    const result = await getCollectionDataByCount(
      collectionName,
      batchSize,
      lastSyncedCount
    );

    console.log(
      `📤 Extracted ${result.newDocuments} new docs from "${collectionName}" (Total: ${result.totalDocs}, Synced: ${lastSyncedCount})`
    );

    return result.data;
  } catch (error) {
    console.error(`❌ Error extracting from MongoDB:`, error.message);
    throw error;
  }
}
