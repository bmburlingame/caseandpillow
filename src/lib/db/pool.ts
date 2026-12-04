import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "pg";
import type { AvailabilityStatus } from "@/lib/contracts";

const globalForPg = globalThis as unknown as {
  __caseAndPillowPool?: Pool;
};

function parseDatabaseUrl(connectionString: string): URL | null {
  try {
    return new URL(connectionString);
  } catch {
    return null;
  }
}

export function shouldUseDatabaseSsl(connectionString: string): boolean {
  const sslSetting = (process.env.DATABASE_SSL || "").trim().toLowerCase();
  if (sslSetting === "false" || sslSetting === "0" || sslSetting === "disable") {
    return false;
  }
  if (sslSetting === "true" || sslSetting === "1" || sslSetting === "require") {
    return true;
  }

  const parsed = parseDatabaseUrl(connectionString);
  const urlSslMode = (parsed?.searchParams.get("sslmode") || "").trim().toLowerCase();
  const pgSslMode = (process.env.PGSSLMODE || "").trim().toLowerCase();

  if (urlSslMode === "disable" || pgSslMode === "disable") {
    return false;
  }
  if (
    urlSslMode === "require" ||
    urlSslMode === "verify-ca" ||
    urlSslMode === "verify-full" ||
    pgSslMode === "require" ||
    pgSslMode === "verify-ca" ||
    pgSslMode === "verify-full"
  ) {
    return true;
  }

  const hostname = (parsed?.hostname || "").toLowerCase();
  if (
    !hostname ||
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]" ||
    /^dpg-[a-z0-9]+-a$/i.test(hostname)
  ) {
    return false;
  }

  if (
    hostname.endsWith(".rds.amazonaws.com") ||
    hostname.endsWith(".render.com")
  ) {
    return true;
  }

  return process.env.NODE_ENV === "production";
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }

  const wantsSsl = shouldUseDatabaseSsl(connectionString);

  return new Pool({
    connectionString,
    ssl: wantsSsl ? { rejectUnauthorized: false } : false,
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
