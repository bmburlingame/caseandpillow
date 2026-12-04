import type {
  AdminDashboardStats,
  AdminFitRuleView,
  AdminProductSummary,
  CreateProductInput,
  InsertShape,
  ProductKind,
  SeasonalCollection,
  SeasonSlug,
  UpdateProductInput,
  UpdateSeasonalCollectionInput,
} from "@/lib/contracts";
import { listSeasonalCollections } from "./catalog";
import { query, withTransaction } from "./pool";

export interface AdminVariantRecord {
  id: string;
  productId: string;
  productName: string;
  productKind: ProductKind;
  productSlug: string;
  sku: string;
  slug: string | null;
  name: string;
  sizeLabel: string | null;
  widthInches: number | null;
  heightInches: number | null;
  shape: InsertShape | null;
  colorName: string | null;
  colorHex: string | null;
  material: string;
  fillMaterial: string | null;
  priceCents: number;
  stockQuantity: number;
  isActive: boolean;
  imageUrl: string;
  fabricCloseUpUrl: string;
  createdAt: string;
  updatedAt: string;
}

export async function getAdminDashboardStats(): Promise<AdminDashboardStats> {
  const [variantsRes, productsRes, fitRes, ordersRes, subsRes] = await Promise.all([
    query<{
      active_inserts: string;
      active_covers: string;
      low_stock: string;
      out_of_stock: string;
    }>(`
      SELECT
        COUNT(*) FILTER (WHERE p.kind = 'insert' AND p.is_active AND pv.is_active)::text AS active_inserts,
        COUNT(*) FILTER (WHERE p.kind = 'cover' AND p.is_active AND pv.is_active)::text AS active_covers,
        COUNT(*) FILTER (WHERE pv.is_active AND pv.stock_quantity > 0 AND pv.stock_quantity <= 5)::text AS low_stock,
        COUNT(*) FILTER (WHERE pv.is_active AND pv.stock_quantity = 0)::text AS out_of_stock
      FROM product_variants pv
      INNER JOIN products p ON p.id = pv.product_id
    `),
    query<{ active_cover_products: string }>(`
      SELECT COUNT(*) FILTER (WHERE kind = 'cover' AND is_active)::text AS active_cover_products
      FROM products
    `),
    query<{ count: string }>(`SELECT COUNT(*)::text AS count FROM variant_fit_rules`),
    query<{ total_orders: string; total_revenue: string }>(`
      SELECT
        COUNT(*)::text AS total_orders,
        COALESCE(SUM(due_today_cents), 0)::text AS total_revenue
      FROM orders
    `),
    query<{ active_subs: string; qrr: string }>(`
      SELECT
        COUNT(*) FILTER (WHERE status = 'active')::text AS active_subs,
        COALESCE(SUM(price_cents_per_quarter) FILTER (WHERE status = 'active'), 0)::text AS qrr
      FROM subscriptions
    `),
  ]);

  const v = variantsRes.rows[0];
  return {
    activeInsertVariants: Number(v?.active_inserts ?? 0),
    activeCoverProducts: Number(productsRes.rows[0]?.active_cover_products ?? 0),
    activeCoverVariants: Number(v?.active_covers ?? 0),
    lowStockVariantCount: Number(v?.low_stock ?? 0),
    outOfStockVariantCount: Number(v?.out_of_stock ?? 0),
    fitRuleCount: Number(fitRes.rows[0]?.count ?? 0),
    totalDemoOrders: Number(ordersRes.rows[0]?.total_orders ?? 0),
    activeSubscriptions: Number(subsRes.rows[0]?.active_subs ?? 0),
    totalDemoRevenueCents: Number(ordersRes.rows[0]?.total_revenue ?? 0),
    quarterlyRecurringRevenueCents: Number(subsRes.rows[0]?.qrr ?? 0),
  };
}

interface AdminProductRow {
  id: string;
  kind: ProductKind;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  season_slug: SeasonSlug | null;
  material: string;
  closure_type: string | null;
  care_instructions: string;
  room_image_url: string;
  fabric_image_url: string;
  is_active: boolean;
  is_featured: boolean;
  variant_count: string;
  total_stock: string;
  created_at: Date;
  updated_at: Date;
}

