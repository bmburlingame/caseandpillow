export type SeasonSlug = "spring" | "summer" | "fall" | "winter";

export type ProductKind = "insert" | "cover";

export type AvailabilityStatus = "in_stock" | "low_stock" | "out_of_stock";

export type InsertShape = "square" | "lumbar";

export interface InsertVariant {
  id: string;
  productId: string;
  sku: string;
  name: string;
  slug: string;
  /** Human-readable dimensions, e.g., `18" × 18"`, `20" × 20"`, `14" × 22" Lumbar` */
  sizeLabel: string;
  widthInches: number;
  heightInches: number;
  shape: InsertShape;
  fillMaterial: string;
  priceCents: number;
  stockQuantity: number;
  availability: AvailabilityStatus;
  isActive: boolean;
  description: string;
  imageUrl: string;
  careInstructions: string;
}

export interface CoverVariant {
  id: string;
  productId: string;
  sku: string;
  name: string;
  colorName: string;
  colorHex: string;
  material: string;
  priceCents: number;
  stockQuantity: number;
  availability: AvailabilityStatus;
  isActive: boolean;
  imageUrl: string;
  fabricCloseUpUrl: string;
  /** Always populated from explicit cover-to-insert fit rules */
  compatibleInsertVariantIds: string[];
}

export type CompatibleInsertSummary = Pick<
  InsertVariant,
  "id" | "sku" | "name" | "sizeLabel" | "widthInches" | "heightInches" | "shape"
>;

export interface CoverProduct {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  season: SeasonSlug;
  material: string;
  closureType: string;
  careInstructions: string;
  roomImageUrl: string;
  fabricImageUrl: string;
  isActive: boolean;
  isFeatured: boolean;
  variants: CoverVariant[];
  compatibleInserts: CompatibleInsertSummary[];
  minPriceCents: number;
  maxPriceCents: number;
  availability: AvailabilityStatus;
}

export interface FitRule {
  id: string;
  coverVariantId: string;
  insertVariantId: string;
  fitNote?: string | null;
}

export interface SeasonalCollection {
  id: string;
  slug: SeasonSlug;
  name: string;
  headline: string;
  description: string;
  shipmentWindowLabel: string;
  heroImageUrl: string;
  paletteHexes: string[];
  featuredCovers: CoverProduct[];
}

export interface SubscriptionPlanTier {
  insertVariantId: string;
  insertSizeLabel: string;
  coversPerShipment: number;
  priceCentsPerQuarter: number;
  savingsPercent: number;
}

export interface SubscriptionPlan {
  id: string;
  slug: string;
  name: string;
  description: string;
  billingIntervalMonths: 3;
  isActive: boolean;
  firstShipmentWindow: string;
  nextBillingDateIso: string;
  allowedCoversPerShipment: number[];
  tiers: SubscriptionPlanTier[];
  seasonalPreviews: SeasonalCollection[];
}

export interface CoverFilterParams {
  insertVariantId?: string;
  season?: SeasonSlug;
  color?: string;
  material?: string;
  includeOutOfStock?: boolean;
}

export interface InsertsListResponse {
  inserts: InsertVariant[];
}

export interface CoversListResponse {
  covers: CoverProduct[];
  filters: CoverFilterParams;
}

export interface CoverDetailResponse {
  cover: CoverProduct;
}

export interface SeasonalCollectionsResponse {
  collections: SeasonalCollection[];
}

export interface SubscriptionPlansResponse {
  plans: SubscriptionPlan[];
}
