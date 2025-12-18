import { createTableIfNotExists, upsertData } from '../database/postgresql.js';

export async function loadToPostgres(tableName, data) {
  if (data.length === 0) {
    console.log(`⏭️  No data to load for table "${tableName}"`);
    return;
  }

  try {
    const columns = Object.keys(data[0]);

    await createTableIfNotExists(tableName, columns);

    await upsertData(tableName, data);

    console.log(`📥 Loaded ${data.length} records into "${tableName}"`);
  } catch (error) {
    console.error(`❌ Error loading to PostgreSQL:`, error.message);
    throw error;
  }
}
