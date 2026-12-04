import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminVariant, listAdminVariants } from "@/lib/db/admin";
import { requireAdminUser } from "@/lib/db/auth";
import { isUuid } from "@/lib/db/validation";

export const dynamic = "force-dynamic";

const createVariantSchema = z.object({
  productId: z.string().uuid(),
  sku: z.string().trim().min(2).max(64),
  slug: z.string().trim().max(120).nullable().optional(),
  name: z.string().trim().min(2).max(160),
  sizeLabel: z.string().trim().max(64).nullable().optional(),
  widthInches: z.number().positive().max(100).nullable().optional(),
  heightInches: z.number().positive().max(100).nullable().optional(),
  shape: z.enum(["square", "lumbar"]).nullable().optional(),
  colorName: z.string().trim().max(80).nullable().optional(),
  colorHex: z.string().trim().max(24).nullable().optional(),
  material: z.string().trim().max(160).optional(),
  fillMaterial: z.string().trim().max(200).nullable().optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  careInstructions: z.string().trim().max(1000).nullable().optional(),
  priceCents: z.number().int().min(0),
  stockQuantity: z.number().int().min(0),
  isActive: z.boolean().optional(),
  imageUrl: z.string().trim().max(500).optional(),
  fabricCloseUpUrl: z.string().trim().max(500).optional(),
});

export async function GET(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const productId = request.nextUrl.searchParams.get("productId") || undefined;
  if (productId && !isUuid(productId)) {
    return NextResponse.json({ error: "Invalid productId." }, { status: 400 });
  }

  try {
    const variants = await listAdminVariants(productId);
    return NextResponse.json({ variants });
  } catch (error) {
    console.error("[GET /api/admin/variants] error:", error);
    return NextResponse.json({ error: "Failed to load variants." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = createVariantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid variant data.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const variant = await createAdminVariant(parsed.data);
    return NextResponse.json({ variant }, { status: 201 });
  } catch (error: unknown) {
    const pgErr = error as { code?: string };
    if (pgErr?.code === "23505") {
      return NextResponse.json(
        { error: "A variant with that SKU already exists." },
        { status: 409 }
      );
    }
    if (pgErr?.code === "23503") {
      return NextResponse.json(
        { error: "Referenced product does not exist." },
        { status: 400 }
      );
    }
    console.error("[POST /api/admin/variants] error:", error);
    return NextResponse.json({ error: "Failed to create variant." }, { status: 500 });
  }
}
