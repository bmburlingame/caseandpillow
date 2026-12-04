import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { CartLine } from "@/lib/contracts";
import { validateCartLines } from "@/lib/db/validation";

export const dynamic = "force-dynamic";

const cartLineSchema = z.discriminatedUnion("type", [
  z.object({
    id: z.string().min(1),
    type: z.literal("insert"),
    variantId: z.string().min(1),
    quantity: z.number(),
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("cover"),
    variantId: z.string().min(1),
    quantity: z.number(),
    pairedInsertVariantId: z.string().optional(),
  }),
  z.object({
    id: z.string().min(1),
    type: z.literal("subscription"),
    planId: z.string().min(1),
    insertVariantId: z.string().min(1),
    coversPerShipment: z.number(),
    quantity: z.number(),
  }),
]);

const validateCartRequestSchema = z.object({
  lines: z.array(cartLineSchema),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = validateCartRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid cart validation payload.",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const result = await validateCartLines(parsed.data.lines as CartLine[]);
    return NextResponse.json(result);
  } catch (error) {
    console.error("[POST /api/cart/validate] error:", error);
    return NextResponse.json(
      { error: "Failed to validate cart." },
      { status: 500 }
    );
  }
}
