"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Check,
  Package,
  RefreshCw,
  ShoppingBag,
} from "lucide-react";
import type { SubscriptionPlan } from "@/lib/contracts";
import { listSubscriptionPlans } from "@/lib/storefront/api";
import {
  formatDate,
  formatMoney,
  SEASON_META,
} from "@/lib/storefront/format";
import { useCart } from "./CartProvider";

export function SubscriptionsClient() {
  const { addSubscription } = useCart();

  const [plan, setPlan] = useState<SubscriptionPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedInsertId, setSelectedInsertId] = useState<string>("");
  const [coversPerShipment, setCoversPerShipment] = useState<number>(2);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const plans = await listSubscriptionPlans();
        if (!active) return;
        const primary = plans.find((p) => p.isActive) ?? plans[0] ?? null;
        setPlan(primary);
        if (primary && primary.tiers.length > 0) {
          setSelectedInsertId(primary.tiers[0].insertVariantId);
          setCoversPerShipment(
            primary.allowedCoversPerShipment.includes(2)
              ? 2
              : primary.allowedCoversPerShipment[0] ?? 1
          );
        }
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Could not load subscription plans."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const insertOptions = useMemo(() => {
    if (!plan) return [];
    const seen = new Map<string, string>();
    for (const tier of plan.tiers) {
      if (!seen.has(tier.insertVariantId)) {
        seen.set(tier.insertVariantId, tier.insertSizeLabel);
      }
    }
    return Array.from(seen.entries()).map(([id, sizeLabel]) => ({
      id,
      sizeLabel,
    }));
  }, [plan]);

  const activeTier = useMemo(() => {
    if (!plan) return null;
    return (
      plan.tiers.find(
        (t) =>
          t.insertVariantId === selectedInsertId &&
          t.coversPerShipment === coversPerShipment
      ) ?? plan.tiers[0] ?? null
    );
  }, [plan, selectedInsertId, coversPerShipment]);

  const handleAddSubscription = () => {
    if (!plan || !activeTier) return;
    addSubscription(
      plan.id,
      activeTier.insertVariantId,
      activeTier.coversPerShipment,
      1
    );
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-12 w-80 bg-linen rounded-lg animate-pulse" />
        <div className="h-80 bg-linen rounded-3xl animate-pulse" />
      </div>
    );
  }

  if (error || !plan || !activeTier) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-3">
        <h1 className="font-serif text-3xl text-charcoal">
          Quarterly Cover Club unavailable
        </h1>
        <p className="text-sm text-stone">
          {error ?? "No active subscription plan was found."}
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-14">
      {/* Hero + Interactive Plan Configurator */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left: Editorial Intro & Selectors */}
        <div className="lg:col-span-7 space-y-8">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-olive">
                Quarterly Cover Club
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-linen border border-sand text-stone">
                Billed every 3 months
              </span>
            </div>
            <h1 className="font-serif text-3xl sm:text-5xl font-medium text-charcoal leading-tight">
              Seasonal covers delivered right as the light shifts
            </h1>
            <p className="text-sm sm:text-base text-stone leading-relaxed max-w-2xl">
              {plan.description}
            </p>
          </div>

          {/* Step 1: Insert Size */}
          <fieldset className="bg-ivory border border-sand rounded-2xl p-5 sm:p-6 space-y-3">
            <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-charcoal">
              1. Choose your insert size
            </legend>
            <p className="text-xs text-stone">
              Every quarterly cover arrives tailored to your exact insert
              dimensions.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {insertOptions.map((opt) => {
                const selected = opt.id === selectedInsertId;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedInsertId(opt.id)}
                    aria-pressed={selected}
                    className={`rounded-xl border px-4 py-3.5 text-left transition-all flex items-center justify-between gap-2 ${
                      selected
                        ? "border-olive bg-olive-muted/50 ring-2 ring-olive/30 text-charcoal"
                        : "border-sand bg-ivory hover:border-olive/50 text-charcoal"
                    }`}
                  >
                    <span className="font-serif text-lg font-medium">
                      {opt.sizeLabel}
                    </span>
                    {selected && (
                      <span className="w-5 h-5 rounded-full bg-olive text-ivory flex items-center justify-center shrink-0">
                        <Check className="w-3 h-3" aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Step 2: Covers per Shipment */}
          <fieldset className="bg-ivory border border-sand rounded-2xl p-5 sm:p-6 space-y-3">
            <legend className="text-xs font-semibold uppercase tracking-[0.18em] text-charcoal">
              2. Covers per seasonal shipment
            </legend>
            <p className="text-xs text-stone">
              Pick how many fresh covers arrive each quarter. Deeper savings
              unlock for sets of 2 and 4.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {plan.allowedCoversPerShipment.map((count) => {
                const tierForCount = plan.tiers.find(
                  (t) =>
                    t.insertVariantId === selectedInsertId &&
                    t.coversPerShipment === count
                );
                const selected = coversPerShipment === count;
                return (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setCoversPerShipment(count)}
                    aria-pressed={selected}
                    className={`rounded-xl border p-4 text-left transition-all space-y-1.5 ${
                      selected
                        ? "border-olive bg-olive-muted/50 ring-2 ring-olive/30"
                        : "border-sand bg-ivory hover:border-olive/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-serif text-xl font-medium text-charcoal">
                        {count} {count === 1 ? "cover" : "covers"}
                      </span>
                      {tierForCount && tierForCount.savingsPercent > 0 && (
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-terracotta-muted text-terracotta-dark">
                          Save {tierForCount.savingsPercent}%
                        </span>
                      )}
                    </div>
                    {tierForCount && (
                      <p className="text-sm font-semibold text-charcoal">
                        {formatMoney(tierForCount.priceCentsPerQuarter)}
                        <span className="text-xs font-normal text-stone">
                          {" "}
                          / quarter
                        </span>
                      </p>
                    )}
                    <p className="text-[11px] text-stone">
                      {count === 1
                        ? "Accent chair or seasonal focal refresh"
                        : count === 2
                        ? "Balanced sofa pair each season"
                        : "Full living-room transformation"}
                    </p>
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        {/* Right: Transparent Billing Summary Card */}
        <aside
          aria-label="Quarterly subscription summary"
          className="lg:col-span-5 sticky top-24 bg-linen/85 border border-sand rounded-3xl p-6 sm:p-7 space-y-6"
        >
          <div className="border-b border-sand pb-5 space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-olive">
              Your Plan Summary
            </p>
            <h2 className="font-serif text-3xl font-medium text-charcoal">
              {plan.name}
            </h2>
            <p className="text-xs text-stone">
              {activeTier.coversPerShipment}{" "}
              {activeTier.coversPerShipment === 1 ? "cover" : "covers"} tailored
              for <strong>{activeTier.insertSizeLabel}</strong>
            </p>
          </div>

          <div className="space-y-4">
            <div className="bg-ivory border border-sand rounded-2xl p-4 flex items-baseline justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.14em] text-stone">
                  Price billed every three months
                </p>
                <p className="text-xs text-olive-dark font-medium mt-0.5">
                  Save {activeTier.savingsPercent}% vs individual seasonal covers
                </p>
              </div>
              <p className="font-serif text-3xl font-semibold text-charcoal whitespace-nowrap">
                {formatMoney(activeTier.priceCentsPerQuarter)}
              </p>
            </div>

            <dl className="space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <Package
                  className="w-4 h-4 text-olive shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs uppercase tracking-[0.14em] text-stone">
                    First shipment window
                  </dt>
                  <dd className="font-medium text-charcoal mt-0.5">
                    {plan.firstShipmentWindow}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar
                  className="w-4 h-4 text-olive shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs uppercase tracking-[0.14em] text-stone">
                    Next billing date
                  </dt>
                  <dd className="font-medium text-charcoal mt-0.5">
                    {formatDate(plan.nextBillingDateIso)} (and every 3 months
                    thereafter)
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <RefreshCw
                  className="w-4 h-4 text-olive shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <dt className="text-xs uppercase tracking-[0.14em] text-stone">
                    Flexible control
                  </dt>
                  <dd className="text-stone text-xs sm:text-sm mt-0.5">
                    Skip any upcoming seasonal drop, pause, or cancel anytime in
                    your plan dashboard.
                  </dd>
                </div>
              </div>
            </dl>
          </div>

          <div className="space-y-3 pt-2 border-t border-sand">
            <button
              type="button"
              onClick={handleAddSubscription}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-charcoal text-ivory text-sm font-medium hover:bg-olive-dark transition-colors shadow-xs"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>Add quarterly subscription to cart</span>
            </button>

            <p className="text-[11px] text-stone text-center">
              Combines seamlessly with one-time inserts or individual covers in
              the same bag.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <Link
                href="/starter-set"
                className="text-olive-dark hover:text-charcoal underline underline-offset-4"
              >
                Need inserts first?
              </Link>
              <Link
                href="/subscriptions/manage"
                className="inline-flex items-center gap-1 text-charcoal font-medium hover:text-olive underline underline-offset-4"
              >
                <span>Manage demo subscription</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </aside>
      </section>

      {/* Previews of All Four Seasons */}
      <section
        aria-labelledby="four-seasons-heading"
        className="space-y-8 pt-6 border-t border-sand"
      >
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-olive">
            Year-Round Curation
          </p>
          <h2
            id="four-seasons-heading"
            className="font-serif text-3xl sm:text-4xl font-medium text-charcoal"
          >
            Preview all four seasonal drops
          </h2>
          <p className="text-sm text-stone leading-relaxed">
            Each quarter introduces natural-fiber weaves calibrated to the
            season&apos;s light and temperature—from breezy washed flax to
            heavyweight winter bouclé.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
          {plan.seasonalPreviews.map((season) => {
            const meta = SEASON_META[season.slug];
            return (
              <article
                key={season.id}
                className="bg-ivory border border-sand rounded-3xl overflow-hidden flex flex-col"
              >
                <div className="relative aspect-[16/10] bg-linen">
                  <Image
                    src={season.heroImageUrl}
                    alt={`${season.name} quarterly pillow cover collection`}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    className="object-cover"
                  />
                  <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-ivory/95 text-charcoal border border-sand">
                      {season.shipmentWindowLabel}
                    </span>
                  </div>
                </div>

                <div className="p-5 sm:p-6 flex-1 flex flex-col gap-4">
                  <div className="space-y-1.5">
                    <p className="text-[11px] uppercase tracking-[0.16em] text-stone">
                      {meta.months}
                    </p>
                    <h3 className="font-serif text-2xl sm:text-3xl font-medium text-charcoal">
                      {season.name}
                    </h3>
                    <p className="text-sm text-stone leading-relaxed">
                      {season.description}
                    </p>
                  </div>

                  {/* Palette */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-stone">Palette:</span>
                    <div className="flex items-center gap-1.5">
                      {season.paletteHexes.map((hex) => (
                        <span
                          key={hex}
                          className="w-5 h-5 rounded-full border border-charcoal/20"
                          style={{ backgroundColor: hex }}
                          aria-label={`${season.name} palette swatch ${hex}`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Featured Sample Covers */}
                  {season.featuredCovers.length > 0 && (
                    <div className="pt-3 mt-auto border-t border-sand space-y-2.5">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-stone">
                        Sample covers in this drop
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {season.featuredCovers.slice(0, 3).map((cover) => (
                          <Link
                            key={cover.id}
                            href={`/covers/${cover.slug}`}
                            className="group flex sm:flex-col items-center sm:items-stretch gap-2.5 p-2 rounded-xl bg-linen/70 border border-sand/80 hover:border-olive/60 transition-colors"
                          >
                            <div className="relative w-12 h-12 sm:w-full sm:h-20 rounded-lg overflow-hidden shrink-0 bg-linen">
                              <Image
                                src={cover.roomImageUrl}
                                alt={cover.name}
                                fill
                                sizes="(max-width: 640px) 48px, 160px"
                                className="object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-charcoal group-hover:text-olive truncate">
                                {cover.name.replace(" Cover", "")}
                              </p>
                              <p className="text-[11px] text-stone truncate">
                                {cover.material}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
