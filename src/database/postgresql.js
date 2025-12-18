import pg from "pg";
import { config } from "../config/env.js";

const { Pool } = pg;

let pool;

export async function connectPostgres() {
  try {
    pool = new Pool({
      host: config.postgres.host,
      port: config.postgres.port,
      user: config.postgres.user,
      password: config.postgres.password,
      database: config.postgres.database,
    });

    await pool.query("SELECT NOW()");
    console.log("✓ Connected to PostgreSQL");
    return pool;
  } catch (error) {
    console.error("❌ PostgreSQL Connection Error:", error.message);
    throw error;
  }
}

export function getPool() {
  if (!pool) {
    throw new Error("PostgreSQL not connected. Call connectPostgres() first.");
  }
  return pool;
}

// Sync status table
export async function createSyncStatusTable() {
  try {
    const query = `
      CREATE TABLE IF NOT EXISTS etl_sync_status (
        id SERIAL PRIMARY KEY,
        collection_name TEXT UNIQUE NOT NULL,
        last_sync_timestamp TIMESTAMP,
        total_synced_count INTEGER DEFAULT 0,
        last_synced_doc_count INTEGER DEFAULT 0,
        status TEXT DEFAULT 'pending',
        error_message TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await pool.query(query);
    console.log("✓ Sync status table ready");
  } catch (error) {
    console.error("Error creating sync status table:", error.message);
    throw error;
  }
}

export async function initializeSyncStatus(collectionName) {
  try {
    const query = `
      INSERT INTO etl_sync_status (collection_name, status)
      VALUES ($1, 'pending')
      ON CONFLICT (collection_name) DO NOTHING;
    `;
    await pool.query(query, [collectionName]);
  } catch (error) {
    console.error(
      `Error initializing sync status for "${collectionName}":`,
      error.message
    );
    throw error;
  }
}

export async function getLastSyncTimestamp(collectionName) {
  try {
    const query = `
      SELECT last_sync_timestamp, total_synced_count
      FROM etl_sync_status
      WHERE collection_name = $1;
    `;
    const result = await pool.query(query, [collectionName]);

    if (result.rows.length === 0) {
      return { lastSyncTimestamp: null, totalSyncedCount: 0 };
    }

    return {
      lastSyncTimestamp: result.rows[0].last_sync_timestamp,
      totalSyncedCount: result.rows[0].total_synced_count,
    };
  } catch (error) {
    console.error(
      `Error getting last sync timestamp for "${collectionName}":`,
      error.message
    );
    throw error;
  }
}

export async function updateSyncStatus(
  collectionName,
  docCount,
  status = "success",
  errorMessage = null
) {
  try {
    const query = `
      UPDATE etl_sync_status
      SET 
        last_sync_timestamp = CURRENT_TIMESTAMP,
        total_synced_count = total_synced_count + $2,
        last_synced_doc_count = $2,
        status = $3,
        error_message = $4,
        updated_at = CURRENT_TIMESTAMP
      WHERE collection_name = $1;
    `;
    await pool.query(query, [collectionName, docCount, status, errorMessage]);
  } catch (error) {
    console.error(
      `Error updating sync status for "${collectionName}":`,
      error.message
    );
    throw error;
  }
}

export async function createTableIfNotExists(tableName, columns) {
  try {
    const filteredColumns = columns.filter((col) => col !== "mongo_id");

    const columnDefs = filteredColumns.map((col) => `"${col}" TEXT`).join(", ");

    const columnPart = columnDefs ? `, ${columnDefs}` : "";

    const query = `
      CREATE TABLE IF NOT EXISTS "${tableName}" (
        id SERIAL PRIMARY KEY,
        mongo_id TEXT UNIQUE${columnPart},
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `;

    await pool.query(query);
    console.log(`✓ Table "${tableName}" ready`);
  } catch (error) {
    console.error(`Error creating table "${tableName}":`, error.message);
    throw error;
  }
}

export async function upsertData(tableName, data) {
  try {
    if (data.length === 0) return;

    const columns = Object.keys(data[0]);
    const columnNames = columns.map((col) => `"${col}"`).join(", ");

    const placeholders = data
      .map((_, idx) => {
        const offset = idx * columns.length;
        return `(${columns.map((_, i) => `$${offset + i + 1}`).join(", ")})`;
      })
      .join(", ");

    const updateSet = columns
      .filter((col) => col !== "mongo_id")
      .map((col) => `"${col}" = EXCLUDED."${col}"`)
      .join(", ");

    const values = data.flatMap((row) =>
      columns.map((col) => String(row[col] ?? ""))
    );

    const query = `
      INSERT INTO "${tableName}" (${columnNames})
      VALUES ${placeholders}
      ON CONFLICT (mongo_id) DO UPDATE SET ${updateSet}, updated_at = CURRENT_TIMESTAMP;
    `;

    await pool.query(query, values);
  } catch (error) {
    console.error(`Error upserting data into "${tableName}":`, error.message);
    throw error;
  }
}

export async function closePostgres() {
  try {
    if (pool) {
      await pool.end();
      console.log("✓ Disconnected from PostgreSQL");
    }
  } catch (error) {
    console.error("Error closing PostgreSQL connection:", error.message);
  }
}