function mapAdminProductRow(r: AdminProductRow): AdminProductSummary {
  return {
    id: r.id,
    kind: r.kind,
    slug: r.slug,
    name: r.name,
    subtitle: r.subtitle,
    description: r.description,
    season: r.season_slug,
    material: r.material,
    closureType: r.closure_type,
    careInstructions: r.care_instructions,
    roomImageUrl: r.room_image_url,
    fabricImageUrl: r.fabric_image_url,
    isActive: r.is_active,
    isFeatured: r.is_featured,
    variantCount: Number(r.variant_count ?? 0),
    totalStock: Number(r.total_stock ?? 0),
    createdAt: r.created_at.toISOString(),
    updatedAt: r.updated_at.toISOString(),
  };
}

export async function listAdminProducts(): Promise<AdminProductSummary[]> {
  const res = await query<AdminProductRow>(`
    SELECT
      p.id,
      p.kind,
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
      p.is_featured,
      COUNT(pv.id)::text AS variant_count,
      COALESCE(SUM(pv.stock_quantity), 0)::text AS total_stock,
      p.created_at,
      p.updated_at
    FROM products p
    LEFT JOIN product_variants pv ON pv.product_id = p.id
    GROUP BY p.id
    ORDER BY p.kind ASC, p.season_slug ASC NULLS FIRST, p.name ASC
  `);
  return res.rows.map(mapAdminProductRow);
}

export async function createAdminProduct(
  input: CreateProductInput
): Promise<AdminProductSummary> {
  const res = await query<AdminProductRow>(
    `
    INSERT INTO products (
      kind, slug, name, subtitle, description, season_slug,
      material, closure_type, care_instructions, room_image_url,
      fabric_image_url, is_active, is_featured
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
    RETURNING
      id, kind, slug, name, subtitle, description, season_slug,
      material, closure_type, care_instructions, room_image_url,
      fabric_image_url, is_active, is_featured,
      '0'::text AS variant_count, '0'::text AS total_stock,
      created_at, updated_at
    `,
    [
      input.kind,
      input.slug.trim(),
      input.name.trim(),
      input.subtitle.trim(),
      input.description.trim(),
      input.kind === "cover" ? input.season ?? null : null,
      input.material.trim(),
      input.closureType?.trim() || null,
      input.careInstructions.trim(),
      input.roomImageUrl.trim(),
      input.fabricImageUrl.trim(),
      input.isActive ?? true,
      input.isFeatured ?? false,
    ]
  );
  return mapAdminProductRow(res.rows[0]);
}

export async function updateAdminProduct(
  id: string,
  input: UpdateProductInput
): Promise<AdminProductSummary | null> {
  const fields: string[] = [];
  const params: unknown[] = [id];

  const pushField = (column: string, value: unknown) => {
    params.push(value);
    fields.push(`${column} = $${params.length}`);
  };

  if (input.kind !== undefined) pushField("kind", input.kind);
  if (input.slug !== undefined) pushField("slug", input.slug.trim());
  if (input.name !== undefined) pushField("name", input.name.trim());
  if (input.subtitle !== undefined) pushField("subtitle", input.subtitle.trim());
  if (input.description !== undefined) pushField("description", input.description.trim());
  if (input.season !== undefined) pushField("season_slug", input.season);
  if (input.material !== undefined) pushField("material", input.material.trim());
  if (input.closureType !== undefined) pushField("closure_type", input.closureType);
  if (input.careInstructions !== undefined)
    pushField("care_instructions", input.careInstructions.trim());
  if (input.roomImageUrl !== undefined) pushField("room_image_url", input.roomImageUrl.trim());
  if (input.fabricImageUrl !== undefined)
    pushField("fabric_image_url", input.fabricImageUrl.trim());
  if (input.isActive !== undefined) pushField("is_active", input.isActive);
  if (input.isFeatured !== undefined) pushField("is_featured", input.isFeatured);

  if (fields.length > 0) {
    fields.push("updated_at = NOW()");
    const upd = await query(
      `UPDATE products SET ${fields.join(", ")} WHERE id = $1::uuid RETURNING id`,
      params
    );
    if (upd.rows.length === 0) return null;
  }

  const res = await query<AdminProductRow>(
    `
    SELECT
      p.id, p.kind, p.slug, p.name, p.subtitle, p.description, p.season_slug,
      p.material, p.closure_type, p.care_instructions, p.room_image_url,
      p.fabric_image_url, p.is_active, p.is_featured,
      COUNT(pv.id)::text AS variant_count,
      COALESCE(SUM(pv.stock_quantity), 0)::text AS total_stock,
      p.created_at, p.updated_at
    FROM products p
    LEFT JOIN product_variants pv ON pv.product_id = p.id
    WHERE p.id = $1::uuid
    GROUP BY p.id
    `,
    [id]
  );

  return res.rows[0] ? mapAdminProductRow(res.rows[0]) : null;
}

