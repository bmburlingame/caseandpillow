import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "pg";
import type { AvailabilityStatus } from "@/lib/contracts";

const globalForPg = globalThis as unknown as {
  __caseAndPillowPool?: Pool;
};

function isLocalDatabaseUrl(connectionString: string): boolean {
  try {
    const parsed = new URL(connectionString);
    return (
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "::1"
    );
  } catch {
    return false;
  }
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }

  const sslSetting = (process.env.DATABASE_SSL || "").toLowerCase();
  const isLocal = isLocalDatabaseUrl(connectionString);
  const wantsSsl =
    sslSetting === "true" ||
    sslSetting === "1" ||
    sslSetting === "require" ||
    connectionString.includes("sslmode=require") ||
    process.env.PGSSLMODE === "require" ||
    (process.env.NODE_ENV === "production" &&
      !isLocal &&
      sslSetting !== "false" &&
      sslSetting !== "0");

  return new Pool({
    connectionString,
    ssl: wantsSsl ? { rejectUnauthorized: false } : undefined,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}

export function getPool(): Pool {
  if (!globalForPg.__caseAndPillowPool) {
    globalForPg.__caseAndPillowPool = createPool();
  }
  return globalForPg.__caseAndPillowPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[],
  client?: PoolClient
): Promise<QueryResult<T>> {
  if (client) {
    return client.query<T>(text, params);
  }
  return getPool().query<T>(text, params);
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export function computeAvailability(stockQuantity: number): AvailabilityStatus {
  if (stockQuantity <= 0) return "out_of_stock";
  if (stockQuantity <= 5) return "low_stock";
  return "in_stock";
}
