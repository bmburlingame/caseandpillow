import { NextResponse } from "next/server";
import { getAdminSessionFromCookies } from "@/lib/db/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getAdminSessionFromCookies();
    return NextResponse.json(session);
  } catch (error) {
    console.error("[GET /api/admin/auth/me] error:", error);
    return NextResponse.json(
      { authenticated: false, user: null },
      { status: 200 }
    );
  }
}