export async function deleteAdminProduct(id: string): Promise<boolean> {
  const res = await query(`DELETE FROM products WHERE id = $1::uuid RETURNING id`, [id]);
  return res.rows.length > 0;
}

interface AdminVariantRow {
  id: string;
  product_id: string;
  product_name: string;
  product_kind: ProductKind;
  product_slug: string;
  sku: string;
  slug: string | null;
  name: string;
  size_label: string | null;
  width_inches: string | number | null;
  height_inches: string | number | null;
  shape: InsertShape | null;
  color_name: string | null;
  color_hex: string | null;
  material: string;
  fill_material: string | null;
  price_cents: number;
  stock_quantity: number;
  is_active: boolean;
  image_url: string;
  fabric_closeup_url: string;
  created_at: Date;
  updated_at: Date;
}

function mapAdminVariantRow(r: AdminVariantRow): AdminVariantRecord {
  return {
    id: r.id,
    productId: r.product_id,
    productName: r.product_name,
    productKind: r.product_kind,
    productSlug: r.product_slug,
    sku: r.sku,
    slug: r.slug,
    name: r.name,
    sizeLabel: r.size_label,
    widthInches: r.width_inches !== null ? Number(r.width_inches) : null,
    heightInches: r.height_inches !== null ? Number(r.height_inches) : null,
    shape: r.shape,
    colorName: r.color_name,
    colorHex: r.color_hex,
    material: r.material,
    fillMaterial: r.fill_material,
    priceCents: r.price_cents,
    stockQuantity: r.stock_quantity,
    isActive: r.is_active,
    imageUrl: r.image_url,
    fabricCloseUpUrl: r.fabric_closeup_url,
    createdAt: r.created_at.toISOString(),
    updatedAt: r.updated_at.toISOString(),
  };
}

export async function listAdminVariants(
  productId?: string
): Promise<AdminVariantRecord[]> {
  const params: unknown[] = [];
  const where = productId ? `WHERE pv.product_id = $1::uuid` : "";
  if (productId) params.push(productId);

  const res = await query<AdminVariantRow>(
    `
    SELECT
      pv.id,
      pv.product_id,
      p.name AS product_name,
      p.kind AS product_kind,
      p.slug AS product_slug,
      pv.sku,
      pv.slug,
      pv.name,
      pv.size_label,
      pv.width_inches,
      pv.height_inches,
      pv.shape,
      pv.color_name,
      pv.color_hex,
      pv.material,
      pv.fill_material,
      pv.price_cents,
      pv.stock_quantity,
      pv.is_active,
      pv.image_url,
      pv.fabric_closeup_url,
      pv.created_at,
      pv.updated_at
    FROM product_variants pv
    INNER JOIN products p ON p.id = pv.product_id
    ${where}
    ORDER BY p.kind ASC, p.name ASC, pv.sku ASC
    `,
    params
  );

  return res.rows.map(mapAdminVariantRow);
}

