import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { deleteAdminProduct, updateAdminProduct } from "@/lib/db/admin";
import { requireAdminUser } from "@/lib/db/auth";
import { isUuid } from "@/lib/db/validation";

export const dynamic = "force-dynamic";

const updateProductSchema = z.object({
  kind: z.enum(["insert", "cover"]).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only.")
    .optional(),
  name: z.string().trim().min(2).max(160).optional(),
  subtitle: z.string().trim().max(240).optional(),
  description: z.string().trim().max(2000).optional(),
  season: z.enum(["spring", "summer", "fall", "winter"]).nullable().optional(),
  material: z.string().trim().max(160).optional(),
  closureType: z.string().trim().max(160).nullable().optional(),
  careInstructions: z.string().trim().max(1000).optional(),
  roomImageUrl: z.string().trim().max(500).optional(),
  fabricImageUrl: z.string().trim().max(500).optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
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
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = updateProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid product update payload.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const product = await updateAdminProduct(id, parsed.data);
    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    return NextResponse.json({ product });
  } catch (error: unknown) {
    const pgErr = error as { code?: string };
    if (pgErr?.code === "23505") {
      return NextResponse.json(
        { error: "Another product already uses that slug." },
        { status: 409 }
      );
    }
    console.error("[PATCH /api/admin/products/[id]] error:", error);
    return NextResponse.json({ error: "Failed to update product." }, { status: 500 });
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
    return NextResponse.json({ error: "Invalid product ID." }, { status: 400 });
  }

  try {
    const deleted = await deleteAdminProduct(id);
    if (!deleted) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[DELETE /api/admin/products/[id]] error:", error);
    return NextResponse.json({ error: "Failed to delete product." }, { status: 500 });
  }
}
