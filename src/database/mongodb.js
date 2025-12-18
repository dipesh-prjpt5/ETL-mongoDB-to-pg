import { MongoClient } from "mongodb";
import { config } from "../config/env.js";

let mongoClient;

export async function connectMongo() {
  try {
    mongoClient = new MongoClient(config.mongodb.uri);
    await mongoClient.connect();
    console.log("✓ Connected to MongoDB");
    return mongoClient;
  } catch (error) {
    console.error("❌ MongoDB Connection Error:", error.message);
    throw error;
  }
}

export function getMongoDb() {
  if (!mongoClient) {
    throw new Error("MongoDB not connected. Call connectMongo() first.");
  }
  return mongoClient.db();
}

// Incremental by count: only new documents after lastSyncedCount
export async function getCollectionDataByCount(
  collectionName,
  batchSize = 1000,
  lastSyncedCount = 0
) {
  try {
    const db = getMongoDb();
    const collection = db.collection(collectionName);

    const totalDocs = await collection.countDocuments();

    const data = await collection
      .find({})
      .sort({ _id: 1 })
      .skip(lastSyncedCount)
      .limit(batchSize)
      .toArray();

    return {
      collectionName,
      data,
      totalDocs,
      count: data.length,
      newDocuments: data.length,
    };
  } catch (error) {
    console.error(
      `Error fetching data from "${collectionName}":`,
      error.message
    );
    throw error;
  }
}

export async function closeMongo() {
  try {
    if (mongoClient) {
      await mongoClient.close();
      console.log("✓ Disconnected from MongoDB");
    }
  } catch (error) {
    console.error("Error closing MongoDB connection:", error.message);
  }
}
