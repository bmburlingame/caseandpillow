import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  listAdminFitRules,
  setCoverVariantFitRules,
  toggleSingleFitRule,
} from "@/lib/db/admin";
import { requireAdminUser } from "@/lib/db/auth";

export const dynamic = "force-dynamic";

const bulkFitSchema = z.object({
  coverVariantId: z.string().uuid(),
  insertVariantIds: z.array(z.string().uuid()),
  fitNote: z.string().trim().max(300).nullable().optional(),
});

const toggleFitSchema = z.object({
  coverVariantId: z.string().uuid(),
  insertVariantId: z.string().uuid(),
  enabled: z.boolean(),
  fitNote: z.string().trim().max(300).nullable().optional(),
});

const createFitSchema = z.object({
  coverVariantId: z.string().uuid(),
  insertVariantId: z.string().uuid(),
  fitNote: z.string().trim().max(300).nullable().optional(),
});

const deleteFitSchema = z.object({
  coverVariantId: z.string().uuid(),
  insertVariantId: z.string().uuid(),
});

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const fitRules = await listAdminFitRules();
    return NextResponse.json({ fitRules });
  } catch (error) {
    console.error("[GET /api/admin/fit-rules] error:", error);
    return NextResponse.json({ error: "Failed to load fit rules." }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);

    // Support both single-pair toggle and bulk-set for a coverVariantId
    const toggleParsed = toggleFitSchema.safeParse(body);
    if (toggleParsed.success) {
      const fitRules = await toggleSingleFitRule(
        toggleParsed.data.coverVariantId,
        toggleParsed.data.insertVariantId,
        toggleParsed.data.enabled,
        toggleParsed.data.fitNote
      );
      return NextResponse.json({ fitRules });
    }

    const bulkParsed = bulkFitSchema.safeParse(body);
    if (bulkParsed.success) {
      const fitRules = await setCoverVariantFitRules(
        bulkParsed.data.coverVariantId,
        bulkParsed.data.insertVariantIds,
        bulkParsed.data.fitNote
      );
      return NextResponse.json({ fitRules });
    }

    return NextResponse.json(
      {
        error:
          "Invalid fit rule payload. Supply { coverVariantId, insertVariantIds } or { coverVariantId, insertVariantId, enabled }.",
      },
      { status: 400 }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update fit rules.";
    const status = message.includes("must reference") || message.includes("must pair") ? 400 : 500;
    if (status === 500) console.error("[PUT /api/admin/fit-rules] error:", error);
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = createFitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid fit rule data.", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const fitRules = await toggleSingleFitRule(
      parsed.data.coverVariantId,
      parsed.data.insertVariantId,
      true,
      parsed.data.fitNote
    );
    return NextResponse.json({ fitRules }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to add fit rule.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => null);
    const parsed = deleteFitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid fit rule deletion payload." },
        { status: 400 }
      );
    }

    const fitRules = await toggleSingleFitRule(
      parsed.data.coverVariantId,
      parsed.data.insertVariantId,
      false
    );
    return NextResponse.json({ fitRules });
  } catch (error) {
    console.error("[DELETE /api/admin/fit-rules] error:", error);
    return NextResponse.json({ error: "Failed to delete fit rule." }, { status: 500 });
  }
}
