"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  LogOut,
  RefreshCw,
  ShieldCheck,
  ArrowLeft,
  Grid,
  Package,
  Calendar,
  ShoppingBag,
} from "lucide-react";
import type {
  AdminDashboardStats,
  AdminFitRuleView,
  AdminProductSummary,
  AdminSession,
  DemoOrder,
  DemoSubscription,
  SeasonalCollection,
} from "@/lib/contracts";
import type { AdminVariantRecord } from "@/lib/db/admin";
import { FitRulesTab } from "./FitRulesTab";
import { OrdersSubscriptionsTab } from "./OrdersSubscriptionsTab";
import { ProductsTab } from "./ProductsTab";
import { SeasonsTab } from "./SeasonsTab";

type TabId = "products" | "fit-rules" | "seasons" | "orders";

interface AdminAppProps {
  initialSession: AdminSession;
}

function money(cents: number): string {
  return `$${(cents / 100).toFixed(0)}`;
}

export function AdminApp({ initialSession }: AdminAppProps) {
  const [session, setSession] = useState<AdminSession>(initialSession);
  const [activeTab, setActiveTab] = useState<TabId>("products");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [products, setProducts] = useState<AdminProductSummary[]>([]);
  const [variants, setVariants] = useState<AdminVariantRecord[]>([]);
  const [fitRules, setFitRules] = useState<AdminFitRuleView[]>([]);
  const [seasons, setSeasons] = useState<SeasonalCollection[]>([]);
  const [orders, setOrders] = useState<DemoOrder[]>([]);
  const [subscriptions, setSubscriptions] = useState<DemoSubscription[]>([]);

  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  const notify = useCallback((kind: "success" | "error", message: string) => {
    setNotice({ kind, message });
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [
        statsRes,
        productsRes,
        variantsRes,
        fitRes,
        seasonsRes,
        ordersRes,
        subsRes,
      ] = await Promise.all([
        fetch("/api/admin/stats"),
        fetch("/api/admin/products"),
        fetch("/api/admin/variants"),
        fetch("/api/admin/fit-rules"),
        fetch("/api/admin/seasons"),
        fetch("/api/admin/orders"),
        fetch("/api/admin/subscriptions"),
      ]);

      if (statsRes.status === 401 || productsRes.status === 401) {
        setSession({ authenticated: false, user: null });
        return;
      }

      const [
        statsData,
        productsData,
        variantsData,
        fitData,
        seasonsData,
        ordersData,
        subsData,
      ] = await Promise.all([
        statsRes.json(),
        productsRes.json(),
        variantsRes.json(),
        fitRes.json(),
        seasonsRes.json(),
        ordersRes.json(),
        subsRes.json(),
      ]);

      if (statsData.stats) setStats(statsData.stats);
      if (productsData.products) setProducts(productsData.products);
      if (variantsData.variants) setVariants(variantsData.variants);
      if (fitData.fitRules) setFitRules(fitData.fitRules);
      if (seasonsData.collections) setSeasons(seasonsData.collections);
      if (ordersData.orders) setOrders(ordersData.orders);
      if (subsData.subscriptions) setSubscriptions(subsData.subscriptions);
    } catch {
      notify("error", "Could not load admin data. Verify PostgreSQL is running.");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    if (session.authenticated) {
      loadAll();
    }
  }, [session.authenticated, loadAll]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Sign in failed.");
        return;
      }
      setSession({
        authenticated: true,
        user: data.user,
        expiresAt: data.expiresAt,
      });
      setPassword("");
    } catch {
      setLoginError("Unable to reach authentication service.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    setSession({ authenticated: false, user: null });
    setNotice(null);
  }

  if (!session.authenticated) {
    return (
      <div className="min-h-screen bg-ivory flex flex-col items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-3xl border border-sand bg-white p-8 shadow-sm space-y-6">
          <div className="space-y-2 text-center">
            <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-olive-muted text-olive-dark">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-stone">
              Case &amp; Pillow
            </p>
            <h1 className="font-serif text-3xl font-semibold text-charcoal">
              Catalog Admin
            </h1>
            <p className="text-sm text-stone">
              Sign in with your administrator credentials to manage products, fit rules,
              seasonal collections, and demo orders.
            </p>
          </div>

          {loginError && (
            <div
              role="alert"
              className="rounded-xl border border-terracotta/40 bg-terracotta-muted/60 px-4 py-3 text-sm text-terracotta-dark"
            >
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <label className="block text-sm">
              <span className="font-medium text-charcoal">Admin Email</span>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@caseandpillow.com"
                className="mt-1.5 w-full rounded-xl border border-sand bg-ivory px-4 py-2.5 text-charcoal"
              />
            </label>

            <label className="block text-sm">
              <span className="font-medium text-charcoal">Password</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="mt-1.5 w-full rounded-xl border border-sand bg-ivory px-4 py-2.5 text-charcoal"
              />
            </label>

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-full bg-charcoal py-3 text-sm font-medium text-ivory transition hover:bg-charcoal/90 disabled:opacity-60"
            >
              {loggingIn ? "Signing in..." : "Sign In to Catalog Admin"}
            </button>
          </form>

          <div className="border-t border-sand/70 pt-4 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-stone hover:text-charcoal"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory text-charcoal">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-sand bg-ivory/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-olive-dark">
                Case &amp; Pillow
              </p>
              <h1 className="font-serif text-2xl font-semibold text-charcoal">
                Catalog &amp; Commerce Admin
              </h1>
            </div>
            <Link
              href="/"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-sand bg-white px-3.5 py-1.5 text-xs font-medium text-stone hover:border-charcoal/40 hover:text-charcoal"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Storefront
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline text-xs text-stone">
              Signed in as <strong className="text-charcoal">{session.user?.email}</strong>
            </span>
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-white px-3.5 py-1.5 text-xs font-medium text-charcoal hover:border-charcoal/40 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-charcoal px-3.5 py-1.5 text-xs font-medium text-ivory hover:bg-charcoal/90"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-8 space-y-8">
        {/* Feedback Banner */}
        {notice && (
          <div
            role="status"
            className={`flex items-center justify-between rounded-2xl border px-5 py-3 text-sm ${
              notice.kind === "success"
                ? "border-olive/40 bg-olive-muted/70 text-olive-dark"
                : "border-terracotta/40 bg-terracotta-muted/70 text-terracotta-dark"
            }`}
          >
            <span>{notice.message}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-medium underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Overview KPI Cards */}
        {stats && (
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <div className="rounded-2xl border border-sand bg-white p-5">
              <p className="text-xs uppercase tracking-wider text-stone">Active Inserts</p>
              <p className="mt-1 font-serif text-3xl font-semibold text-charcoal">
                {stats.activeInsertVariants}
              </p>
              <p className="mt-1 text-xs text-stone">Foundation sizes</p>
            </div>
            <div className="rounded-2xl border border-sand bg-white p-5">
              <p className="text-xs uppercase tracking-wider text-stone">Active Covers</p>
              <p className="mt-1 font-serif text-3xl font-semibold text-charcoal">
                {stats.activeCoverProducts}
              </p>
              <p className="mt-1 text-xs text-stone">
                {stats.activeCoverVariants} variants ({stats.outOfStockVariantCount} sold out)
              </p>
            </div>
            <div className="rounded-2xl border border-sand bg-white p-5">
              <p className="text-xs uppercase tracking-wider text-stone">Explicit Fit Rules</p>
              <p className="mt-1 font-serif text-3xl font-semibold text-olive-dark">
                {stats.fitRuleCount}
              </p>
              <p className="mt-1 text-xs text-stone">Verified pairings in DB</p>
            </div>
            <div className="rounded-2xl border border-sand bg-white p-5">
              <p className="text-xs uppercase tracking-wider text-stone">Demo Orders</p>
              <p className="mt-1 font-serif text-3xl font-semibold text-charcoal">
                {stats.totalDemoOrders}
              </p>
              <p className="mt-1 text-xs text-stone">
                {money(stats.totalDemoRevenueCents)} total demo value
              </p>
            </div>
            <div className="rounded-2xl border border-sand bg-white p-5">
              <p className="text-xs uppercase tracking-wider text-stone">
                Active Subscriptions
              </p>
              <p className="mt-1 font-serif text-3xl font-semibold text-charcoal">
                {stats.activeSubscriptions}
              </p>
              <p className="mt-1 text-xs text-stone">
                {money(stats.quarterlyRecurringRevenueCents)} / quarter
              </p>
            </div>
          </section>
        )}

        {/* Tab Navigation */}
        <nav
          aria-label="Admin sections"
          className="flex flex-wrap items-center gap-2 border-b border-sand pb-3"
        >
          {(
            [
              { id: "products", label: "Products & Variants", icon: Package },
              { id: "fit-rules", label: "Fit Rules Matrix", icon: Grid },
              { id: "seasons", label: "Seasonal Collections", icon: Calendar },
              { id: "orders", label: "Demo Orders & Subscriptions", icon: ShoppingBag },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
                activeTab === id
                  ? "bg-charcoal text-ivory"
                  : "text-stone hover:bg-linen hover:text-charcoal"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>

        {/* Tab Content */}
        {activeTab === "products" && (
          <ProductsTab
            products={products}
            variants={variants}
            onRefresh={loadAll}
            onNotify={notify}
          />
        )}
        {activeTab === "fit-rules" && (
          <FitRulesTab
            variants={variants}
            fitRules={fitRules}
            onRefresh={loadAll}
            onNotify={notify}
          />
        )}
        {activeTab === "seasons" && (
          <SeasonsTab seasons={seasons} onRefresh={loadAll} onNotify={notify} />
        )}
        {activeTab === "orders" && (
          <OrdersSubscriptionsTab
            orders={orders}
            subscriptions={subscriptions}
            onRefresh={loadAll}
            onNotify={notify}
          />
        )}
      </main>
    </div>
  );
}
