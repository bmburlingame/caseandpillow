import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { AdminLoginResponse } from "@/lib/contracts";
import { attachAdminSessionCookie, authenticateAdmin } from "@/lib/db/auth";

export const dynamic = "force-dynamic";

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please provide a valid email and password." },
        { status: 400 }
      );
    }

    const auth = await authenticateAdmin(parsed.data.email, parsed.data.password);
    if (!auth) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const payload: AdminLoginResponse = {
      user: auth.user,
      expiresAt: auth.expiresAt,
    };

    const response = NextResponse.json(payload, { status: 200 });
    attachAdminSessionCookie(response, auth.token, auth.expiresAt);
    return response;
  } catch (error) {
    console.error("[POST /api/admin/auth/login] error:", error);
    return NextResponse.json(
      { error: "Authentication failed." },
      { status: 500 }
    );
  }
}
