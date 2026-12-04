import { NextResponse } from "next/server";
import type { SubscriptionPlansResponse } from "@/lib/contracts";
import { listSubscriptionPlans } from "@/lib/db/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const plans = await listSubscriptionPlans();
    const payload: SubscriptionPlansResponse = { plans };
    return NextResponse.json(payload);
  } catch (error) {
    console.error("[GET /api/catalog/subscription-plans] error:", error);
    return NextResponse.json(
      { error: "Failed to load subscription plans." },
      { status: 500 }
    );
  }
}
