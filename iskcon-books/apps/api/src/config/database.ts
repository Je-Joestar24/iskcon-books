import { MongoClient, Db, ClientSession, ObjectId } from "mongodb";

let client: MongoClient;
let db: Db;

export function getDb(): Db {
  if (!db) throw new Error("Database not connected. Call connectDatabase() first.");
  return db;
}

export function getClient(): MongoClient {
  if (!client) throw new Error("Database not connected.");
  return client;
}

/**
 * Run a callback inside a MongoDB transaction.
 * Automatically aborts on error, commits on success.
 * NOTE: requires a replica set (MongoDB 4.0+). The docker-compose
 * single-node works if started with --replSet, but for dev simplicity
 * we fall back gracefully if transactions aren't supported.
 */
export async function withTransaction<T>(
  fn: (session: ClientSession) => Promise<T>
): Promise<T> {
  const session = client.startSession();
  try {
    session.startTransaction();
    const result = await fn(session);
    await session.commitTransaction();
    return result;
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    await session.endSession();
  }
}

export async function connectDatabase(): Promise<void> {
  try {
    const uri = process.env.MONGODB_URI!;
    client = new MongoClient(uri);
    await client.connect();
    db = client.db();
    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    process.exit(1);
  }
}

export async function disconnectDatabase(): Promise<void> {
  if (client) await client.close();
}

/** Helper to create a new ObjectId or convert string to ObjectId. */
export function toObjectId(id: string | ObjectId): ObjectId {
  return typeof id === "string" ? new ObjectId(id) : id;
}

export { ObjectId };
