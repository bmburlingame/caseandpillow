import { NextResponse } from "next/server";
import { getAdminDashboardStats } from "@/lib/db/admin";
import { requireAdminUser } from "@/lib/db/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const stats = await getAdminDashboardStats();
    return NextResponse.json({ stats });
  } catch (error) {
    console.error("[GET /api/admin/stats] error:", error);
    return NextResponse.json(
      { error: "Failed to load admin statistics." },
      { status: 500 }
    );
  }
}
