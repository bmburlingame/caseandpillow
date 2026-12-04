import { NextResponse } from "next/server";
import type { AdminOrdersListResponse } from "@/lib/contracts";
import { requireAdminUser } from "@/lib/db/auth";
import { listOrders } from "@/lib/db/orders";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const orders = await listOrders();
    const payload: AdminOrdersListResponse = {
      orders,
      total: orders.length,
    };
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[GET /api/admin/orders] error:", error);
    return NextResponse.json({ error: "Failed to load orders." }, { status: 500 });
  }
}
