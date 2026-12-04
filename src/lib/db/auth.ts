import crypto from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import type { AdminSession, AdminUser } from "@/lib/contracts";
import { query } from "./pool";

export const ADMIN_SESSION_COOKIE = "cp_admin_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (derived.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(derived, expected);
}

export function hashSessionToken(rawToken: string): string {
  const secret = process.env.ADMIN_SESSION_SECRET || "caseandpillow-local-session-secret";
  return crypto.createHmac("sha256", secret).update(rawToken).digest("hex");
}

interface AdminUserRow {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  created_at: Date;
}

export async function authenticateAdmin(
  email: string,
  password: string
): Promise<{ user: AdminUser; token: string; expiresAt: string } | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const res = await query<AdminUserRow>(
    `SELECT id, email, name, password_hash, created_at FROM admin_users WHERE LOWER(email) = $1 LIMIT 1`,
    [normalizedEmail]
  );

  const row = res.rows[0];
  if (!row || !verifyPassword(password, row.password_hash)) {
    return null;
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);

  await query(
    `INSERT INTO admin_sessions (admin_user_id, token_hash, expires_at) VALUES ($1, $2, $3)`,
    [row.id, tokenHash, expiresAt.toISOString()]
  );

  // Opportunistically clean up expired sessions
  await query(`DELETE FROM admin_sessions WHERE expires_at <= NOW()`).catch(() => {});

  return {
    user: {
      id: row.id,
      email: row.email,
      name: row.name,
      createdAt: row.created_at.toISOString(),
    },
    token: rawToken,
    expiresAt: expiresAt.toISOString(),
  };
}

interface SessionLookupRow {
  user_id: string;
  email: string;
  name: string;
  user_created_at: Date;
  expires_at: Date;
}

export async function getAdminSessionByToken(rawToken: string | undefined): Promise<AdminSession> {
  if (!rawToken) {
    return { authenticated: false, user: null };
  }

  const tokenHash = hashSessionToken(rawToken);
  const res = await query<SessionLookupRow>(
    `
    SELECT
      u.id AS user_id,
      u.email,
      u.name,
      u.created_at AS user_created_at,
      s.expires_at
    FROM admin_sessions s
    INNER JOIN admin_users u ON u.id = s.admin_user_id
    WHERE s.token_hash = $1 AND s.expires_at > NOW()
    LIMIT 1
    `,
    [tokenHash]
  );

  const row = res.rows[0];
  if (!row) {
    return { authenticated: false, user: null };
  }

  return {
    authenticated: true,
    user: {
      id: row.user_id,
      email: row.email,
      name: row.name,
      createdAt: row.user_created_at.toISOString(),
    },
    expiresAt: row.expires_at.toISOString(),
  };
}

export async function getAdminSessionFromCookies(): Promise<AdminSession> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return getAdminSessionByToken(rawToken);
}

export async function requireAdminUser(): Promise<AdminUser | null> {
  const session = await getAdminSessionFromCookies();
  if (!session.authenticated || !session.user) {
    return null;
  }
  return session.user;
}

export async function revokeAdminSessionByToken(rawToken: string | undefined): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hashSessionToken(rawToken);
  await query(`DELETE FROM admin_sessions WHERE token_hash = $1`, [tokenHash]);
}

function shouldUseSecureCookie(): boolean {
  if (process.env.COOKIE_SECURE === "true") return true;
  if (process.env.COOKIE_SECURE === "false") return false;
  return Boolean(process.env.APP_URL?.startsWith("https://"));
}

export function attachAdminSessionCookie(
  response: NextResponse,
  rawToken: string,
  expiresAtIso: string
): void {
  response.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: rawToken,
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    expires: new Date(expiresAtIso),
  });
}

export function clearAdminSessionCookie(response: NextResponse): void {
  response.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: shouldUseSecureCookie(),
    path: "/",
    expires: new Date(0),
  });
}
