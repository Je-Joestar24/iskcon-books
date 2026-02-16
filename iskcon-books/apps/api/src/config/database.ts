import { Pool, PoolClient } from "pg";

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

/** Run a single query. */
export function query(text: string, params?: any[]) {
  return pool.query(text, params);
}

/** Get a client for transactions. Caller MUST call client.release(). */
export function getClient(): Promise<PoolClient> {
  return pool.connect();
}

/**
 * Run a callback inside a BEGIN / COMMIT transaction.
 * Automatically rolls back on error.
 */
export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

export async function connectDatabase(): Promise<void> {
  try {
    const client = await pool.connect();
    client.release();
    console.log("Database connected successfully");
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exit(1);
  }
}

export async function disconnectDatabase(): Promise<void> {
  await pool.end();
}
