import type {
  AvailabilityStatus,
  CompatibleInsertSummary,
  CoverFilterParams,
  CoverProduct,
  CoverVariant,
  InsertShape,
  InsertVariant,
  SeasonalCollection,
  SeasonSlug,
  SubscriptionPlan,
  SubscriptionPlanTier,
} from "@/lib/contracts";
import { computeAvailability, query } from "./pool";

interface InsertRow {
  id: string;
  product_id: string;
  sku: string;
  variant_slug: string | null;
  product_slug: string;
  name: string;
  size_label: string | null;
  width_inches: string | number | null;
  height_inches: string | number | null;
  shape: InsertShape | null;
  variant_fill_material: string | null;
  product_fill_material: string | null;
  price_cents: number;
  stock_quantity: number;
  is_active: boolean;
  variant_description: string | null;
  product_description: string;
  image_url: string;
  product_room_image_url: string;
  variant_care_instructions: string | null;
  product_care_instructions: string;
}

export async function listInserts(options?: {
  includeInactive?: boolean;
}): Promise<InsertVariant[]> {
  const includeInactive = options?.includeInactive ?? false;
  const res = await query<InsertRow>(
    `
    SELECT
      pv.id,
      pv.product_id,
      pv.sku,
      pv.slug AS variant_slug,
      p.slug AS product_slug,
      pv.name,
      pv.size_label,
      pv.width_inches,
      pv.height_inches,
      pv.shape,
      pv.fill_material AS variant_fill_material,
      p.fill_material AS product_fill_material,
      pv.price_cents,
      pv.stock_quantity,
      (pv.is_active AND p.is_active) AS is_active,
      pv.description AS variant_description,
      p.description AS product_description,
      pv.image_url,
      p.room_image_url AS product_room_image_url,
      pv.care_instructions AS variant_care_instructions,
      p.care_instructions AS product_care_instructions
    FROM product_variants pv
    INNER JOIN products p ON p.id = pv.product_id
    WHERE p.kind = 'insert'
      AND ($1::boolean OR (p.is_active = TRUE AND pv.is_active = TRUE))
    ORDER BY pv.width_inches ASC NULLS LAST, pv.height_inches ASC NULLS LAST, pv.name ASC
    `,
    [includeInactive]
  );

  return res.rows.map((row) => ({
    id: row.id,
    productId: row.product_id,
    sku: row.sku,
    name: row.name,
    slug: row.variant_slug || row.product_slug,
    sizeLabel: row.size_label || "",
    widthInches: Number(row.width_inches ?? 0),
    heightInches: Number(row.height_inches ?? 0),
    shape: row.shape || "square",
    fillMaterial: row.variant_fill_material || row.product_fill_material || "",
    priceCents: row.price_cents,
    stockQuantity: row.stock_quantity,
    availability: computeAvailability(row.stock_quantity),
    isActive: row.is_active,
    description: row.variant_description || row.product_description || "",
    imageUrl: row.image_url || row.product_room_image_url || "",
    careInstructions: row.variant_care_instructions || row.product_care_instructions || "",
  }));
}

interface CoverProductRow {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  season_slug: SeasonSlug;
  material: string;
  closure_type: string | null;
  care_instructions: string;
  room_image_url: string;
  fabric_image_url: string;
  is_active: boolean;
  is_featured: boolean;
}

interface CoverVariantRow {
  id: string;
  product_id: string;
  sku: string;
  name: string;
  color_name: string | null;
  color_hex: string | null;
  material: string;
  price_cents: number;
  stock_quantity: number;
  is_active: boolean;
  image_url: string;
  fabric_closeup_url: string;
}

interface FitRuleJoinRow {
  cover_variant_id: string;
  insert_variant_id: string;
  insert_sku: string;
  insert_name: string;
  insert_size_label: string | null;
  insert_width_inches: string | number | null;
  insert_height_inches: string | number | null;
  insert_shape: InsertShape | null;
}

