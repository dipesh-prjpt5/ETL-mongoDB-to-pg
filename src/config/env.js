import dotenv from "dotenv";
dotenv.config();

export const config = {
  mongodb: {
    uri: process.env.MONGODB_URI,
    collections: process.env.MONGODB_COLLECTIONS.split(","),
  },
  postgres: {
    host: process.env.POSTGRES_HOST,
    port: parseInt(process.env.POSTGRES_PORT),
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
  },
  etl: {
    syncInterval: process.env.ETL_SYNC_INTERVAL,
    batchSize: parseInt(process.env.BATCH_SIZE),
    parallelWorkers: parseInt(process.env.PARALLEL_WORKERS),
  },
};
