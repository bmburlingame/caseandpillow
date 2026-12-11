import { NextRequest, NextResponse } from "next/server";
import {
  assignProductImage,
  assignVariantImage,
  detectImageType,
  MAX_IMAGE_BYTES,
} from "@/lib/db/media";
import { requireAdminUser } from "@/lib/db/auth";
import { isUuid } from "@/lib/db/validation";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Upload a JPEG, PNG, or WebP image." }, { status: 400 });
  }

  const scope = form.get("scope");
  const id = form.get("id");
  const file = form.get("file");

  if (scope !== "product" && scope !== "variant") {
    return NextResponse.json({ error: "Choose a product or a variant." }, { status: 400 });
  }
  if (typeof id !== "string" || !isUuid(id)) {
    return NextResponse.json({ error: "Invalid id." }, { status: 400 });
  }
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Choose an image file." }, { status: 400 });
  }
  if (file.size <= 0 || file.size > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "Image must be 5 MB or smaller." }, { status: 400 });
  }

  const bytes = Buffer.from(await file.arrayBuffer());
  const contentType = detectImageType(bytes);
  if (!contentType) {
    return NextResponse.json(
      { error: "Use a JPEG, PNG, or WebP image." },
      { status: 400 }
    );
  }

  try {
    const saved =
      scope === "product"
        ? await assignProductImage(id, bytes, contentType)
        : await assignVariantImage(id, bytes, contentType);
    if (!saved) {
      return NextResponse.json({ error: "That product or variant was not found." }, { status: 404 });
    }
    return NextResponse.json(saved);
  } catch (error) {
    console.error("[POST /api/admin/media] error:", error);
    return NextResponse.json({ error: "Failed to save the image." }, { status: 500 });
  }
}
