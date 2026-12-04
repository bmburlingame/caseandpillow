#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Client } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function loadEnvIfMissing() {
  if (process.env.DATABASE_URL) return;
  for (const filename of [".env.local", ".env"]) {
    const filePath = path.join(rootDir, filename);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) process.env[key] = val;
    }
  }
}

function parseDatabaseUrl(connectionString) {
  try {
    return new URL(connectionString);
  } catch {
    return null;
  }
}

function shouldUseDatabaseSsl(connectionString) {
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

function buildClientConfig() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to run database migrations.");
  }

  const wantsSsl = shouldUseDatabaseSsl(connectionString);

  return {
    connectionString,
    ssl: wantsSsl ? { rejectUnauthorized: false } : false,
  };
}

async function runMigrations() {
  loadEnvIfMissing();
  const migrationsDir = path.join(rootDir, "db", "migrations");
  if (!fs.existsSync(migrationsDir)) {
    throw new Error(`Migrations directory not found: ${migrationsDir}`);
  }

  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort((a, b) => a.localeCompare(b));

  const client = new Client(buildClientConfig());
  await client.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const appliedResult = await client.query("SELECT version FROM schema_migrations");
    const applied = new Set(appliedResult.rows.map((r) => r.version));

    let newlyApplied = 0;
    for (const file of files) {
      if (applied.has(file)) {
        console.log(`[migrate] skip ${file} (already applied)`);
        continue;
      }

      const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
      console.log(`[migrate] applying ${file}...`);
      await client.query("BEGIN");
      try {
        await client.query(sql);
        await client.query("INSERT INTO schema_migrations (version) VALUES ($1)", [file]);
        await client.query("COMMIT");
        newlyApplied += 1;
        console.log(`[migrate] applied ${file}`);
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
    }

    console.log(
      `[migrate] complete (${newlyApplied} applied, ${applied.size} previously applied)`
    );
  } finally {
    await client.end();
  }
}

runMigrations().catch((err) => {
  console.error("[migrate] failed:", err);
  process.exit(1);
});
