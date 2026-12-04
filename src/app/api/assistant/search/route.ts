import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { runStylistSearch } from "@/lib/ai/stylist-agent";

export const dynamic = "force-dynamic";

const StylistSearchSchema = z.object({
  query: z
    .string()
    .trim()
    .min(1, "Please enter a theme, season, color, or room vibe to search.")
    .max(240, "Search prompt must be 240 characters or fewer."),
  currentInsertVariantId: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const parsed = StylistSearchSchema.safeParse(body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    return NextResponse.json(
      { error: firstIssue?.message ?? "Invalid AI stylist search request." },
      { status: 400 }
    );
  }

  try {
    const result = await runStylistSearch(parsed.data);
    return NextResponse.json(result);
  } catch (error) {
    console.error("[POST /api/assistant/search] error:", error);
    return NextResponse.json(
      { error: "Failed to run AI stylist search." },
      { status: 500 }
    );
  }
}
