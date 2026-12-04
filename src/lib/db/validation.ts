import type { PoolClient } from "pg";
import type {
  CartLine,
  CartValidationIssue,
  CartValidationResponse,
  ValidatedCartLine,
} from "@/lib/contracts";
import { computeAvailability, query } from "./pool";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string | undefined | null): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

interface VariantLookupRow {
  id: string;
  product_id: string;
  product_kind: "insert" | "cover";
  product_slug: string;
  product_name: string;
  product_is_active: boolean;
  sku: string;
  name: string;
  size_label: string | null;
  color_name: string | null;
  material: string;
  price_cents: number;
  stock_quantity: number;
  is_active: boolean;
  image_url: string;
  product_room_image_url: string;
}

interface PlanTierLookupRow {
  plan_id: string;
  plan_name: string;
  plan_is_active: boolean;
  billing_interval_months: number;
  first_shipment_window: string;
  allowed_covers_per_shipment: number[];
  insert_variant_id: string;
  insert_size_label: string | null;
  insert_image_url: string;
  insert_is_active: boolean;
  covers_per_shipment: number;
  price_cents_per_quarter: number;
  savings_percent: number;
}

export async function validateCartLines(
  lines: CartLine[],
  client?: PoolClient
): Promise<CartValidationResponse> {
  const issues: CartValidationIssue[] = [];
  const validatedLines: ValidatedCartLine[] = [];

  if (!Array.isArray(lines)) {
    return {
      valid: false,
      lines: [],
      issues: [
        {
          lineId: "cart",
          code: "INVALID_QUANTITY",
          message: "Cart lines must be an array.",
        },
      ],
      summary: {
        oneTimeSubtotalCents: 0,
        subscriptionDueTodayCents: 0,
        dueTodayCents: 0,
        recurringQuarterlyCents: 0,
        itemCount: 0,
      },
    };
  }

  // Collect all valid variant IDs referenced by insert/cover lines & pairedInsertVariantIds
  const variantIds = new Set<string>();
  const pairedPairs: Array<{ coverVariantId: string; insertVariantId: string }> = [];
  const requestedQtyByVariant = new Map<string, number>();

  for (const line of lines) {
    if (line.type === "insert" || line.type === "cover") {
      if (isUuid(line.variantId)) {
        variantIds.add(line.variantId);
        if (Number.isInteger(line.quantity) && line.quantity > 0) {
          requestedQtyByVariant.set(
            line.variantId,
            (requestedQtyByVariant.get(line.variantId) ?? 0) + line.quantity
          );
        }
      }
      if (line.type === "cover" && line.pairedInsertVariantId) {
        if (isUuid(line.pairedInsertVariantId)) {
          variantIds.add(line.pairedInsertVariantId);
          if (isUuid(line.variantId)) {
            pairedPairs.push({
              coverVariantId: line.variantId,
              insertVariantId: line.pairedInsertVariantId,
            });
          }
        }
      }
    }
  }

  // Batch fetch all referenced variants
  const variantMap = new Map<string, VariantLookupRow>();
  if (variantIds.size > 0) {
    const varRes = await query<VariantLookupRow>(
      `
      SELECT
        pv.id,
        pv.product_id,
        p.kind AS product_kind,
        p.slug AS product_slug,
        p.name AS product_name,
        p.is_active AS product_is_active,
        pv.sku,
        pv.name,
        pv.size_label,
        pv.color_name,
        pv.material,
        pv.price_cents,
        pv.stock_quantity,
        pv.is_active,
        pv.image_url,
        p.room_image_url AS product_room_image_url
      FROM product_variants pv
      INNER JOIN products p ON p.id = pv.product_id
      WHERE pv.id = ANY($1::uuid[])
      `,
      [Array.from(variantIds)],
      client
    );
    for (const row of varRes.rows) {
      variantMap.set(row.id, row);
    }
  }

  // Batch fetch explicit fit rules for all paired cover->insert checks
  const validFitPairKeys = new Set<string>();
  if (pairedPairs.length > 0) {
    const coverIds = Array.from(new Set(pairedPairs.map((p) => p.coverVariantId)));
    const insertIds = Array.from(new Set(pairedPairs.map((p) => p.insertVariantId)));
    const fitRes = await query<{ cover_variant_id: string; insert_variant_id: string }>(
      `
      SELECT cover_variant_id, insert_variant_id
      FROM variant_fit_rules
      WHERE cover_variant_id = ANY($1::uuid[])
        AND insert_variant_id = ANY($2::uuid[])
      `,
      [coverIds, insertIds],
      client
    );
    for (const row of fitRes.rows) {
      validFitPairKeys.add(`${row.cover_variant_id}:${row.insert_variant_id}`);
    }
  }

  let oneTimeSubtotalCents = 0;
  let subscriptionDueTodayCents = 0;
  let recurringQuarterlyCents = 0;
  let itemCount = 0;

  for (const line of lines) {
    const qtyValid =
      Number.isInteger(line.quantity) && line.quantity > 0 && line.quantity <= 20;
    const safeQuantity = qtyValid ? line.quantity : 0;

    if (!qtyValid) {
      issues.push({
        lineId: line.id,
        code: "INVALID_QUANTITY",
        message: "Quantity must be a whole number between 1 and 20.",
      });
    }

    if (line.type === "insert") {
      const row = isUuid(line.variantId) ? variantMap.get(line.variantId) : undefined;
      if (!row || row.product_kind !== "insert" || !row.is_active || !row.product_is_active) {
        issues.push({
          lineId: line.id,
          code: "UNAVAILABLE_VARIANT",
          message: "This pillow insert is no longer available.",
        });
        continue;
      }

      const totalRequested = requestedQtyByVariant.get(row.id) ?? safeQuantity;
      if (row.stock_quantity === 0) {
        issues.push({
          lineId: line.id,
          code: "OUT_OF_STOCK",
          message: `${row.name} is currently out of stock.`,
        });
      } else if (totalRequested > row.stock_quantity) {
        issues.push({
          lineId: line.id,
          code: "INSUFFICIENT_STOCK",
          message: `Only ${row.stock_quantity} of ${row.name} available in stock.`,
        });
      }

      const lineTotalCents = row.price_cents * safeQuantity;
      oneTimeSubtotalCents += lineTotalCents;
      itemCount += safeQuantity;

      validatedLines.push({
        ...line,
        title: row.name,
        subtitle: row.size_label ? `Insert · ${row.size_label}` : "Pillow Insert",
        imageUrl: row.image_url || row.product_room_image_url,
        unitPriceCents: row.price_cents,
        lineTotalCents,
        isRecurring: false,
        availability: computeAvailability(row.stock_quantity),
        availableStock: row.stock_quantity,
        sizeLabel: row.size_label || undefined,
        material: row.material,
        productSlug: row.product_slug,
      });
      continue;
    }

    if (line.type === "cover") {
      const row = isUuid(line.variantId) ? variantMap.get(line.variantId) : undefined;
      if (!row || row.product_kind !== "cover" || !row.is_active || !row.product_is_active) {
        issues.push({
          lineId: line.id,
          code: "UNAVAILABLE_VARIANT",
          message: "This pillow cover variant is no longer available.",
        });
        continue;
      }

      // Enforce explicit fit rule whenever pairedInsertVariantId is supplied
      if (line.pairedInsertVariantId !== undefined && line.pairedInsertVariantId !== "") {
        const pairedInsert = isUuid(line.pairedInsertVariantId)
          ? variantMap.get(line.pairedInsertVariantId)
          : undefined;
        const pairKey = `${row.id}:${line.pairedInsertVariantId}`;

        if (
          !pairedInsert ||
          pairedInsert.product_kind !== "insert" ||
          !pairedInsert.is_active ||
          !pairedInsert.product_is_active ||
          !validFitPairKeys.has(pairKey)
        ) {
          const insertLabel = pairedInsert?.size_label || "the selected insert";
          issues.push({
            lineId: line.id,
            code: "INCOMPATIBLE_FIT",
            message: `${row.name} does not fit ${insertLabel} according to verified fit rules.`,
          });
        }
      }

      const totalRequested = requestedQtyByVariant.get(row.id) ?? safeQuantity;
      if (row.stock_quantity === 0) {
        issues.push({
          lineId: line.id,
          code: "OUT_OF_STOCK",
          message: `${row.name} is currently out of stock.`,
        });
      } else if (totalRequested > row.stock_quantity) {
        issues.push({
          lineId: line.id,
          code: "INSUFFICIENT_STOCK",
          message: `Only ${row.stock_quantity} of ${row.name} available in stock.`,
        });
      }

      const lineTotalCents = row.price_cents * safeQuantity;
      oneTimeSubtotalCents += lineTotalCents;
      itemCount += safeQuantity;

      validatedLines.push({
        ...line,
        title: row.product_name,
        subtitle: [row.color_name, row.size_label].filter(Boolean).join(" · ") || row.name,
        imageUrl: row.image_url || row.product_room_image_url,
        unitPriceCents: row.price_cents,
        lineTotalCents,
        isRecurring: false,
        availability: computeAvailability(row.stock_quantity),
        availableStock: row.stock_quantity,
        sizeLabel: row.size_label || undefined,
        colorName: row.color_name || undefined,
        material: row.material,
        productSlug: row.product_slug,
      });
      continue;
    }

    if (line.type === "subscription") {
      if (
        !isUuid(line.planId) ||
        !isUuid(line.insertVariantId) ||
        !Number.isInteger(line.coversPerShipment) ||
        line.coversPerShipment <= 0
      ) {
        issues.push({
          lineId: line.id,
          code: "INVALID_SUBSCRIPTION_CONFIG",
          message: "Invalid quarterly subscription configuration.",
        });
        continue;
      }

      const tierRes = await query<PlanTierLookupRow>(
        `
        SELECT
          sp.id AS plan_id,
          sp.name AS plan_name,
          sp.is_active AS plan_is_active,
          sp.billing_interval_months,
          sp.first_shipment_window,
          sp.allowed_covers_per_shipment,
          t.insert_variant_id,
          pv.size_label AS insert_size_label,
          pv.image_url AS insert_image_url,
          (pv.is_active AND p.is_active) AS insert_is_active,
          t.covers_per_shipment,
          t.price_cents_per_quarter,
          t.savings_percent
        FROM subscription_plans sp
        INNER JOIN subscription_plan_tiers t ON t.plan_id = sp.id
        INNER JOIN product_variants pv ON pv.id = t.insert_variant_id
        INNER JOIN products p ON p.id = pv.product_id
        WHERE sp.id = $1::uuid
          AND t.insert_variant_id = $2::uuid
          AND t.covers_per_shipment = $3
          AND p.kind = 'insert'
        LIMIT 1
        `,
        [line.planId, line.insertVariantId, line.coversPerShipment],
        client
      );

      const tier = tierRes.rows[0];
      if (
        !tier ||
        !tier.plan_is_active ||
        !tier.insert_is_active ||
        !tier.allowed_covers_per_shipment.includes(line.coversPerShipment)
      ) {
        issues.push({
          lineId: line.id,
          code: "INVALID_SUBSCRIPTION_CONFIG",
          message: "Selected subscription plan, insert size, or cover count is not available.",
        });
        continue;
      }

      const lineTotalCents = tier.price_cents_per_quarter * safeQuantity;
      subscriptionDueTodayCents += lineTotalCents;
      recurringQuarterlyCents += lineTotalCents;
      itemCount += safeQuantity;

      const coverWord = tier.covers_per_shipment === 1 ? "cover" : "covers";
      validatedLines.push({
        ...line,
        title: `${tier.plan_name} (Quarterly)`,
        subtitle: `${tier.covers_per_shipment} ${coverWord} / quarter · Fits ${tier.insert_size_label || "Insert"}`,
        imageUrl: tier.insert_image_url || "/images/season-spring.png",
        unitPriceCents: tier.price_cents_per_quarter,
        lineTotalCents,
        isRecurring: true,
        billingIntervalMonths: tier.billing_interval_months,
        availability: "in_stock",
        sizeLabel: tier.insert_size_label || undefined,
      });
    }
  }

  return {
    valid: issues.length === 0,
    lines: validatedLines,
    issues,
    summary: {
      oneTimeSubtotalCents,
      subscriptionDueTodayCents,
      dueTodayCents: oneTimeSubtotalCents + subscriptionDueTodayCents,
      recurringQuarterlyCents,
      itemCount,
    },
  };
}
