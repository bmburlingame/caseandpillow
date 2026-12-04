"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  FastForward,
  Info,
  PauseCircle,
  PlayCircle,
  Search,
  XCircle,
} from "lucide-react";
import type { DemoSubscription, SubscriptionAction } from "@/lib/contracts";
import {
  listDemoSubscriptions,
  updateDemoSubscription,
} from "@/lib/storefront/api";
import {
  formatDate,
  formatMoney,
  getStoredDemoRefs,
} from "@/lib/storefront/format";

export function ManageSubscriptionsClient() {
  const [subscriptions, setSubscriptions] = useState<DemoSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [emailQuery, setEmailQuery] = useState("");
  const [subNumberQuery, setSubNumberQuery] = useState("");
  const [recentRefs, setRecentRefs] = useState<{
    emails: string[];
    subNumbers: string[];
  }>({ emails: [], subNumbers: [] });

  const loadSubscriptions = useCallback(
    async (query?: { email?: string; subscriptionNumber?: string }) => {
      setLoading(true);
      setError(null);
      try {
        const list = await listDemoSubscriptions(query);
        setSubscriptions(list);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not load demo subscriptions."
        );
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const refs = getStoredDemoRefs();
    setRecentRefs({
      emails: refs.recentEmails,
      subNumbers: refs.recentSubscriptionNumbers,
    });
    // Load all persisted demo subscriptions by default so newly created ones appear immediately
    void loadSubscriptions();
  }, [loadSubscriptions]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    void loadSubscriptions({
      email: emailQuery.trim() || undefined,
      subscriptionNumber: subNumberQuery.trim() || undefined,
    });
  };

  const handleResetSearch = () => {
    setEmailQuery("");
    setSubNumberQuery("");
    void loadSubscriptions();
  };

  const handleAction = async (
    sub: DemoSubscription,
    action: SubscriptionAction
  ) => {
    setActionBusyId(sub.id);
    setFeedback(null);
    setError(null);
    try {
      const updated = await updateDemoSubscription(sub.id, { action });
      setSubscriptions((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      const verb =
        action === "skip"
          ? "Skipped next shipment for"
          : action === "pause"
          ? "Paused"
          : action === "resume"
          ? "Resumed"
          : "Canceled";
      setFeedback(`${verb} subscription ${updated.subscriptionNumber}.`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update subscription status."
      );
    } finally {
      setActionBusyId(null);
    }
  };

  const getStatusBadge = (status: DemoSubscription["status"]) => {
    switch (status) {
      case "active":
        return "bg-olive-muted text-olive-dark border-olive/30";
      case "paused":
        return "bg-terracotta-muted text-terracotta-dark border-terracotta/30";
      case "canceled":
        return "bg-linen text-stone border-sand";
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Demo Notice Banner */}
      <div className="bg-terracotta-muted/65 border border-terracotta/40 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
        <Info
          className="w-5 h-5 text-terracotta-dark shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-0.5 text-xs sm:text-sm text-charcoal">
          <p className="font-semibold">
            Demo Subscription Management &mdash; No real recurring billing
          </p>
          <p className="text-charcoal/80">
            All actions below (skip, pause, resume, cancel) persist directly to
            the demo subscription ledger so you can test the full member
            lifecycle safely.
          </p>
        </div>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-olive">
            Quarterly Cover Club
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-medium text-charcoal leading-tight">
            Manage demo subscriptions
          </h1>
        </div>
        <Link
          href="/subscriptions"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-charcoal text-ivory text-xs sm:text-sm font-medium hover:bg-olive-dark transition-colors shrink-0"
        >
          Start another demo plan
        </Link>
      </div>

      {/* Lookup Form */}
      <form
        onSubmit={handleSearch}
        aria-label="Find demo subscriptions"
        className="bg-linen/70 border border-sand rounded-2xl p-4 sm:p-5 space-y-4"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="sub-email-lookup"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-charcoal"
            >
              Filter by customer email
            </label>
            <input
              id="sub-email-lookup"
              type="email"
              value={emailQuery}
              onChange={(e) => setEmailQuery(e.target.value)}
              placeholder="e.g. claire.atelier@example.com"
              className="w-full rounded-xl border border-sand bg-ivory px-3.5 py-2.5 text-sm text-charcoal placeholder:text-stone/60"
            />
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor="sub-number-lookup"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-charcoal"
            >
              Filter by subscription number
            </label>
            <input
              id="sub-number-lookup"
              type="text"
              value={subNumberQuery}
              onChange={(e) => setSubNumberQuery(e.target.value)}
              placeholder="e.g. CP-SUB-2026-0104"
              className="w-full rounded-xl border border-sand bg-ivory px-3.5 py-2.5 text-sm text-charcoal placeholder:text-stone/60"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {recentRefs.subNumbers.length > 0 && (
              <>
                <span className="text-xs text-stone">Recent demo plans:</span>
                {recentRefs.subNumbers.slice(0, 3).map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => {
                      setSubNumberQuery(num);
                      setEmailQuery("");
                      void loadSubscriptions({ subscriptionNumber: num });
                    }}
                    className="text-xs px-2.5 py-1 rounded-full bg-ivory border border-sand text-olive-dark hover:border-olive"
                  >
                    {num}
                  </button>
                ))}
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            {(emailQuery || subNumberQuery) && (
              <button
                type="button"
                onClick={handleResetSearch}
                className="px-4 py-2 rounded-full border border-sand bg-ivory text-xs font-medium text-charcoal hover:border-charcoal"
              >
                Show all
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-olive text-ivory text-xs sm:text-sm font-medium hover:bg-olive-dark transition-colors"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Find subscriptions</span>
            </button>
          </div>
        </div>
      </form>

      {/* Feedback / Errors */}
      {feedback && (
        <div
          role="status"
          className="bg-olive-muted/80 border border-olive/30 rounded-xl px-4 py-3 text-sm text-olive-dark flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="bg-terracotta-muted border border-terracotta rounded-xl px-4 py-3 text-sm text-terracotta-dark"
        >
          {error}
        </div>
      )}

      {/* Subscription Cards */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-52 rounded-2xl bg-linen animate-pulse border border-sand"
            />
          ))}
        </div>
      ) : subscriptions.length === 0 ? (
        <div className="bg-linen/60 border border-sand rounded-2xl p-8 sm:p-12 text-center space-y-4">
          <p className="font-serif text-2xl sm:text-3xl text-charcoal">
            No demo subscriptions found
          </p>
          <p className="text-sm text-stone max-w-md mx-auto">
            Configure a Quarterly Cover Club plan and complete demo checkout to
            see your persisted subscription appear here.
          </p>
          <Link
            href="/subscriptions"
            className="inline-flex items-center justify-center px-5 py-3 rounded-full bg-charcoal text-ivory text-sm font-medium hover:bg-olive-dark"
          >
            Configure a Quarterly Plan
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {subscriptions.map((sub) => {
            const busy = actionBusyId === sub.id;
            const isCanceled = sub.status === "canceled";
            const isPaused = sub.status === "paused";

            return (
              <article
                key={sub.id}
                className="bg-ivory border border-sand rounded-2xl p-5 sm:p-6 space-y-5 shadow-sm"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-sand pb-4">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${getStatusBadge(
                          sub.status
                        )}`}
                      >
                        {sub.status}
                      </span>
                      <span className="text-xs font-mono text-stone">
                        {sub.subscriptionNumber}
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-linen text-stone">
                        Demo Plan
                      </span>
                    </div>
                    <h2 className="font-serif text-2xl font-medium text-charcoal">
                      {sub.planName} &mdash; {sub.insertSizeLabel}
                    </h2>
                    <p className="text-xs sm:text-sm text-stone">
                      {sub.customerName} ({sub.customerEmail})
                    </p>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <p className="font-serif text-2xl font-semibold text-charcoal">
                      {formatMoney(sub.priceCentsPerQuarter)}
                    </p>
                    <p className="text-xs text-stone">
                      every 3 months &middot; {sub.coversPerShipment}{" "}
                      {sub.coversPerShipment === 1 ? "cover" : "covers"} / drop
                    </p>
                  </div>
                </div>

                {/* Metadata Grid */}
                <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <div className="bg-linen/60 border border-sand/80 rounded-xl p-3.5">
                    <dt className="text-[11px] uppercase tracking-[0.14em] text-stone flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-olive" aria-hidden="true" />
                      <span>Next shipment window</span>
                    </dt>
                    <dd className="font-medium text-charcoal mt-1">
                      {isCanceled ? "No upcoming shipments" : sub.nextShipmentWindow}
                    </dd>
                  </div>

                  <div className="bg-linen/60 border border-sand/80 rounded-xl p-3.5">
                    <dt className="text-[11px] uppercase tracking-[0.14em] text-stone">
                      Next billing date
                    </dt>
                    <dd className="font-medium text-charcoal mt-1">
                      {isCanceled
                        ? "Canceled"
                        : isPaused
                        ? `Paused (was ${formatDate(sub.nextBillingDate)})`
                        : formatDate(sub.nextBillingDate)}
                    </dd>
                  </div>

                  <div className="bg-linen/60 border border-sand/80 rounded-xl p-3.5">
                    <dt className="text-[11px] uppercase tracking-[0.14em] text-stone">
                      Skipped shipments
                    </dt>
                    <dd className="font-medium text-charcoal mt-1">
                      {sub.skippedShipmentCount}{" "}
                      {sub.skippedShipmentCount === 1 ? "drop" : "drops"} skipped
                    </dd>
                  </div>
                </dl>

                {sub.lastActionNote && (
                  <p className="text-xs text-stone bg-linen/50 border border-sand/70 rounded-lg px-3.5 py-2">
                    <strong className="text-charcoal font-medium">
                      Latest update:
                    </strong>{" "}
                    {sub.lastActionNote}
                  </p>
                )}

                {/* Action Controls */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-sand/80">
                  {!isCanceled && (
                    <button
                      type="button"
                      disabled={busy || isPaused}
                      onClick={() => void handleAction(sub, "skip")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-sand bg-ivory text-charcoal text-xs sm:text-sm font-medium hover:border-olive hover:text-olive-dark transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <FastForward className="w-4 h-4" aria-hidden="true" />
                      <span>Skip next shipment</span>
                    </button>
                  )}

                  {sub.status === "active" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleAction(sub, "pause")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-sand bg-ivory text-charcoal text-xs sm:text-sm font-medium hover:border-terracotta hover:text-terracotta-dark transition-colors disabled:opacity-40"
                    >
                      <PauseCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Pause subscription</span>
                    </button>
                  )}

                  {sub.status === "paused" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleAction(sub, "resume")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-olive text-ivory text-xs sm:text-sm font-medium hover:bg-olive-dark transition-colors disabled:opacity-40"
                    >
                      <PlayCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Resume subscription</span>
                    </button>
                  )}

                  {!isCanceled && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleAction(sub, "cancel")}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-terracotta/40 bg-terracotta-muted/50 text-terracotta-dark text-xs sm:text-sm font-medium hover:bg-terracotta hover:text-ivory transition-colors disabled:opacity-40 ml-auto"
                    >
                      <XCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Cancel subscription</span>
                    </button>
                  )}

                  {isCanceled && (
                    <p className="text-xs text-stone">
                      This demo subscription is canceled. Start a new one
                      anytime on the{" "}
                      <Link
                        href="/subscriptions"
                        className="text-olive-dark underline underline-offset-4"
                      >
                        Quarterly Cover Club
                      </Link>{" "}
                      page.
                    </p>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
