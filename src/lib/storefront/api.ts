import type {
  CartLine,
  CartValidationResponse,
  CheckoutRequest,
  CheckoutResponse,
  CoverDetailResponse,
  CoverFilterParams,
  CoverProduct,
  CoversListResponse,
  DemoOrder,
  DemoSubscription,
  InsertVariant,
  InsertsListResponse,
  SeasonalCollection,
  SeasonalCollectionsResponse,
  StylistSearchRequest,
  StylistSearchResponse,
  SubscriptionActionRequest,
  SubscriptionActionResponse,
  SubscriptionPlan,
  SubscriptionPlansResponse,
} from "@/lib/contracts";
import {
  FIXTURE_COVERS,
  FIXTURE_INSERTS,
  FIXTURE_SEASONS,
  FIXTURE_SUBSCRIPTION_PLANS,
  fixtureCheckout,
  fixtureFilterCovers,
  fixtureGetOrder,
  fixtureListSubscriptions,
  fixturePatchSubscription,
  fixtureStylistSearch,
  fixtureValidateCart,
} from "./fixtures";

export function isFixtureMode(): boolean {
  return process.env.NEXT_PUBLIC_USE_FIXTURES === "true";
}

async function parseJsonOrThrow<T>(response: Response): Promise<T> {
  const text = await response.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(`Unexpected response from server (${response.status}).`);
    }
  }
  if (!response.ok) {
    let errMsg = `Request failed with status ${response.status}`;
    if (data && typeof data === "object") {
      if (
        "error" in data &&
        typeof (data as { error?: unknown }).error === "string"
      ) {
        errMsg = (data as { error: string }).error;
      } else if (
        "message" in data &&
        typeof (data as { message?: unknown }).message === "string"
      ) {
        errMsg = (data as { message: string }).message;
      }
    }
    throw new Error(errMsg);
  }
  return data as T;
}

export async function listInserts(): Promise<InsertVariant[]> {
  if (isFixtureMode()) {
    return FIXTURE_INSERTS;
  }
  const res = await fetch("/api/catalog/inserts", { cache: "no-store" });
  const data = await parseJsonOrThrow<InsertsListResponse>(res);
  return data.inserts ?? [];
}

export async function listCovers(
  filters: CoverFilterParams = {}
): Promise<CoverProduct[]> {
  if (isFixtureMode()) {
    return fixtureFilterCovers(filters);
  }
  const params = new URLSearchParams();
  if (filters.insertVariantId) {
    params.set("insertVariantId", filters.insertVariantId);
  }
  if (filters.season) {
    params.set("season", filters.season);
  }
  if (filters.color) {
    params.set("color", filters.color);
  }
  if (filters.material) {
    params.set("material", filters.material);
  }
  if (typeof filters.includeOutOfStock === "boolean") {
    params.set("includeOutOfStock", String(filters.includeOutOfStock));
  }
  const qs = params.toString();
  const res = await fetch(`/api/catalog/covers${qs ? `?${qs}` : ""}`, {
    cache: "no-store",
  });
  const data = await parseJsonOrThrow<CoversListResponse>(res);
  return data.covers ?? [];
}

export async function getCoverBySlug(slug: string): Promise<CoverProduct | null> {
  if (isFixtureMode()) {
    return FIXTURE_COVERS.find((c) => c.slug === slug) ?? null;
  }
  const res = await fetch(`/api/catalog/covers/${encodeURIComponent(slug)}`, {
    cache: "no-store",
  });
  if (res.status === 404) {
    return null;
  }
  const data = await parseJsonOrThrow<CoverDetailResponse | CoverProduct>(res);
  if ("cover" in data) {
    return data.cover;
  }
  return data;
}

export async function listSeasonalCollections(): Promise<SeasonalCollection[]> {
  if (isFixtureMode()) {
    return FIXTURE_SEASONS;
  }
  const res = await fetch("/api/catalog/seasons", { cache: "no-store" });
  const data = await parseJsonOrThrow<SeasonalCollectionsResponse>(res);
  return data.collections ?? [];
}

export async function listSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  if (isFixtureMode()) {
    return FIXTURE_SUBSCRIPTION_PLANS;
  }
  const res = await fetch("/api/catalog/subscription-plans", {
    cache: "no-store",
  });
  const data = await parseJsonOrThrow<SubscriptionPlansResponse>(res);
  return data.plans ?? [];
}

export async function validateCart(
  lines: CartLine[]
): Promise<CartValidationResponse> {
  if (lines.length === 0) {
    return {
      valid: true,
      lines: [],
      issues: [],
      summary: {
        oneTimeSubtotalCents: 0,
        subscriptionDueTodayCents: 0,
        dueTodayCents: 0,
        recurringQuarterlyCents: 0,
        itemCount: 0,
      },
    };
  }
  if (isFixtureMode()) {
    return fixtureValidateCart(lines);
  }
  const res = await fetch("/api/cart/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ lines }),
  });
  return parseJsonOrThrow<CartValidationResponse>(res);
}

export async function submitCheckout(
  payload: CheckoutRequest
): Promise<CheckoutResponse> {
  if (isFixtureMode()) {
    return fixtureCheckout(payload);
  }
  const res = await fetch("/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<CheckoutResponse>(res);
}

export async function getOrderByNumber(
  orderNumber: string
): Promise<DemoOrder | null> {
  if (isFixtureMode()) {
    return fixtureGetOrder(orderNumber);
  }
  const res = await fetch(
    `/api/orders/${encodeURIComponent(orderNumber)}`,
    { cache: "no-store" }
  );
  if (res.status === 404) {
    return null;
  }
  const data = await parseJsonOrThrow<{ order: DemoOrder } | DemoOrder>(res);
  if ("order" in data) {
    return data.order;
  }
  return data;
}

export async function listDemoSubscriptions(query?: {
  email?: string;
  subscriptionNumber?: string;
}): Promise<DemoSubscription[]> {
  if (isFixtureMode()) {
    return fixtureListSubscriptions(query);
  }
  const params = new URLSearchParams();
  if (query?.email?.trim()) {
    params.set("email", query.email.trim());
  }
  if (query?.subscriptionNumber?.trim()) {
    params.set("subscriptionNumber", query.subscriptionNumber.trim());
  }
  const qs = params.toString();
  const res = await fetch(`/api/subscriptions${qs ? `?${qs}` : ""}`, {
    cache: "no-store",
  });
  const data = await parseJsonOrThrow<
    { subscriptions: DemoSubscription[] } | DemoSubscription[]
  >(res);
  if (Array.isArray(data)) {
    return data;
  }
  return data.subscriptions ?? [];
}

export async function updateDemoSubscription(
  id: string,
  payload: SubscriptionActionRequest
): Promise<DemoSubscription> {
  if (isFixtureMode()) {
    return fixturePatchSubscription(id, payload);
  }
  const res = await fetch(`/api/subscriptions/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<
    SubscriptionActionResponse | DemoSubscription
  >(res);
  if ("subscription" in data) {
    return data.subscription;
  }
  return data;
}

export async function searchStylist(
  payload: StylistSearchRequest
): Promise<StylistSearchResponse> {
  if (isFixtureMode()) {
    return fixtureStylistSearch(payload);
  }
  const res = await fetch("/api/assistant/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    cache: "no-store",
  });
  return parseJsonOrThrow<StylistSearchResponse>(res);
}

