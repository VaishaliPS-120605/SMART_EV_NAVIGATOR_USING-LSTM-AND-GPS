import { MongoClient, Db } from "mongodb";

const MONGODB_URI = process.env.MONGODB_URL ?? process.env.MONGODB_URI;
const DB_NAME = process.env.DB_NAME ?? "ev_charging";

if (!MONGODB_URI) {
  throw new Error("Missing MongoDB connection string. Set MONGODB_URL or MONGODB_URI in .env");
}

const MONGODB_URI_STRING = MONGODB_URI;

let client: MongoClient | null = null;
let db: Db | null = null;

export async function connectToMongoDB(): Promise<void> {
  if (db) {
    return;
  }

  try {
    client = new MongoClient(MONGODB_URI_STRING, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
      minPoolSize: 1,
    });

    console.log(`[MongoDB] Connecting to ${MONGODB_URI_STRING.replace(/:.*@/, ":***@")}`);
    await client.connect();
    db = client.db(DB_NAME);
    console.log(`[MongoDB] Connected to database '${DB_NAME}'`);
  } catch (error: any) {
    console.error("[MongoDB] Failed to connect:", error.message ?? error);
    throw error;
  }
}

export function getMongoClient(): MongoClient | null {
  return client;
}

export function getDatabase(): Db | null {
  return db;
}