export interface CreateAdminVariantPayload {
  productId: string;
  sku: string;
  slug?: string | null;
  name: string;
  sizeLabel?: string | null;
  widthInches?: number | null;
  heightInches?: number | null;
  shape?: InsertShape | null;
  colorName?: string | null;
  colorHex?: string | null;
  material?: string;
  fillMaterial?: string | null;
  description?: string | null;
  careInstructions?: string | null;
  priceCents: number;
  stockQuantity: number;
  isActive?: boolean;
  imageUrl?: string;
  fabricCloseUpUrl?: string;
}

export async function createAdminVariant(
  input: CreateAdminVariantPayload
): Promise<AdminVariantRecord> {
  const ins = await query<{ id: string }>(
    `
    INSERT INTO product_variants (
      product_id, sku, slug, name, size_label, width_inches, height_inches,
      shape, color_name, color_hex, material, fill_material, description,
      care_instructions, price_cents, stock_quantity, is_active,
      image_url, fabric_closeup_url
    )
    VALUES (
      $1::uuid, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
      $14, $15, $16, $17, $18, $19
    )
    RETURNING id
    `,
    [
      input.productId,
      input.sku.trim().toUpperCase(),
      input.slug?.trim() || null,
      input.name.trim(),
      input.sizeLabel?.trim() || null,
      input.widthInches ?? null,
      input.heightInches ?? null,
      input.shape ?? null,
      input.colorName?.trim() || null,
      input.colorHex?.trim() || null,
      input.material?.trim() || "",
      input.fillMaterial?.trim() || null,
      input.description?.trim() || null,
      input.careInstructions?.trim() || null,
      input.priceCents,
      input.stockQuantity,
      input.isActive ?? true,
      input.imageUrl?.trim() || "",
      input.fabricCloseUpUrl?.trim() || "",
    ]
  );

  const list = await query<AdminVariantRow>(
    `
    SELECT
      pv.id, pv.product_id, p.name AS product_name, p.kind AS product_kind,
      p.slug AS product_slug, pv.sku, pv.slug, pv.name, pv.size_label,
      pv.width_inches, pv.height_inches, pv.shape, pv.color_name, pv.color_hex,
      pv.material, pv.fill_material, pv.price_cents, pv.stock_quantity,
      pv.is_active, pv.image_url, pv.fabric_closeup_url, pv.created_at, pv.updated_at
    FROM product_variants pv
    INNER JOIN products p ON p.id = pv.product_id
    WHERE pv.id = $1::uuid
    `,
    [ins.rows[0].id]
  );

  return mapAdminVariantRow(list.rows[0]);
}

export type UpdateAdminVariantPayload = Partial<
  Omit<CreateAdminVariantPayload, "productId">
>;

export async function updateAdminVariant(
  id: string,
  input: UpdateAdminVariantPayload
): Promise<AdminVariantRecord | null> {
  const fields: string[] = [];
  const params: unknown[] = [id];

  const pushField = (column: string, value: unknown) => {
    params.push(value);
    fields.push(`${column} = $${params.length}`);
  };

  if (input.sku !== undefined) pushField("sku", input.sku.trim().toUpperCase());
  if (input.slug !== undefined) pushField("slug", input.slug ? input.slug.trim() : null);
  if (input.name !== undefined) pushField("name", input.name.trim());
  if (input.sizeLabel !== undefined) pushField("size_label", input.sizeLabel);
  if (input.widthInches !== undefined) pushField("width_inches", input.widthInches);
  if (input.heightInches !== undefined) pushField("height_inches", input.heightInches);
  if (input.shape !== undefined) pushField("shape", input.shape);
  if (input.colorName !== undefined) pushField("color_name", input.colorName);
  if (input.colorHex !== undefined) pushField("color_hex", input.colorHex);
  if (input.material !== undefined) pushField("material", input.material.trim());
  if (input.fillMaterial !== undefined) pushField("fill_material", input.fillMaterial);
  if (input.description !== undefined) pushField("description", input.description);
  if (input.careInstructions !== undefined)
    pushField("care_instructions", input.careInstructions);
  if (input.priceCents !== undefined) pushField("price_cents", input.priceCents);
  if (input.stockQuantity !== undefined) pushField("stock_quantity", input.stockQuantity);
  if (input.isActive !== undefined) pushField("is_active", input.isActive);
  if (input.imageUrl !== undefined) pushField("image_url", input.imageUrl.trim());
  if (input.fabricCloseUpUrl !== undefined)
    pushField("fabric_closeup_url", input.fabricCloseUpUrl.trim());

  if (fields.length > 0) {
    fields.push("updated_at = NOW()");
    const upd = await query(
      `UPDATE product_variants SET ${fields.join(", ")} WHERE id = $1::uuid RETURNING id`,
      params
    );
    if (upd.rows.length === 0) return null;
  }

  const res = await query<AdminVariantRow>(
    `
    SELECT
      pv.id, pv.product_id, p.name AS product_name, p.kind AS product_kind,
      p.slug AS product_slug, pv.sku, pv.slug, pv.name, pv.size_label,
      pv.width_inches, pv.height_inches, pv.shape, pv.color_name, pv.color_hex,
      pv.material, pv.fill_material, pv.price_cents, pv.stock_quantity,
      pv.is_active, pv.image_url, pv.fabric_closeup_url, pv.created_at, pv.updated_at
    FROM product_variants pv
    INNER JOIN products p ON p.id = pv.product_id
    WHERE pv.id = $1::uuid
    `,
    [id]
  );

  return res.rows[0] ? mapAdminVariantRow(res.rows[0]) : null;
}

