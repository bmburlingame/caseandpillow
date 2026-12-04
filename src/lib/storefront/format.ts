import type { AvailabilityStatus, SeasonSlug } from "@/lib/contracts";

export function formatMoney(cents: number): string {
  const dollars = cents / 100;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: dollars % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(dollars);
}

export function formatMoneyExact(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function formatDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

export const SEASON_META: Record<
  SeasonSlug,
  { label: string; months: string; accentClass: string; badgeClass: string }
> = {
  spring: {
    label: "Spring",
    months: "March – May",
    accentClass: "text-olive",
    badgeClass: "bg-olive-muted text-olive-dark",
  },
  summer: {
    label: "Summer",
    months: "June – August",
    accentClass: "text-terracotta",
    badgeClass: "bg-terracotta-muted text-terracotta-dark",
  },
  fall: {
    label: "Fall",
    months: "September – November",
    accentClass: "text-terracotta-dark",
    badgeClass: "bg-terracotta-muted text-terracotta-dark",
  },
  winter: {
    label: "Winter",
    months: "December – February",
    accentClass: "text-charcoal",
    badgeClass: "bg-sand text-charcoal",
  },
};

export const SEASON_ORDER: SeasonSlug[] = [
  "spring",
  "summer",
  "fall",
  "winter",
];

export function getAvailabilityMeta(status: AvailabilityStatus): {
  label: string;
  dotClass: string;
  badgeClass: string;
} {
  switch (status) {
    case "in_stock":
      return {
        label: "In stock",
        dotClass: "bg-olive",
        badgeClass: "bg-olive-muted/80 text-olive-dark border-olive/20",
      };
    case "low_stock":
      return {
        label: "Low stock",
        dotClass: "bg-terracotta",
        badgeClass:
          "bg-terracotta-muted/90 text-terracotta-dark border-terracotta/25",
      };
    case "out_of_stock":
      return {
        label: "Sold out",
        dotClass: "bg-stone",
        badgeClass: "bg-linen text-stone border-sand",
      };
  }
}

export function generateId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

const DEMO_REFS_KEY = "caseandpillow_demo_refs_v1";

export interface StoredDemoRefs {
  recentOrderNumbers: string[];
  recentSubscriptionNumbers: string[];
  recentEmails: string[];
}

export function getStoredDemoRefs(): StoredDemoRefs {
  if (typeof window === "undefined") {
    return {
      recentOrderNumbers: [],
      recentSubscriptionNumbers: [],
      recentEmails: [],
    };
  }
  try {
    const raw = window.localStorage.getItem(DEMO_REFS_KEY);
    if (!raw) {
      return {
        recentOrderNumbers: [],
        recentSubscriptionNumbers: [],
        recentEmails: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<StoredDemoRefs>;
    return {
      recentOrderNumbers: Array.isArray(parsed.recentOrderNumbers)
        ? parsed.recentOrderNumbers
        : [],
      recentSubscriptionNumbers: Array.isArray(parsed.recentSubscriptionNumbers)
        ? parsed.recentSubscriptionNumbers
        : [],
      recentEmails: Array.isArray(parsed.recentEmails)
        ? parsed.recentEmails
        : [],
    };
  } catch {
    return {
      recentOrderNumbers: [],
      recentSubscriptionNumbers: [],
      recentEmails: [],
    };
  }
}

export function rememberDemoCheckoutRefs(input: {
  orderNumber: string;
  email: string;
  subscriptionNumbers: string[];
}): void {
  if (typeof window === "undefined") return;
  const existing = getStoredDemoRefs();
  const dedupe = (items: string[], max = 10) =>
    Array.from(new Set(items.filter(Boolean))).slice(0, max);

  const next: StoredDemoRefs = {
    recentOrderNumbers: dedupe([input.orderNumber, ...existing.recentOrderNumbers]),
    recentSubscriptionNumbers: dedupe([
      ...input.subscriptionNumbers,
      ...existing.recentSubscriptionNumbers,
    ]),
    recentEmails: dedupe([
      input.email.trim().toLowerCase(),
      ...existing.recentEmails,
    ]),
  };
  try {
    window.localStorage.setItem(DEMO_REFS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors in restricted browsers.
  }
}