function aggregateProductAvailability(variants: CoverVariant[]): AvailabilityStatus {
  if (variants.length === 0) return "out_of_stock";
  if (variants.some((v) => v.availability === "in_stock")) return "in_stock";
  if (variants.some((v) => v.availability === "low_stock")) return "low_stock";
  return "out_of_stock";
}

async function hydrateCoverProducts(
  productRows: CoverProductRow[],
  filters?: CoverFilterParams
): Promise<CoverProduct[]> {
  if (productRows.length === 0) return [];

  const productIds = productRows.map((p) => p.id);

  // Build variant query; insertVariantId filter MUST join/check variant_fit_rules explicitly!
  const variantParams: unknown[] = [productIds];
  const whereClauses: string[] = [
    "pv.product_id = ANY($1::uuid[])",
    "pv.is_active = TRUE",
  ];

  if (filters?.insertVariantId) {
    variantParams.push(filters.insertVariantId);
    const idx = variantParams.length;
    whereClauses.push(
      `EXISTS (
        SELECT 1
        FROM variant_fit_rules vfr
        INNER JOIN product_variants ins ON ins.id = vfr.insert_variant_id
        INNER JOIN products insp ON insp.id = ins.product_id
        WHERE vfr.cover_variant_id = pv.id
          AND vfr.insert_variant_id = $${idx}::uuid
          AND insp.kind = 'insert'
      )`
    );
  }

  if (filters?.color) {
    variantParams.push(`%${filters.color.trim()}%`);
    const idx = variantParams.length;
    whereClauses.push(`COALESCE(pv.color_name, '') ILIKE $${idx}`);
  }

  if (filters?.material) {
    variantParams.push(`%${filters.material.trim()}%`);
    const idx = variantParams.length;
    whereClauses.push(
      `(pv.material ILIKE $${idx} OR EXISTS (SELECT 1 FROM products p2 WHERE p2.id = pv.product_id AND p2.material ILIKE $${idx}))`
    );
  }

  if (filters?.includeOutOfStock === false) {
    whereClauses.push("pv.stock_quantity > 0");
  }

  const variantsRes = await query<CoverVariantRow>(
    `
    SELECT
      pv.id,
      pv.product_id,
      pv.sku,
      pv.name,
      pv.color_name,
      pv.color_hex,
      pv.material,
      pv.price_cents,
      pv.stock_quantity,
      pv.is_active,
      pv.image_url,
      pv.fabric_closeup_url
    FROM product_variants pv
    WHERE ${whereClauses.join(" AND ")}
    ORDER BY pv.price_cents ASC, pv.name ASC
    `,
    variantParams
  );

  const variantIds = variantsRes.rows.map((v) => v.id);
  const fitRulesByCoverVariant = new Map<string, CompatibleInsertSummary[]>();

  if (variantIds.length > 0) {
    const fitRes = await query<FitRuleJoinRow>(
      `
      SELECT
        vfr.cover_variant_id,
        ins.id AS insert_variant_id,
        ins.sku AS insert_sku,
        ins.name AS insert_name,
        ins.size_label AS insert_size_label,
        ins.width_inches AS insert_width_inches,
        ins.height_inches AS insert_height_inches,
        ins.shape AS insert_shape
      FROM variant_fit_rules vfr
      INNER JOIN product_variants ins ON ins.id = vfr.insert_variant_id
      INNER JOIN products insp ON insp.id = ins.product_id
      WHERE vfr.cover_variant_id = ANY($1::uuid[])
        AND insp.kind = 'insert'
      ORDER BY ins.width_inches ASC NULLS LAST, ins.name ASC
      `,
      [variantIds]
    );

    for (const row of fitRes.rows) {
      const list = fitRulesByCoverVariant.get(row.cover_variant_id) ?? [];
      list.push({
        id: row.insert_variant_id,
        sku: row.insert_sku,
        name: row.insert_name,
        sizeLabel: row.insert_size_label || "",
        widthInches: Number(row.insert_width_inches ?? 0),
        heightInches: Number(row.insert_height_inches ?? 0),
        shape: row.insert_shape || "square",
      });
      fitRulesByCoverVariant.set(row.cover_variant_id, list);
    }
  }

  const variantsByProduct = new Map<string, CoverVariant[]>();
  const insertsByProduct = new Map<string, Map<string, CompatibleInsertSummary>>();

  for (const v of variantsRes.rows) {
    const compatInserts = fitRulesByCoverVariant.get(v.id) ?? [];
    const mapped: CoverVariant = {
      id: v.id,
      productId: v.product_id,
      sku: v.sku,
      name: v.name,
      colorName: v.color_name || "",
      colorHex: v.color_hex || "#DDD3C2",
      material: v.material,
      priceCents: v.price_cents,
      stockQuantity: v.stock_quantity,
      availability: computeAvailability(v.stock_quantity),
      isActive: v.is_active,
      imageUrl: v.image_url,
      fabricCloseUpUrl: v.fabric_closeup_url,
      compatibleInsertVariantIds: compatInserts.map((ins) => ins.id),
    };

    const existing = variantsByProduct.get(v.product_id) ?? [];
    existing.push(mapped);
    variantsByProduct.set(v.product_id, existing);

    const prodInsertMap = insertsByProduct.get(v.product_id) ?? new Map();
    for (const ins of compatInserts) {
      prodInsertMap.set(ins.id, ins);
    }
    insertsByProduct.set(v.product_id, prodInsertMap);
  }

  const result: CoverProduct[] = [];
  for (const p of productRows) {
    const variants = variantsByProduct.get(p.id) ?? [];
    if (variants.length === 0) continue;

    const prices = variants.map((v) => v.priceCents);
    const compatibleInserts = Array.from(
      (insertsByProduct.get(p.id) ?? new Map()).values()
    );

    result.push({
      id: p.id,
      slug: p.slug,
      name: p.name,
      subtitle: p.subtitle,
      description: p.description,
      season: p.season_slug,
      material: p.material,
      closureType: p.closure_type || "Concealed Zipper",
      careInstructions: p.care_instructions,
      roomImageUrl: p.room_image_url,
      fabricImageUrl: p.fabric_image_url,
      isActive: p.is_active,
      isFeatured: p.is_featured,
      variants,
      compatibleInserts,
      minPriceCents: Math.min(...prices),
      maxPriceCents: Math.max(...prices),
      availability: aggregateProductAvailability(variants),
    });
  }

  return result;
}

