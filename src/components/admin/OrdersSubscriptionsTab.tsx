"use client";

import { useState } from "react";
import type { DemoOrder, DemoSubscription, SubscriptionAction } from "@/lib/contracts";

interface OrdersSubscriptionsTabProps {
  orders: DemoOrder[];
  subscriptions: DemoSubscription[];
  onRefresh: () => Promise<void>;
  onNotify: (kind: "success" | "error", message: string) => void;
}

function money(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function OrdersSubscriptionsTab({
  orders,
  subscriptions,
  onRefresh,
  onNotify,
}: OrdersSubscriptionsTabProps) {
  const [busySubId, setBusySubId] = useState<string | null>(null);

  async function runSubAction(subId: string, action: SubscriptionAction) {
    setBusySubId(subId);
    try {
      const res = await fetch(`/api/admin/subscriptions/${subId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update subscription.");
      await onRefresh();
      onNotify(
        "success",
        `Subscription ${data.subscription.subscriptionNumber}: ${action} applied.`
      );
    } catch (err) {
      onNotify(
        "error",
        err instanceof Error ? err.message : "Failed to update subscription."
      );
    } finally {
      setBusySubId(null);
    }
  }

  return (
    <div className="space-y-8">
      {/* Demo Orders */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-charcoal">
              Persisted Demo Orders
            </h2>
            <p className="text-sm text-stone">
              All checkout submissions recorded in PostgreSQL with authoritative server-side totals.
            </p>
          </div>
          <span className="rounded-full bg-linen px-3 py-1 text-xs font-medium text-stone">
            {orders.length} {orders.length === 1 ? "order" : "orders"}
          </span>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-2xl border border-sand bg-white p-8 text-center text-sm text-stone">
            No demo orders placed yet. Complete a demo checkout on the storefront to see it
            persisted here.
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl border border-sand bg-white p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-sand/60 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-semibold text-charcoal">
                        {order.orderNumber}
                      </span>
                      <span className="rounded-full bg-olive-muted px-2.5 py-0.5 text-xs font-medium text-olive-dark">
                        Demo · {order.status}
                      </span>
                      <span className="text-xs text-stone">{formatDate(order.createdAt)}</span>
                    </div>
                    <p className="mt-1 text-sm text-charcoal">
                      {order.customerName}{" "}
                      <span className="text-stone">({order.customerEmail})</span>
                    </p>
                    <p className="text-xs text-stone">
                      {order.shippingAddress.addressLine1}
                      {order.shippingAddress.addressLine2
                        ? `, ${order.shippingAddress.addressLine2}`
                        : ""}
                      , {order.shippingAddress.city}, {order.shippingAddress.state}{" "}
                      {order.shippingAddress.postalCode}
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-xs uppercase tracking-wider text-stone">Due Today</div>
                    <div className="font-serif text-2xl font-semibold text-charcoal">
                      {money(order.dueTodayCents)}
                    </div>
                    {order.recurringQuarterlyCents > 0 && (
                      <div className="text-xs text-olive-dark">
                        + {money(order.recurringQuarterlyCents)} / quarter recurring
                      </div>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-sand/50 text-sm">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between py-2 gap-4"
                    >
                      <div>
                        <span className="font-medium text-charcoal">{item.title}</span>
                        <span className="ml-2 text-xs text-stone">{item.subtitle}</span>
                        {item.isRecurring && (
                          <span className="ml-2 rounded-full bg-olive-muted px-2 py-0.5 text-[11px] font-medium text-olive-dark">
                            Quarterly
                          </span>
                        )}
                      </div>
                      <div className="shrink-0 text-right text-stone">
                        {item.quantity} × {money(item.unitPriceCents)} ={" "}
                        <span className="font-medium text-charcoal">
                          {money(item.lineTotalCents)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Quarterly Subscriptions */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-charcoal">
              Seasonal Cover Club Subscriptions
            </h2>
            <p className="text-sm text-stone">
              Inspect live subscription states and test skip, pause, resume, or cancel actions.
            </p>
          </div>
          <span className="rounded-full bg-linen px-3 py-1 text-xs font-medium text-stone">
            {subscriptions.length}{" "}
            {subscriptions.length === 1 ? "subscription" : "subscriptions"}
          </span>
        </div>

        {subscriptions.length === 0 ? (
          <div className="rounded-2xl border border-sand bg-white p-8 text-center text-sm text-stone">
            No active or historical subscriptions yet.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {subscriptions.map((sub) => {
              const isBusy = busySubId === sub.id;
              return (
                <div
                  key={sub.id}
                  className="rounded-2xl border border-sand bg-white p-5 shadow-sm space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-charcoal">
                          {sub.subscriptionNumber}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${
                            sub.status === "active"
                              ? "bg-olive-muted text-olive-dark"
                              : sub.status === "paused"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-terracotta-muted text-terracotta-dark"
                          }`}
                        >
                          {sub.status}
                        </span>
                      </div>
                      <p className="mt-1 font-medium text-charcoal">{sub.customerName}</p>
                      <p className="text-xs text-stone">{sub.customerEmail}</p>
                    </div>

                    <div className="text-right">
                      <div className="font-serif text-xl font-semibold text-charcoal">
                        {money(sub.priceCentsPerQuarter)}
                      </div>
                      <div className="text-xs text-stone">per quarter</div>
                    </div>
                  </div>

                  <div className="rounded-xl bg-ivory px-3.5 py-2.5 text-xs text-stone space-y-1">
                    <div>
                      <strong className="text-charcoal">{sub.coversPerShipment}</strong>{" "}
                      {sub.coversPerShipment === 1 ? "cover" : "covers"} / quarter · Insert{" "}
                      <strong className="text-charcoal">{sub.insertSizeLabel}</strong>
                    </div>
                    <div>Next Shipment: {sub.nextShipmentWindow}</div>
                    <div>
                      Next Billing: {formatDate(sub.nextBillingDate)} · Skipped:{" "}
                      {sub.skippedShipmentCount}
                    </div>
                    {sub.lastActionNote && (
                      <div className="italic text-charcoal/80">Note: {sub.lastActionNote}</div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {sub.status === "active" && (
                      <>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => runSubAction(sub.id, "skip")}
                          className="rounded-full border border-sand bg-white px-3 py-1 text-xs font-medium text-charcoal hover:border-charcoal/40 disabled:opacity-50"
                        >
                          Skip Next
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => runSubAction(sub.id, "pause")}
                          className="rounded-full border border-sand bg-white px-3 py-1 text-xs font-medium text-charcoal hover:border-charcoal/40 disabled:opacity-50"
                        >
                          Pause
                        </button>
                      </>
                    )}
                    {sub.status === "paused" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => runSubAction(sub.id, "resume")}
                        className="rounded-full bg-olive px-3 py-1 text-xs font-medium text-ivory hover:bg-olive-dark disabled:opacity-50"
                      >
                        Resume
                      </button>
                    )}
                    {sub.status !== "canceled" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => runSubAction(sub.id, "cancel")}
                        className="ml-auto rounded-full border border-terracotta/40 px-3 py-1 text-xs font-medium text-terracotta-dark hover:bg-terracotta-muted/50 disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
