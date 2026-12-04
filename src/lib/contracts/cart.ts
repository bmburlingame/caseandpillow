import type { AvailabilityStatus } from "./catalog";

export type CartLineType = "insert" | "cover" | "subscription";

export interface CartLineInsert {
  id: string;
  type: "insert";
  variantId: string;
  quantity: number;
}

export interface CartLineCover {
  id: string;
  type: "cover";
  variantId: string;
  quantity: number;
  /**
   * Optional paired insert variant ID (set when added via Starter Set or a size-filtered
   * Cover Shop view) so the backend can enforce explicit cover-to-insert fit rules.
   */
  pairedInsertVariantId?: string;
}

export interface CartLineSubscription {
  id: string;
  type: "subscription";
  planId: string;
  insertVariantId: string;
  coversPerShipment: number;
  quantity: number;
}

export type CartLine = CartLineInsert | CartLineCover | CartLineSubscription;

export type CartValidationIssueCode =
  | "OUT_OF_STOCK"
  | "INSUFFICIENT_STOCK"
  | "INCOMPATIBLE_FIT"
  | "UNAVAILABLE_VARIANT"
  | "INVALID_QUANTITY"
  | "INVALID_SUBSCRIPTION_CONFIG"
  | "PRICE_CHANGED";

export interface CartValidationIssue {
  lineId: string;
  code: CartValidationIssueCode;
  message: string;
}

export interface ValidatedCartLineMeta {
  title: string;
  subtitle: string;
  imageUrl: string;
  unitPriceCents: number;
  lineTotalCents: number;
  isRecurring: boolean;
  billingIntervalMonths?: number;
  availability: AvailabilityStatus;
  availableStock?: number;
  sizeLabel?: string;
  colorName?: string;
  material?: string;
  productSlug?: string;
}

export type ValidatedCartLineInsert = CartLineInsert & ValidatedCartLineMeta;
export type ValidatedCartLineCover = CartLineCover & ValidatedCartLineMeta;
export type ValidatedCartLineSubscription = CartLineSubscription &
  ValidatedCartLineMeta;

export type ValidatedCartLine =
  | ValidatedCartLineInsert
  | ValidatedCartLineCover
  | ValidatedCartLineSubscription;

export interface CartSummary {
  oneTimeSubtotalCents: number;
  subscriptionDueTodayCents: number;
  dueTodayCents: number;
  recurringQuarterlyCents: number;
  itemCount: number;
}

export interface CartValidationRequest {
  lines: CartLine[];
}

export interface CartValidationResponse {
  valid: boolean;
  lines: ValidatedCartLine[];
  issues: CartValidationIssue[];
  summary: CartSummary;
}
