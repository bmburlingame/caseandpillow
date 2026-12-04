import { NextRequest, NextResponse } from "next/server";
import { getOrderByNumber } from "@/lib/db/orders";

export const dynamic = "force-dynamic";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  try {
    const { orderNumber } = await context.params;
    const order = await getOrderByNumber(orderNumber);
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }
    return NextResponse.json({ order });
  } catch (error) {
    console.error("[GET /api/orders/[orderNumber]] error:", error);
    return NextResponse.json(
      { error: "Failed to load order." },
      { status: 500 }
    );
  }
}
