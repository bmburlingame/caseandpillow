import type { CartLine, CartLineType } from "./cart";

export interface CheckoutCustomerInfo {
  email: string;
  fullName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
}

export type CheckoutShippingAddress = Omit<
  CheckoutCustomerInfo,
  "email" | "fullName"
>;

export interface CheckoutRequest {
  idempotencyKey: string;
  customer: CheckoutCustomerInfo;
  lines: CartLine[];
}

export interface DemoOrderItem {
  id: string;
  lineType: CartLineType;
  title: string;
  subtitle: string;
  quantity: number;
  unitPriceCents: number;
  lineTotalCents: number;
  isRecurring: boolean;
  variantId?: string | null;
  subscriptionId?: string | null;
}

export type SubscriptionStatus = "active" | "paused" | "canceled";

export type SubscriptionAction = "skip" | "pause" | "resume" | "cancel";

export interface DemoSubscription {
  id: string;
  subscriptionNumber: string;
  planId: string;
  planName: string;
  customerEmail: string;
  customerName: string;
  insertVariantId: string;
  insertSizeLabel: string;
  coversPerShipment: number;
  priceCentsPerQuarter: number;
  status: SubscriptionStatus;
  nextShipmentWindow: string;
  nextBillingDate: string;
  skippedShipmentCount: number;
  lastActionNote?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DemoOrder {
  id: string;
  orderNumber: string;
  idempotencyKey: string;
  status: "confirmed";
  isDemo: true;
  paymentProvider: string;
  customerEmail: string;
  customerName: string;
  shippingAddress: CheckoutShippingAddress;
  oneTimeSubtotalCents: number;
  subscriptionDueTodayCents: number;
  dueTodayCents: number;
  recurringQuarterlyCents: number;
  items: DemoOrderItem[];
  subscriptions: DemoSubscription[];
  createdAt: string;
}

export interface CheckoutResponse {
  order: DemoOrder;
  deduplicated: boolean;
}

export interface SubscriptionActionRequest {
  action: SubscriptionAction;
  note?: string;
}

export interface SubscriptionActionResponse {
  subscription: DemoSubscription;
}

export interface PaymentChargeRequest {
  idempotencyKey: string;
  amountCents: number;
  currency: "USD";
  customerEmail: string;
  customerName: string;
  description: string;
  metadata?: Record<string, string>;
}

export interface PaymentChargeResult {
  provider: string;
  transactionId: string;
  status: "succeeded" | "failed";
  amountCents: number;
  currency: "USD";
  isDemo: boolean;
  processedAt: string;
  errorMessage?: string;
}

export interface PaymentSubscriptionRequest {
  idempotencyKey: string;
  customerEmail: string;
  customerName: string;
  planId: string;
  amountCentsPerInterval: number;
  billingIntervalMonths: number;
  currency: "USD";
  metadata?: Record<string, string>;
}

export interface PaymentSubscriptionResult {
  provider: string;
  externalSubscriptionId: string;
  status: "active" | "failed";
  amountCentsPerInterval: number;
  billingIntervalMonths: number;
  currency: "USD";
  isDemo: boolean;
  nextBillingDateIso: string;
  processedAt: string;
  errorMessage?: string;
}

/**
 * Provider-agnostic payment gateway contract so a production provider (e.g. Stripe)
 * can replace DemoPaymentGateway without changing checkout or subscription logic.
 */
export interface PaymentGateway {
  readonly providerName: string;
  readonly isDemo: boolean;
  chargeOneTime(input: PaymentChargeRequest): Promise<PaymentChargeResult>;
  createSubscription(
    input: PaymentSubscriptionRequest
  ): Promise<PaymentSubscriptionResult>;
  cancelSubscription(
    externalSubscriptionId: string
  ): Promise<{ canceled: boolean; canceledAt: string }>;
}
