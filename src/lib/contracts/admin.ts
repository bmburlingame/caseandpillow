import type {
  FitRule,
  InsertShape,
  ProductKind,
  SeasonSlug,
} from "./catalog";
import type {
  DemoOrder,
  DemoSubscription,
  SubscriptionAction,
} from "./checkout";

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface AdminSession {
  authenticated: boolean;
  user: AdminUser | null;
  expiresAt?: string;
}

export interface AdminLoginRequest {
  email: string;
  password: string;
}

export interface AdminLoginResponse {
  user: AdminUser;
  expiresAt: string;
}

export interface AdminProductSummary {
  id: string;
  kind: ProductKind;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  season?: SeasonSlug | null;
  material: string;
  closureType?: string | null;
  careInstructions: string;
  roomImageUrl: string;
  fabricImageUrl: string;
  isActive: boolean;
  isFeatured: boolean;
  variantCount: number;
  totalStock: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProductInput {
  kind: ProductKind;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  season?: SeasonSlug | null;
  material: string;
  closureType?: string | null;
  careInstructions: string;
  roomImageUrl: string;
  fabricImageUrl: string;
  isActive?: boolean;
  isFeatured?: boolean;
}

export type UpdateProductInput = Partial<CreateProductInput>;

export interface CreateInsertVariantInput {
  productId: string;
  sku: string;
  name: string;
  slug: string;
  sizeLabel: string;
  widthInches: number;
  heightInches: number;
  shape: InsertShape;
  fillMaterial: string;
  priceCents: number;
  stockQuantity: number;
  isActive?: boolean;
  description?: string;
  imageUrl?: string;
  careInstructions?: string;
}

export type UpdateInsertVariantInput = Partial<
  Omit<CreateInsertVariantInput, "productId">
>;

export interface CreateCoverVariantInput {
  productId: string;
  sku: string;
  name: string;
  colorName: string;
  colorHex: string;
  material: string;
  priceCents: number;
  stockQuantity: number;
  isActive?: boolean;
  imageUrl: string;
  fabricCloseUpUrl?: string;
}

export type UpdateCoverVariantInput = Partial<
  Omit<CreateCoverVariantInput, "productId">
>;

export interface UpdateVariantInventoryInput {
  stockQuantity: number;
  isActive?: boolean;
  priceCents?: number;
}

export interface AdminFitRuleView extends FitRule {
  coverVariantSku: string;
  coverVariantName: string;
  coverProductName: string;
  insertVariantSku: string;
  insertVariantName: string;
  insertSizeLabel: string;
}

export interface CreateFitRuleInput {
  coverVariantId: string;
  insertVariantId: string;
  fitNote?: string | null;
}

export interface BulkSetFitRulesInput {
  coverVariantId: string;
  insertVariantIds: string[];
  fitNote?: string | null;
}

export interface UpdateSeasonalCollectionInput {
  name?: string;
  headline?: string;
  description?: string;
  shipmentWindowLabel?: string;
  heroImageUrl?: string;
  paletteHexes?: string[];
  featuredCoverProductIds?: string[];
}

export interface AdminOrderSummary {
  id: string;
  orderNumber: string;
  status: DemoOrder["status"];
  isDemo: true;
  customerEmail: string;
  customerName: string;
  dueTodayCents: number;
  recurringQuarterlyCents: number;
  itemCount: number;
  subscriptionCount: number;
  createdAt: string;
}

export interface AdminOrdersListResponse {
  orders: DemoOrder[];
  total: number;
}

export interface AdminSubscriptionsListResponse {
  subscriptions: DemoSubscription[];
  total: number;
}

export interface AdminUpdateSubscriptionInput {
  action: SubscriptionAction;
  note?: string;
}

export interface AdminDashboardStats {
  activeInsertVariants: number;
  activeCoverProducts: number;
  activeCoverVariants: number;
  lowStockVariantCount: number;
  outOfStockVariantCount: number;
  fitRuleCount: number;
  totalDemoOrders: number;
  activeSubscriptions: number;
  totalDemoRevenueCents: number;
  quarterlyRecurringRevenueCents: number;
}
