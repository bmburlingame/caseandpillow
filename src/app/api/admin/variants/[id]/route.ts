import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { deleteAdminVariant, updateAdminVariant } from "@/lib/db/admin";
import { requireAdminUser } from "@/lib/db/auth";
import { isUuid } from "@/lib/db/validation";

export const dynamic = "force-dynamic";

const updateVariantSchema = z.object({
  sku: z.string().trim().min(2).max(64).optional(),
  slug: z.string().trim().max(120).nullable().optional(),
  name: z.string().trim().min(2).max(160).optional(),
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
  priceCents: z.number().int().min(0).optional(),
  stockQuantity: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
  imageUrl: z.string().trim().max(500).optional(),
  fabricCloseUpUrl: z.string().trim().max(500).optional(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid variant ID." }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = updateVariantSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid variant update data.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const variant = await updateAdminVariant(id, parsed.data);
    if (!variant) {
      return NextResponse.json({ error: "Variant not found." }, { status: 404 });
    }
    return NextResponse.json({ variant });
  } catch (error: unknown) {
    const pgErr = error as { code?: string };
    if (pgErr?.code === "23505") {
      return NextResponse.json(
        { error: "Another variant already uses that SKU." },
        { status: 409 }
      );
    }
    console.error("[PATCH /api/admin/variants/[id]] error:", error);
    return NextResponse.json({ error: "Failed to update variant." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid variant ID." }, { status: 400 });
  }

  try {
    const deleted = await deleteAdminVariant(id);
    if (!deleted) {
      return NextResponse.json({ error: "Variant not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[DELETE /api/admin/variants/[id]] error:", error);
    return NextResponse.json({ error: "Failed to delete variant." }, { status: 500 });
  }
}
