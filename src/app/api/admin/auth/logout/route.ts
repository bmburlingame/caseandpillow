import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  clearAdminSessionCookie,
  revokeAdminSessionByToken,
} from "@/lib/db/auth";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const rawToken = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
    await revokeAdminSessionByToken(rawToken);

    const response = NextResponse.json({ ok: true });
    clearAdminSessionCookie(response);
    return response;
  } catch (error) {
    console.error("[POST /api/admin/auth/logout] error:", error);
    const response = NextResponse.json({ ok: true });
    clearAdminSessionCookie(response);
    return response;
  }
}
