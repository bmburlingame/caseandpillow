import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { CheckoutRequest } from "@/lib/contracts";
import { CheckoutValidationError, processCheckout } from "@/lib/db/orders";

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

const checkoutRequestSchema = z.object({
  idempotencyKey: z.string().trim().min(6).max(128),
  customer: z.object({
    email: z.string().trim().email(),
    fullName: z.string().trim().min(2).max(120),
    addressLine1: z.string().trim().min(3).max(200),
    addressLine2: z.string().trim().max(200).optional(),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(60),
    postalCode: z.string().trim().min(3).max(24),
  }),
  lines: z.array(cartLineSchema).min(1),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = checkoutRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid checkout request.",
          issues: parsed.error.issues.map((i) => ({
            lineId: i.path.join(".") || "request",
            code: "INVALID_QUANTITY",
            message: i.message,
          })),
        },
        { status: 400 }
      );
    }

    const result = await processCheckout(parsed.data as CheckoutRequest);
    return NextResponse.json(result, {
      status: result.deduplicated ? 200 : 201,
    });
  } catch (error) {
    if (error instanceof CheckoutValidationError) {
      return NextResponse.json(
        {
          error: error.message,
          issues: error.issues,
        },
        { status: error.statusCode }
      );
    }
    console.error("[POST /api/checkout] error:", error);
    return NextResponse.json(
      { error: "Failed to process checkout." },
      { status: 500 }
    );
  }
}
