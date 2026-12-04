import { NextResponse } from "next/server";
import type { AdminSubscriptionsListResponse } from "@/lib/contracts";
import { requireAdminUser } from "@/lib/db/auth";
import { listSubscriptions } from "@/lib/db/orders";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const subscriptions = await listSubscriptions();
    const payload: AdminSubscriptionsListResponse = {
      subscriptions,
      total: subscriptions.length,
    };
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[GET /api/admin/subscriptions] error:", error);
    return NextResponse.json(
      { error: "Failed to load subscriptions." },
      { status: 500 }
    );
  }
}
