import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { createAdminProduct, listAdminProducts } from "@/lib/db/admin";
import { requireAdminUser } from "@/lib/db/auth";

export const dynamic = "force-dynamic";

const createProductSchema = z.object({
  kind: z.enum(["insert", "cover"]),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens only."),
  name: z.string().trim().min(2).max(160),
  subtitle: z.string().trim().max(240).default(""),
  description: z.string().trim().max(2000).default(""),
  season: z.enum(["spring", "summer", "fall", "winter"]).nullable().optional(),
  material: z.string().trim().max(160).default(""),
  closureType: z.string().trim().max(160).nullable().optional(),
  careInstructions: z.string().trim().max(1000).default(""),
  roomImageUrl: z.string().trim().max(500).default(""),
  fabricImageUrl: z.string().trim().max(500).default(""),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
});

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const products = await listAdminProducts();
    return NextResponse.json({ products });
  } catch (error) {
    console.error("[GET /api/admin/products] error:", error);
    return NextResponse.json({ error: "Failed to load products." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = createProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid product data.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const product = await createAdminProduct(parsed.data);
    return NextResponse.json({ product }, { status: 201 });
  } catch (error: unknown) {
    const pgErr = error as { code?: string };
    if (pgErr?.code === "23505") {
      return NextResponse.json(
        { error: "A product with that slug already exists." },
        { status: 409 }
      );
    }
    console.error("[POST /api/admin/products] error:", error);
    return NextResponse.json({ error: "Failed to create product." }, { status: 500 });
  }
}