export async function listCovers(filters?: CoverFilterParams): Promise<CoverProduct[]> {
  const params: unknown[] = [];
  const clauses: string[] = ["p.kind = 'cover'", "p.is_active = TRUE"];

  if (filters?.season) {
    params.push(filters.season);
    clauses.push(`p.season_slug = $${params.length}`);
  }

  const productsRes = await query<CoverProductRow>(
    `
    SELECT
      p.id,
      p.slug,
      p.name,
      p.subtitle,
      p.description,
      p.season_slug,
      p.material,
      p.closure_type,
      p.care_instructions,
      p.room_image_url,
      p.fabric_image_url,
      p.is_active,
      p.is_featured
    FROM products p
    LEFT JOIN seasons s ON s.slug = p.season_slug
    WHERE ${clauses.join(" AND ")}
    ORDER BY s.display_order ASC NULLS LAST, p.is_featured DESC, p.name ASC
    `,
    params
  );

  return hydrateCoverProducts(productsRes.rows, filters);
}

export async function getCoverBySlug(slug: string): Promise<CoverProduct | null> {
  const productsRes = await query<CoverProductRow>(
    `
    SELECT
      p.id,
      p.slug,
      p.name,
      p.subtitle,
      p.description,
      p.season_slug,
      p.material,
      p.closure_type,
      p.care_instructions,
      p.room_image_url,
      p.fabric_image_url,
      p.is_active,
      p.is_featured
    FROM products p
    WHERE p.kind = 'cover' AND p.slug = $1 AND p.is_active = TRUE
    LIMIT 1
    `,
    [slug]
  );

  const hydrated = await hydrateCoverProducts(productsRes.rows);
  return hydrated[0] ?? null;
}