export async function deleteAdminVariant(id: string): Promise<boolean> {
  const res = await query(`DELETE FROM product_variants WHERE id = $1::uuid RETURNING id`, [
    id,
  ]);
  return res.rows.length > 0;
}

interface FitRuleViewRow {
  id: string;
  cover_variant_id: string;
  insert_variant_id: string;
  fit_note: string | null;
  cover_variant_sku: string;
  cover_variant_name: string;
  cover_product_name: string;
  insert_variant_sku: string;
  insert_variant_name: string;
  insert_size_label: string | null;
}

export async function listAdminFitRules(): Promise<AdminFitRuleView[]> {
  const res = await query<FitRuleViewRow>(`
    SELECT
      vfr.id,
      vfr.cover_variant_id,
      vfr.insert_variant_id,
      vfr.fit_note,
      cv.sku AS cover_variant_sku,
      cv.name AS cover_variant_name,
      cp.name AS cover_product_name,
      iv.sku AS insert_variant_sku,
      iv.name AS insert_variant_name,
      iv.size_label AS insert_size_label
    FROM variant_fit_rules vfr
    INNER JOIN product_variants cv ON cv.id = vfr.cover_variant_id
    INNER JOIN products cp ON cp.id = cv.product_id
    INNER JOIN product_variants iv ON iv.id = vfr.insert_variant_id
    INNER JOIN products ip ON ip.id = iv.product_id
    ORDER BY cp.name ASC, cv.sku ASC, iv.width_inches ASC NULLS LAST
  `);

  return res.rows.map((r) => ({
    id: r.id,
    coverVariantId: r.cover_variant_id,
    insertVariantId: r.insert_variant_id,
    fitNote: r.fit_note,
    coverVariantSku: r.cover_variant_sku,
    coverVariantName: r.cover_variant_name,
    coverProductName: r.cover_product_name,
    insertVariantSku: r.insert_variant_sku,
    insertVariantName: r.insert_variant_name,
    insertSizeLabel: r.insert_size_label || "",
  }));
}

