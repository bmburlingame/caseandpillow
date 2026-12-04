"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { formatMoneyExact } from "@/lib/storefront/format";
import { useCart } from "./CartProvider";

export function CartClient() {
  const {
    lines,
    validatedLines,
    issues,
    summary,
    isValid,
    isHydrated,
    isValidating,
    validationError,
    updateLineQuantity,
    removeLine,
    revalidate,
  } = useCart();

  if (!isHydrated) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-10 w-56 bg-linen rounded-lg animate-pulse" />
        <div className="h-64 bg-linen rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 sm:py-24 text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-full bg-linen border border-sand flex items-center justify-center text-olive">
          <ShoppingBag className="w-6 h-6" aria-hidden="true" />
        </div>
        <h1 className="font-serif text-3xl sm:text-5xl font-medium text-charcoal">
          Your bag is empty
        </h1>
        <p className="text-sm sm:text-base text-stone max-w-md mx-auto leading-relaxed">
          Start with an heirloom insert starter set, browse seasonal covers for
          inserts you already own, or join the Quarterly Cover Club.
        </p>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 pt-2">
          <Link
            href="/starter-set"
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-charcoal text-ivory text-sm font-medium hover:bg-olive-dark transition-colors"
          >
            <span>Build a starter set</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <Link
            href="/covers"
            className="inline-flex items-center justify-center px-6 py-3.5 rounded-full border border-charcoal/30 bg-ivory text-charcoal text-sm font-medium hover:bg-linen transition-colors"
          >
            Shop covers
          </Link>
        </div>
      </div>
    );
  }

  const issuesByLineId = new Map<string, typeof issues>();
  for (const issue of issues) {
    const existing = issuesByLineId.get(issue.lineId) ?? [];
    existing.push(issue);
    issuesByLineId.set(issue.lineId, existing);
  }

  const oneTimeLines = validatedLines.filter((l) => !l.isRecurring);
  const recurringLines = validatedLines.filter((l) => l.isRecurring);
  const canProceedToCheckout =
    isValid && !isValidating && !validationError && validatedLines.length > 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-sand pb-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-olive">
            Shopping Bag
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-medium text-charcoal mt-0.5">
            Review your selections
          </h1>
        </div>
        <button
          type="button"
          onClick={() => void revalidate()}
          disabled={isValidating}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone hover:text-charcoal self-start sm:self-auto"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${isValidating ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>{isValidating ? "Checking inventory…" : "Refresh availability"}</span>
        </button>
      </div>

      {/* Global Validation Error / Blocking Banner */}
      {(validationError || issues.length > 0) && (
        <div
          role="alert"
          className="bg-terracotta-muted/75 border border-terracotta rounded-2xl p-4 sm:p-5 flex items-start gap-3"
        >
          <AlertTriangle
            className="w-5 h-5 text-terracotta-dark shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1 text-xs sm:text-sm text-charcoal">
            <p className="font-semibold">
              {validationError
                ? "Unable to verify live inventory"
                : "Action needed before demo checkout"}
            </p>
            <p className="text-charcoal/85">
              {validationError ??
                "One or more items in your bag are out of stock, exceed available quantity, or have a fit mismatch. Update or remove flagged items below to continue."}
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-8 items-start">
        {/* LEFT: Line Items */}
        <div className="space-y-6 min-w-0">
          {/* One-Time Purchases Section */}
          {oneTimeLines.length > 0 && (
            <section aria-labelledby="one-time-heading" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2
                  id="one-time-heading"
                  className="text-xs font-semibold uppercase tracking-[0.18em] text-stone"
                >
                  One-Time Items ({oneTimeLines.length})
                </h2>
                <span className="text-xs text-stone">Billed once today</span>
              </div>
              <ul className="space-y-3">
                {oneTimeLines.map((line) => {
                  const lineIssues = issuesByLineId.get(line.id) ?? [];
                  const hasIssue = lineIssues.length > 0;
                  const typeBadge =
                    line.type === "insert"
                      ? "One-time purchase · Insert"
                      : "One-time purchase · Cover only";

                  return (
                    <li
                      key={line.id}
                      className={`bg-ivory rounded-2xl p-4 sm:p-5 border transition-colors ${
                        hasIssue
                          ? "border-terracotta bg-terracotta-muted/30"
                          : "border-sand"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row gap-4">
                        <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-linen border border-sand shrink-0">
                          <Image
                            src={line.imageUrl}
                            alt={line.title}
                            fill
                            sizes="96px"
                            className="object-cover"
                          />
                        </div>

                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <span className="inline-block text-[10px] font-semibold uppercase tracking-[0.15em] text-olive-dark bg-olive-muted/70 px-2 py-0.5 rounded-full">
                                {typeBadge}
                              </span>
                              <h3 className="font-serif text-xl font-medium text-charcoal mt-1 leading-snug">
                                {line.productSlug ? (
                                  <Link
                                    href={`/covers/${line.productSlug}`}
                                    className="hover:text-olive"
                                  >
                                    {line.title}
                                  </Link>
                                ) : (
                                  line.title
                                )}
                              </h3>
                              <p className="text-xs text-stone mt-0.5">
                                {line.subtitle}
                              </p>
                            </div>
                            <p className="text-base font-semibold text-charcoal whitespace-nowrap">
                              {formatMoneyExact(line.lineTotalCents)}
                            </p>
                          </div>

                          {/* Quantity & Remove */}
                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <div className="inline-flex items-center rounded-full border border-sand bg-linen/70">
                              <button
                                type="button"
                                onClick={() =>
                                  updateLineQuantity(line.id, line.quantity - 1)
                                }
                                aria-label={`Decrease quantity for ${line.title}`}
                                className="p-2 text-charcoal hover:text-olive"
                              >
                                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <span
                                className="w-8 text-center text-xs font-semibold tabular-nums"
                                aria-label={`Quantity ${line.quantity}`}
                              >
                                {line.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateLineQuantity(line.id, line.quantity + 1)
                                }
                                aria-label={`Increase quantity for ${line.title}`}
                                disabled={
                                  typeof line.availableStock === "number" &&
                                  line.quantity >= line.availableStock
                                }
                                className="p-2 text-charcoal hover:text-olive disabled:opacity-35"
                              >
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>

                            <div className="flex items-center gap-3 text-xs">
                              <span className="text-stone">
                                {formatMoneyExact(line.unitPriceCents)} each
                              </span>
                              <button
                                type="button"
                                onClick={() => removeLine(line.id)}
                                className="inline-flex items-center gap-1 text-stone hover:text-terracotta-dark font-medium"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Remove</span>
                              </button>
                            </div>
                          </div>

                          {/* Line-Specific Issues */}
                          {hasIssue && (
                            <ul className="pt-2 space-y-1">
                              {lineIssues.map((iss, idx) => (
                                <li
                                  key={`${iss.code}-${idx}`}
                                  className="text-xs font-medium text-terracotta-dark flex items-start gap-1.5"
                                >
                                  <AlertTriangle
                                    className="w-3.5 h-3.5 shrink-0 mt-0.5"
                                    aria-hidden="true"
                                  />
                                  <span>{iss.message}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* Recurring Subscriptions Section */}
          {recurringLines.length > 0 && (
            <section aria-labelledby="recurring-heading" className="space-y-3">
              <div className="flex items-center justify-between">
                <h2
                  id="recurring-heading"
                  className="text-xs font-semibold uppercase tracking-[0.18em] text-terracotta-dark"
                >
                  Quarterly Subscriptions ({recurringLines.length})
                </h2>
                <span className="text-xs text-stone">
                  Recurs every 3 months
                </span>
              </div>
              <ul className="space-y-3">
                {recurringLines.map((line) => {
                  const lineIssues = issuesByLineId.get(line.id) ?? [];
                  const hasIssue = lineIssues.length > 0;
                  return (
                    <li
                      key={line.id}
                      className={`bg-ivory rounded-2xl p-4 sm:p-5 border ${
                        hasIssue
                          ? "border-terracotta bg-terracotta-muted/30"
                          : "border-sand"
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row gap-4">
                        <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-linen border border-sand shrink-0">
                          <Image
                            src={line.imageUrl}
                            alt={line.title}
                            fill
                            sizes="96px"
                            className="object-cover"
                          />
                        </div>
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <span className="inline-block text-[10px] font-semibold uppercase tracking-[0.15em] text-terracotta-dark bg-terracotta-muted px-2 py-0.5 rounded-full">
                                Recurring every 3 months
                              </span>
                              <h3 className="font-serif text-xl font-medium text-charcoal mt-1 leading-snug">
                                {line.title}
                              </h3>
                              <p className="text-xs text-stone mt-0.5">
                                {line.subtitle}
                              </p>
                            </div>
                            <div className="text-right whitespace-nowrap">
                              <p className="text-base font-semibold text-charcoal">
                                {formatMoneyExact(line.lineTotalCents)}
                              </p>
                              <p className="text-[11px] text-stone">
                                / quarter
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <div className="inline-flex items-center rounded-full border border-sand bg-linen/70">
                              <button
                                type="button"
                                onClick={() =>
                                  updateLineQuantity(line.id, line.quantity - 1)
                                }
                                aria-label={`Decrease quantity for ${line.title}`}
                                className="p-2 text-charcoal hover:text-olive"
                              >
                                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <span className="w-8 text-center text-xs font-semibold tabular-nums">
                                {line.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateLineQuantity(line.id, line.quantity + 1)
                                }
                                aria-label={`Increase quantity for ${line.title}`}
                                className="p-2 text-charcoal hover:text-olive"
                              >
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => removeLine(line.id)}
                              className="inline-flex items-center gap-1 text-xs text-stone hover:text-terracotta-dark font-medium"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Remove</span>
                            </button>
                          </div>

                          {hasIssue && (
                            <ul className="pt-2 space-y-1">
                              {lineIssues.map((iss, idx) => (
                                <li
                                  key={`${iss.code}-${idx}`}
                                  className="text-xs font-medium text-terracotta-dark"
                                >
                                  {iss.message}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </div>

        {/* RIGHT: Clear Billing Breakdown */}
        <aside
          aria-label="Order billing summary"
          className="sticky top-24 bg-linen/85 border border-sand rounded-2xl p-6 space-y-5"
        >
          <h2 className="font-serif text-2xl font-medium text-charcoal border-b border-sand pb-3">
            Billing breakdown
          </h2>

          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-stone">One-time items</dt>
              <dd className="font-medium text-charcoal">
                {formatMoneyExact(summary.oneTimeSubtotalCents)}
              </dd>
            </div>

            {summary.subscriptionDueTodayCents > 0 && (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-stone">First quarterly shipment</dt>
                <dd className="font-medium text-charcoal">
                  {formatMoneyExact(summary.subscriptionDueTodayCents)}
                </dd>
              </div>
            )}

            <div className="flex items-baseline justify-between gap-2 pt-3 border-t border-sand">
              <dt className="font-semibold text-charcoal">Due today</dt>
              <dd className="font-serif text-3xl font-semibold text-charcoal">
                {formatMoneyExact(summary.dueTodayCents)}
              </dd>
            </div>

            <div className="bg-ivory border border-sand rounded-xl p-3.5 flex items-baseline justify-between gap-2">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-terracotta-dark">
                  Recurring every quarter
                </dt>
                <p className="text-[11px] text-stone mt-0.5">
                  {summary.recurringQuarterlyCents > 0
                    ? "Billed every 3 months · skip or cancel anytime"
                    : "No recurring subscription charges"}
                </p>
              </div>
              <dd className="font-semibold text-charcoal whitespace-nowrap">
                {formatMoneyExact(summary.recurringQuarterlyCents)}
              </dd>
            </div>
          </dl>

          {canProceedToCheckout ? (
            <Link
              href="/checkout"
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-charcoal text-ivory text-sm font-medium hover:bg-olive-dark transition-colors shadow-sm"
            >
              <span>Proceed to demo checkout</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          ) : (
            <button
              type="button"
              disabled
              className="w-full py-3.5 px-6 rounded-full bg-sand text-stone text-sm font-medium cursor-not-allowed"
            >
              {isValidating
                ? "Validating bag…"
                : "Resolve issues above to checkout"}
            </button>
          )}

          <p className="text-[11px] text-stone text-center">
            Demo Checkout &mdash; no real credit card or payment credentials are
            collected.
          </p>
        </aside>
      </div>
    </div>
  );
}