interface SeasonRow {
  id: string;
  slug: SeasonSlug;
  name: string;
  headline: string;
  description: string;
  shipment_window_label: string;
  hero_image_url: string;
  palette_hexes: string[];
  display_order: number;
}

export async function listSeasonalCollections(): Promise<SeasonalCollection[]> {
  const [seasonsRes, allCovers] = await Promise.all([
    query<SeasonRow>(
      `
      SELECT
        id, slug, name, headline, description, shipment_window_label,
        hero_image_url, palette_hexes, display_order
      FROM seasons
      ORDER BY display_order ASC, name ASC
      `
    ),
    listCovers(),
  ]);

  const coversBySeason = new Map<SeasonSlug, CoverProduct[]>();
  for (const cover of allCovers) {
    const list = coversBySeason.get(cover.season) ?? [];
    list.push(cover);
    coversBySeason.set(cover.season, list);
  }

  return seasonsRes.rows.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.name,
    headline: s.headline,
    description: s.description,
    shipmentWindowLabel: s.shipment_window_label,
    heroImageUrl: s.hero_image_url,
    paletteHexes: s.palette_hexes || [],
    featuredCovers: coversBySeason.get(s.slug) ?? [],
  }));
}

interface PlanRow {
  id: string;
  slug: string;
  name: string;
  description: string;
  billing_interval_months: number;
  is_active: boolean;
  first_shipment_window: string;
  next_billing_date: Date;
  allowed_covers_per_shipment: number[];
}

interface TierRow {
  plan_id: string;
  insert_variant_id: string;
  insert_size_label: string | null;
  covers_per_shipment: number;
  price_cents_per_quarter: number;
  savings_percent: number;
}

export async function listSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  const [plansRes, tiersRes, seasonalPreviews] = await Promise.all([
    query<PlanRow>(
      `
      SELECT
        id, slug, name, description, billing_interval_months, is_active,
        first_shipment_window, next_billing_date, allowed_covers_per_shipment
      FROM subscription_plans
      WHERE is_active = TRUE
      ORDER BY created_at ASC
      `
    ),
    query<TierRow>(
      `
      SELECT
        t.plan_id,
        t.insert_variant_id,
        pv.size_label AS insert_size_label,
        t.covers_per_shipment,
        t.price_cents_per_quarter,
        t.savings_percent
      FROM subscription_plan_tiers t
      INNER JOIN product_variants pv ON pv.id = t.insert_variant_id
      INNER JOIN products p ON p.id = pv.product_id
      WHERE p.kind = 'insert' AND p.is_active = TRUE AND pv.is_active = TRUE
      ORDER BY pv.width_inches ASC NULLS LAST, t.covers_per_shipment ASC
      `
    ),
    listSeasonalCollections(),
  ]);

  const tiersByPlan = new Map<string, SubscriptionPlanTier[]>();
  for (const row of tiersRes.rows) {
    const list = tiersByPlan.get(row.plan_id) ?? [];
    list.push({
      insertVariantId: row.insert_variant_id,
      insertSizeLabel: row.insert_size_label || "",
      coversPerShipment: row.covers_per_shipment,
      priceCentsPerQuarter: row.price_cents_per_quarter,
      savingsPercent: row.savings_percent,
    });
    tiersByPlan.set(row.plan_id, list);
  }

  return plansRes.rows.map((p) => ({
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    billingIntervalMonths: 3,
    isActive: p.is_active,
    firstShipmentWindow: p.first_shipment_window,
    nextBillingDateIso: p.next_billing_date.toISOString(),
    allowedCoversPerShipment: p.allowed_covers_per_shipment || [1, 2, 4],
    tiers: tiersByPlan.get(p.id) ?? [],
    seasonalPreviews,
  }));
}