export async function setCoverVariantFitRules(
  coverVariantId: string,
  insertVariantIds: string[],
  fitNote?: string | null
): Promise<AdminFitRuleView[]> {
  await withTransaction(async (client) => {
    // Verify cover variant belongs to a cover product
    const coverCheck = await query<{ kind: ProductKind }>(
      `
      SELECT p.kind
      FROM product_variants pv
      INNER JOIN products p ON p.id = pv.product_id
      WHERE pv.id = $1::uuid
      `,
      [coverVariantId],
      client
    );
    if (coverCheck.rows[0]?.kind !== "cover") {
      throw new Error("Target coverVariantId must reference a cover variant.");
    }

    const uniqueInsertIds = Array.from(new Set(insertVariantIds));
    if (uniqueInsertIds.length > 0) {
      const insertCheck = await query<{ id: string }>(
        `
        SELECT pv.id
        FROM product_variants pv
        INNER JOIN products p ON p.id = pv.product_id
        WHERE pv.id = ANY($1::uuid[]) AND p.kind = 'insert'
        `,
        [uniqueInsertIds],
        client
      );
      if (insertCheck.rows.length !== uniqueInsertIds.length) {
        throw new Error("All insertVariantIds must reference valid insert variants.");
      }
    }

    await query(
      `DELETE FROM variant_fit_rules WHERE cover_variant_id = $1::uuid`,
      [coverVariantId],
      client
    );

    for (const insertVariantId of uniqueInsertIds) {
      await query(
        `
        INSERT INTO variant_fit_rules (cover_variant_id, insert_variant_id, fit_note)
        VALUES ($1::uuid, $2::uuid, $3)
        ON CONFLICT (cover_variant_id, insert_variant_id) DO UPDATE SET fit_note = EXCLUDED.fit_note
        `,
        [coverVariantId, insertVariantId, fitNote ?? null],
        client
      );
    }
  });

  return listAdminFitRules();
}

export async function toggleSingleFitRule(
  coverVariantId: string,
  insertVariantId: string,
  enabled: boolean,
  fitNote?: string | null
): Promise<AdminFitRuleView[]> {
  if (enabled) {
    const checkRes = await query<{ id: string; kind: ProductKind }>(
      `
      SELECT pv.id, p.kind
      FROM product_variants pv
      INNER JOIN products p ON p.id = pv.product_id
      WHERE pv.id IN ($1::uuid, $2::uuid)
      `,
      [coverVariantId, insertVariantId]
    );
    const coverRow = checkRes.rows.find((r) => r.id === coverVariantId);
    const insertRow = checkRes.rows.find((r) => r.id === insertVariantId);
    if (coverRow?.kind !== "cover" || insertRow?.kind !== "insert") {
      throw new Error("Fit rule must pair a valid cover variant with a valid insert variant.");
    }

    await query(
      `
      INSERT INTO variant_fit_rules (cover_variant_id, insert_variant_id, fit_note)
      VALUES ($1::uuid, $2::uuid, $3)
      ON CONFLICT (cover_variant_id, insert_variant_id) DO UPDATE SET
        fit_note = COALESCE(EXCLUDED.fit_note, variant_fit_rules.fit_note)
      `,
      [coverVariantId, insertVariantId, fitNote ?? null]
    );
  } else {
    await query(
      `DELETE FROM variant_fit_rules WHERE cover_variant_id = $1::uuid AND insert_variant_id = $2::uuid`,
      [coverVariantId, insertVariantId]
    );
  }

  return listAdminFitRules();
}

export async function updateAdminSeason(
  id: string,
  input: UpdateSeasonalCollectionInput
): Promise<SeasonalCollection | null> {
  const fields: string[] = [];
  const params: unknown[] = [id];

  const pushField = (column: string, value: unknown) => {
    params.push(value);
    fields.push(`${column} = $${params.length}`);
  };

  if (input.name !== undefined) pushField("name", input.name.trim());
  if (input.headline !== undefined) pushField("headline", input.headline.trim());
  if (input.description !== undefined) pushField("description", input.description.trim());
  if (input.shipmentWindowLabel !== undefined)
    pushField("shipment_window_label", input.shipmentWindowLabel.trim());
  if (input.heroImageUrl !== undefined) pushField("hero_image_url", input.heroImageUrl.trim());
  if (input.paletteHexes !== undefined) pushField("palette_hexes", input.paletteHexes);

  if (fields.length > 0) {
    fields.push("updated_at = NOW()");
    const res = await query<{ slug: SeasonSlug }>(
      `UPDATE seasons SET ${fields.join(", ")} WHERE id = $1::uuid RETURNING slug`,
      params
    );
    if (res.rows.length === 0) return null;
  }

  const all = await listSeasonalCollections();
  return all.find((s) => s.id === id) ?? null;
}
