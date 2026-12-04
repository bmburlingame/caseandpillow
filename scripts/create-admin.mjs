#!/usr/bin/env node
import crypto from "node:crypto";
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
    throw new Error("DATABASE_URL is required to create an admin user.");
  }

  const wantsSsl = shouldUseDatabaseSsl(connectionString);

  return {
    connectionString,
    ssl: wantsSsl ? { rejectUnauthorized: false } : false,
  };
}

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token.startsWith("--")) {
      const eq = token.indexOf("=");
      if (eq !== -1) {
        args[token.slice(2, eq)] = token.slice(eq + 1);
      } else if (argv[i + 1] && !argv[i + 1].startsWith("--")) {
        args[token.slice(2)] = argv[i + 1];
        i += 1;
      }
    }
  }
  return args;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

async function createAdmin() {
  loadEnvIfMissing();
  const args = parseArgs(process.argv.slice(2));

  const email = (args.email || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  const password = args.password || process.env.ADMIN_PASSWORD || "";
  const name = (args.name || process.env.ADMIN_NAME || "Catalog Admin").trim();

  if (!email || !email.includes("@")) {
    console.error(
      "Usage: npm run db:create-admin -- --email admin@caseandpillow.com --password <strong-password> [--name 'Admin Name']"
    );
    console.error("Or set ADMIN_EMAIL, ADMIN_PASSWORD, and optionally ADMIN_NAME env vars.");
    process.exit(1);
  }

  if (password.length < 8) {
    console.error("Error: Admin password must be at least 8 characters long.");
    process.exit(1);
  }

  const passwordHash = hashPassword(password);
  const client = new Client(buildClientConfig());
  await client.connect();

  try {
    const res = await client.query(
      `
      INSERT INTO admin_users (email, name, password_hash, updated_at)
      VALUES ($1, $2, $3, NOW())
      ON CONFLICT (email) DO UPDATE SET
        name = EXCLUDED.name,
        password_hash = EXCLUDED.password_hash,
        updated_at = NOW()
      RETURNING id, email, name, created_at
      `,
      [email, name, passwordHash]
    );
    const user = res.rows[0];
    console.log(`[create-admin] upserted admin user: ${user.email} (${user.name}, id=${user.id})`);
  } finally {
    await client.end();
  }
}

createAdmin().catch((err) => {
  console.error("[create-admin] failed:", err);
  process.exit(1);
});
