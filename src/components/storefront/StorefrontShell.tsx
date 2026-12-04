"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Menu,
  ShoppingBag,
  Sparkles,
  X,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import { CartProvider, useCart } from "./CartProvider";
import { StylistSearchBar } from "./StylistSearchBar";

const NAV_LINKS = [
  { href: "/starter-set", label: "Starter Set" },
  { href: "/covers", label: "Shop Covers" },
  { href: "/subscriptions", label: "Quarterly Club" },
  { href: "/subscriptions/manage", label: "Manage Plan" },
];

export function StorefrontShell({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <StorefrontChrome>{children}</StorefrontChrome>
    </CartProvider>
  );
}

function StorefrontChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { lines, summary, toastMessage, dismissToast } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [stylistOpen, setStylistOpen] = useState(false);

  const badgeCount =
    summary.itemCount > 0
      ? summary.itemCount
      : lines.reduce((sum, line) => sum + line.quantity, 0);

  useEffect(() => {
    setMobileMenuOpen(false);
    setStylistOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen && !stylistOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        setStylistOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen, stylistOpen]);

  const handleHeaderStylistSearch = (query: string) => {
    setStylistOpen(false);
    router.push(`/covers?aiQuery=${encodeURIComponent(query)}`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-charcoal overflow-x-clip">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-charcoal focus:text-ivory focus:px-4 focus:py-2 focus:text-sm focus:rounded"
      >
        Skip to main content
      </a>

      {/* Subtle announcement bar */}
      <div className="bg-charcoal text-ivory/90 text-[11px] sm:text-xs tracking-[0.14em] uppercase py-2 px-4 text-center">
        <span className="inline-block">
          Buy the insert once &middot; Tailored covers guaranteed to fit every
          season
        </span>
      </div>

      {/* Primary Header */}
      <header className="sticky top-0 z-40 bg-ivory/95 backdrop-blur-md border-b border-sand">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
          {/* Mobile menu toggle */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className="p-2 -ml-2 text-charcoal hover:text-olive transition-colors rounded"
            >
              <Menu className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          {/* Brand Wordmark */}
          <Link
            href="/"
            className="font-serif text-lg sm:text-2xl tracking-[0.06em] font-medium text-charcoal hover:text-olive transition-colors whitespace-nowrap min-w-0 truncate"
          >
            Case &amp; Pillow
          </Link>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-8"
          >
            {NAV_LINKS.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/" && pathname?.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-sm tracking-wide transition-colors py-1 border-b-2 ${
                    isActive
                      ? "text-charcoal border-olive font-medium"
                      : "text-stone border-transparent hover:text-charcoal hover:border-sand"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Actions: AI Stylist & Cart */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setStylistOpen((prev) => !prev)}
              aria-expanded={stylistOpen}
              aria-controls="header-ai-stylist-panel"
              aria-label={
                stylistOpen ? "Close AI Stylist search" : "Open AI Stylist search"
              }
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-full border text-sm transition-colors ${
                stylistOpen
                  ? "bg-olive text-ivory border-olive font-medium"
                  : "bg-ivory text-charcoal border-sand hover:border-olive/60 hover:bg-linen"
              }`}
            >
              <Sparkles
                className={`w-4 h-4 shrink-0 ${
                  stylistOpen ? "text-ivory" : "text-olive"
                }`}
                aria-hidden="true"
              />
              <span className="hidden sm:inline font-medium whitespace-nowrap">
                AI Stylist
              </span>
            </button>

            <Link
              href="/cart"
              aria-label={`Shopping bag with ${badgeCount} ${
                badgeCount === 1 ? "item" : "items"
              }`}
              className="relative inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-2 rounded-full border border-sand bg-linen/70 hover:bg-linen hover:border-olive/50 text-charcoal transition-colors text-sm"
            >
              <ShoppingBag className="w-4 h-4 text-charcoal" aria-hidden="true" />
              <span className="hidden sm:inline font-medium">Bag</span>
              <span
                className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-medium rounded-full ${
                  badgeCount > 0
                    ? "bg-olive text-ivory"
                    : "bg-sand text-charcoal"
                }`}
              >
                {badgeCount}
              </span>
            </Link>
          </div>
        </div>

        {/* Inline Slide-Down AI Stylist Search Bar */}
        {stylistOpen && (
          <div
            id="header-ai-stylist-panel"
            role="region"
            aria-label="AI Stylist search"
            className="border-t border-sand bg-linen/95 backdrop-blur-md"
          >
            <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-olive-dark flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>AI Stylist &middot; Filter the catalog by mood or season</span>
                </p>
                <button
                  type="button"
                  onClick={() => setStylistOpen(false)}
                  aria-label="Close AI Stylist panel"
                  className="p-1 text-stone hover:text-charcoal rounded"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <StylistSearchBar
                variant="header"
                autoFocus
                showExamplePills
                idPrefix="header-stylist"
                onSearch={handleHeaderStylistSearch}
              />
            </div>
          </div>
        )}
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          id="mobile-nav-drawer"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="fixed inset-0 z-50 lg:hidden flex"
        >
          <div
            className="fixed inset-0 bg-charcoal/40 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[85vw] max-w-xs bg-ivory h-full shadow-2xl border-r border-sand flex flex-col">
            <div className="flex items-center justify-between px-5 h-16 border-b border-sand">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="font-serif text-xl tracking-[0.06em] text-charcoal"
              >
                Case &amp; Pillow
              </Link>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 -mr-2 text-stone hover:text-charcoal rounded"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <nav
              aria-label="Mobile menu links"
              className="flex-1 overflow-y-auto px-5 py-6 space-y-1"
            >
              <Link
                href="/"
                className={`block py-3 px-3 rounded-lg text-base font-medium ${
                  pathname === "/"
                    ? "bg-linen text-charcoal"
                    : "text-stone hover:bg-linen/60 hover:text-charcoal"
                }`}
              >
                Home
              </Link>
              {NAV_LINKS.map((item) => {
                const isActive =
                  pathname === item.href ||
                  pathname?.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`block py-3 px-3 rounded-lg text-base font-medium ${
                      isActive
                        ? "bg-linen text-charcoal"
                        : "text-stone hover:bg-linen/60 hover:text-charcoal"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div className="pt-4 mt-4 border-t border-sand space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setStylistOpen(true);
                  }}
                  className="w-full flex items-center justify-between py-3 px-3 rounded-lg bg-olive-muted/80 text-olive-dark text-sm font-medium hover:bg-olive-muted transition-colors"
                >
                  <span className="inline-flex items-center gap-2">
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>Ask AI Stylist</span>
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <Link
                  href="/cart"
                  className="flex items-center justify-between py-3 px-3 rounded-lg bg-charcoal text-ivory text-sm font-medium"
                >
                  <span>View Bag ({badgeCount})</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </nav>
            <div className="p-5 border-t border-sand text-xs text-stone">
              Demo storefront &middot; No real payments collected.
            </div>
          </div>
        </div>
      )}

      {/* Accessible Live Cart Toast */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 pointer-events-none flex justify-end"
      >
        {toastMessage && (
          <div className="pointer-events-auto max-w-md w-full sm:w-auto bg-charcoal text-ivory px-4 py-3 rounded-xl shadow-xl border border-stone/30 flex items-center gap-3">
            <CheckCircle2
              className="w-5 h-5 text-olive-light shrink-0"
              aria-hidden="true"
            />
            <p className="text-sm leading-snug flex-1">{toastMessage}</p>
            <Link
              href="/cart"
              className="text-xs font-semibold uppercase tracking-wider text-terracotta-light hover:text-ivory whitespace-nowrap underline underline-offset-4"
            >
              View bag
            </Link>
            <button
              type="button"
              onClick={dismissToast}
              aria-label="Dismiss notification"
              className="p-1 text-ivory/70 hover:text-ivory rounded"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Main Content */}
      <main id="main-content" className="flex-1 min-w-0">
        {children}
      </main>

      {/* Editorial Footer */}
      <footer className="bg-linen border-t border-sand mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
            <div className="space-y-3 sm:col-span-2 lg:col-span-1">
              <p className="font-serif text-2xl tracking-[0.05em] text-charcoal">
                Case &amp; Pillow
              </p>
              <p className="text-sm text-stone leading-relaxed max-w-xs">
                Heirloom pillow inserts crafted once, paired with seasonal
                natural-fiber covers tailored to fit with zero guesswork.
              </p>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-charcoal mb-3">
                Shop
              </h2>
              <ul className="space-y-2.5 text-sm text-stone">
                <li>
                  <Link
                    href="/starter-set"
                    className="hover:text-charcoal transition-colors"
                  >
                    Build a Starter Set
                  </Link>
                </li>
                <li>
                  <Link
                    href="/covers"
                    className="hover:text-charcoal transition-colors"
                  >
                    All Seasonal Covers
                  </Link>
                </li>
                <li>
                  <Link
                    href="/subscriptions"
                    className="hover:text-charcoal transition-colors"
                  >
                    Quarterly Cover Club
                  </Link>
                </li>
                <li>
                  <Link
                    href="/cart"
                    className="hover:text-charcoal transition-colors"
                  >
                    Shopping Bag
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-charcoal mb-3">
                Seasons
              </h2>
              <ul className="space-y-2.5 text-sm text-stone">
                <li>
                  <Link
                    href="/covers?season=spring"
                    className="hover:text-charcoal transition-colors"
                  >
                    Spring Atelier
                  </Link>
                </li>
                <li>
                  <Link
                    href="/covers?season=summer"
                    className="hover:text-charcoal transition-colors"
                  >
                    Summer Sunlit
                  </Link>
                </li>
                <li>
                  <Link
                    href="/covers?season=fall"
                    className="hover:text-charcoal transition-colors"
                  >
                    Fall Hearth
                  </Link>
                </li>
                <li>
                  <Link
                    href="/covers?season=winter"
                    className="hover:text-charcoal transition-colors"
                  >
                    Winter Sanctuary
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-charcoal mb-3">
                Account &amp; Demo
              </h2>
              <ul className="space-y-2.5 text-sm text-stone">
                <li>
                  <Link
                    href="/subscriptions/manage"
                    className="hover:text-charcoal transition-colors"
                  >
                    Manage Demo Subscription
                  </Link>
                </li>
                <li>
                  <Link
                    href="/checkout"
                    className="hover:text-charcoal transition-colors"
                  >
                    Demo Checkout
                  </Link>
                </li>
                <li>
                  <Link
                    href="/admin"
                    className="text-stone/80 hover:text-charcoal transition-colors"
                  >
                    Atelier Admin
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-sand flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-stone">
            <p>
              &copy; {new Date().getFullYear()} Case &amp; Pillow. Editorial
              home textile storefront.
            </p>
            <p>
              Demo commerce environment &mdash; no real payment credentials are
              collected or charged.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
