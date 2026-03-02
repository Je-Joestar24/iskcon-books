import { MongoClient, Db, ClientSession, ObjectId } from "mongodb";

let client: MongoClient | undefined;
let db: Db | undefined;

/**
 * Test-only: inject a db (and optional client) so getDb() returns it.
 * Use when tests use their own MongoClient. Pass null to clear.
 */
export function setDbForTesting(dbInstance: Db | null, clientInstance?: MongoClient | null): void {
  db = dbInstance ?? undefined;
  client = (clientInstance ?? client) ?? undefined;
  if (dbInstance == null) client = undefined;
}

export function getDb(): Db {
  if (!db) throw new Error("Database not connected. Call connectDatabase() or setDbForTesting() first.");
  return db;
}

export function getClient(): MongoClient {
  if (!client) throw new Error("Database not connected.");
  return client;
}

/**
 * Run a callback inside a MongoDB transaction.
 * Automatically aborts on error, commits on success.
 * NOTE: requires a replica set (MongoDB 4.0+).
 */
export async function withTransaction<T>(
  fn: (session: ClientSession) => Promise<T>
): Promise<T> {
  const c = client;
  if (!c) throw new Error("Database not connected.");
  const session = c.startSession();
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

/** Error message when MongoDB is not a replica set (transactions unsupported). */
const TRANSACTION_UNSUPPORTED =
  /replica set|transaction numbers|Transaction numbers|this deployment does not support/i;

/**
 * Run a callback inside a transaction when the deployment supports it (replica set).
 * If transactions are not supported (e.g. standalone dev MongoDB), runs the same
 * callback with session undefined so all operations run without a transaction.
 * Use this when you want approve/reject etc. to work in both dev and production.
 */
export async function withOptionalTransaction<T>(
  fn: (session: ClientSession | undefined) => Promise<T>
): Promise<T> {
  try {
    return await withTransaction((session) => fn(session));
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    if (TRANSACTION_UNSUPPORTED.test(msg)) {
      return fn(undefined);
    }
    throw err;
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
  if (client) {
    try {
      await client.close();
    } catch (err: unknown) {
      const name = err && typeof err === "object" && "name" in err ? (err as Error).name : "";
      if (name !== "MongoTopologyClosedError") throw err;
    }
    client = undefined;
    db = undefined;
  }
}

/** Helper to create a new ObjectId or convert string to ObjectId. */
export function toObjectId(id: string | ObjectId): ObjectId {
  return typeof id === "string" ? new ObjectId(id) : id;
}

export { ObjectId };
