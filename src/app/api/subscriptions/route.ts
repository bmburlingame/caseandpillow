import { NextRequest, NextResponse } from "next/server";
import { listSubscriptions } from "@/lib/db/orders";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const email = sp.get("email") || undefined;
    const number = sp.get("number") || undefined;

    const subscriptions = await listSubscriptions({ email, number });
    return NextResponse.json({ subscriptions });
  } catch (error) {
    console.error("[GET /api/subscriptions] error:", error);
    return NextResponse.json(
      { error: "Failed to load subscriptions." },
      { status: 500 }
    );
  }
}
