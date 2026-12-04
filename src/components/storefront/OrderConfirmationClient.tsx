"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, CheckCircle2, Package } from "lucide-react";
import type { DemoOrder } from "@/lib/contracts";
import { getOrderByNumber } from "@/lib/storefront/api";
import { formatDate, formatMoneyExact } from "@/lib/storefront/format";

export function OrderConfirmationClient({
  orderNumber,
}: {
  orderNumber: string;
}) {
  const [order, setOrder] = useState<DemoOrder | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const result = await getOrderByNumber(orderNumber);
        if (!active) return;
        setOrder(result);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Could not load order details."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [orderNumber]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-24 bg-linen rounded-2xl animate-pulse" />
        <div className="h-80 bg-linen rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-olive">
          Order Lookup
        </p>
        <h1 className="font-serif text-4xl text-charcoal">
          We couldn&apos;t find order {orderNumber}
        </h1>
        <p className="text-sm text-stone">
          {error ??
            "Please check the order number or start a new demo order from the storefront."}
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-charcoal text-ivory text-sm font-medium"
        >
          <span>Return to storefront</span>
        </Link>
      </div>
    );
  }

  const oneTimeItems = order.items.filter((i) => !i.isRecurring);
  const subscriptionItems = order.items.filter((i) => i.isRecurring);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-14 space-y-8">
      {/* Confirmation Header */}
      <section className="bg-ivory border border-sand rounded-3xl p-6 sm:p-10 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-olive-muted text-olive-dark text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Demo Order Confirmed</span>
          </span>
          <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-linen border border-sand text-charcoal">
            {order.orderNumber}
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="font-serif text-3xl sm:text-5xl font-medium text-charcoal leading-tight">
            Thank you, {order.customerName}.
          </h1>
          <p className="text-sm sm:text-base text-stone leading-relaxed max-w-2xl">
            Your demo order was confirmed on {formatDate(order.createdAt)} with
            no real payment details collected or charged.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-sand text-sm">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-stone">
              Contact
            </p>
            <p className="text-charcoal font-medium mt-1">
              {order.customerName}
            </p>
            <p className="text-stone">{order.customerEmail}</p>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-stone">
              Demo Shipping Destination
            </p>
            <p className="text-charcoal mt-1">
              {order.shippingAddress.addressLine1}
              {order.shippingAddress.addressLine2
                ? `, ${order.shippingAddress.addressLine2}`
                : ""}
            </p>
            <p className="text-stone">
              {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
              {order.shippingAddress.postalCode}
            </p>
          </div>
        </div>
      </section>

      {/* Itemized Breakdown */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <div className="md:col-span-7 space-y-6">
          {oneTimeItems.length > 0 && (
            <div className="bg-ivory border border-sand rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-sand pb-3">
                <Package className="w-4 h-4 text-olive" aria-hidden="true" />
                <h2 className="font-serif text-2xl font-medium text-charcoal">
                  One-time items
                </h2>
              </div>
              <ul className="divide-y divide-sand/70">
                {oneTimeItems.map((item) => (
                  <li
                    key={item.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-charcoal">{item.title}</p>
                      <p className="text-xs text-stone mt-0.5">
                        Qty {item.quantity} &middot; {item.subtitle}
                      </p>
                    </div>
                    <p className="font-semibold text-charcoal whitespace-nowrap">
                      {formatMoneyExact(item.lineTotalCents)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {(subscriptionItems.length > 0 || order.subscriptions.length > 0) && (
            <div className="bg-ivory border border-sand rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-sand pb-3">
                <Calendar
                  className="w-4 h-4 text-terracotta"
                  aria-hidden="true"
                />
                <h2 className="font-serif text-2xl font-medium text-charcoal">
                  Quarterly Cover Club subscriptions
                </h2>
              </div>

              {order.subscriptions.length > 0 ? (
                <ul className="space-y-3">
                  {order.subscriptions.map((sub) => (
                    <li
                      key={sub.id}
                      className="bg-linen/70 border border-sand rounded-xl p-4 space-y-1.5 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-medium text-charcoal">
                          {sub.planName} ({sub.insertSizeLabel})
                        </p>
                        <p className="font-semibold text-charcoal">
                          {formatMoneyExact(sub.priceCentsPerQuarter)} / qtr
                        </p>
                      </div>
                      <p className="text-xs text-stone">
                        Plan #{sub.subscriptionNumber} &middot;{" "}
                        {sub.coversPerShipment}{" "}
                        {sub.coversPerShipment === 1 ? "cover" : "covers"} per
                        drop
                      </p>
                      <p className="text-xs text-olive-dark font-medium">
                        First drop: {sub.nextShipmentWindow} &middot; Next demo
                        billing: {formatDate(sub.nextBillingDate)}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <ul className="divide-y divide-sand/70">
                  {subscriptionItems.map((item) => (
                    <li
                      key={item.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-charcoal">{item.title}</p>
                        <p className="text-xs text-stone">{item.subtitle}</p>
                      </div>
                      <p className="font-semibold text-charcoal whitespace-nowrap">
                        {formatMoneyExact(item.lineTotalCents)} / qtr
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              <Link
                href="/subscriptions/manage"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-olive text-ivory text-xs sm:text-sm font-medium hover:bg-olive-dark transition-colors"
              >
                <span>Manage demo subscription (skip, pause, cancel)</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          )}
        </div>

        {/* Totals */}
        <aside className="md:col-span-5 bg-linen/85 border border-sand rounded-2xl p-6 space-y-4">
          <h2 className="font-serif text-2xl font-medium text-charcoal border-b border-sand pb-3">
            Payment summary (Demo)
          </h2>
          <dl className="space-y-2.5 text-sm">
            <div className="flex items-center justify-between text-stone">
              <dt>One-time subtotal</dt>
              <dd className="text-charcoal font-medium">
                {formatMoneyExact(order.oneTimeSubtotalCents)}
              </dd>
            </div>
            {order.subscriptionDueTodayCents > 0 && (
              <div className="flex items-center justify-between text-stone">
                <dt>First quarterly shipment</dt>
                <dd className="text-charcoal font-medium">
                  {formatMoneyExact(order.subscriptionDueTodayCents)}
                </dd>
              </div>
            )}
            <div className="flex items-baseline justify-between pt-3 border-t border-sand">
              <dt className="font-semibold text-charcoal">Total due today</dt>
              <dd className="font-serif text-3xl font-semibold text-charcoal">
                {formatMoneyExact(order.dueTodayCents)}
              </dd>
            </div>
            <div className="bg-ivory border border-sand rounded-xl p-3 flex items-baseline justify-between gap-2">
              <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-terracotta-dark">
                Recurs every 3 months
              </dt>
              <dd className="font-semibold text-charcoal">
                {formatMoneyExact(order.recurringQuarterlyCents)}
              </dd>
            </div>
          </dl>

          <div className="pt-2 flex flex-col gap-2.5">
            <Link
              href="/covers"
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-full bg-charcoal text-ivory text-sm font-medium hover:bg-olive-dark transition-colors"
            >
              <span>Continue exploring covers</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              href="/"
              className="w-full inline-flex items-center justify-center py-2.5 px-5 rounded-full border border-sand bg-ivory text-charcoal text-xs font-medium hover:border-charcoal"
            >
              Back to home
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}
