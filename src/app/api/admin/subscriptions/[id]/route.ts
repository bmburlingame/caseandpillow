import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { SubscriptionActionResponse } from "@/lib/contracts";
import { requireAdminUser } from "@/lib/db/auth";
import { applySubscriptionAction, SubscriptionActionError } from "@/lib/db/orders";

export const dynamic = "force-dynamic";

const actionSchema = z.object({
  action: z.enum(["skip", "pause", "resume", "cancel"]),
  note: z.string().trim().max(300).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid subscription action.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const subscription = await applySubscriptionAction(
      id,
      parsed.data.action,
      parsed.data.note || `Admin (${admin.email}) performed action: ${parsed.data.action}`
    );

    if (!subscription) {
      return NextResponse.json({ error: "Subscription not found." }, { status: 404 });
    }

    const payload: SubscriptionActionResponse = { subscription };
    return NextResponse.json(payload);
  } catch (error) {
    if (error instanceof SubscriptionActionError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    console.error("[PATCH /api/admin/subscriptions/[id]] error:", error);
    return NextResponse.json(
      { error: "Failed to update subscription." },
      { status: 500 }
    );
  }
}
