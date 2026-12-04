"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Lock,
  ShieldCheck,
} from "lucide-react";
import type { CheckoutCustomerInfo } from "@/lib/contracts";
import { submitCheckout } from "@/lib/storefront/api";
import {
  formatMoneyExact,
  generateId,
  rememberDemoCheckoutRefs,
} from "@/lib/storefront/format";
import { useCart } from "./CartProvider";

export function CheckoutClient() {
  const router = useRouter();
  const {
    lines,
    validatedLines,
    issues,
    summary,
    isValid,
    isHydrated,
    isValidating,
    clearCart,
  } = useCart();

  const [form, setForm] = useState<CheckoutCustomerInfo>({
    fullName: "",
    email: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    postalCode: "",
  });

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof CheckoutCustomerInfo, string>>
  >({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Stable idempotencyKey per cart signature (only regenerated if cart contents change)
  const cartSignature = useMemo(() => JSON.stringify(lines), [lines]);
  const idempotencyRef = useRef<{ sig: string; key: string }>({
    sig: "",
    key: "",
  });
  if (idempotencyRef.current.sig !== cartSignature) {
    idempotencyRef.current = {
      sig: cartSignature,
      key: generateId("idem"),
    };
  }

  const updateField = (
    field: keyof CheckoutCustomerInfo,
    value: string
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof CheckoutCustomerInfo, string>> = {};
    if (!form.fullName.trim()) {
      errors.fullName = "Please enter your full name.";
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errors.email = "Please enter a valid email address.";
    }
    if (!form.addressLine1.trim()) {
      errors.addressLine1 = "Please enter a street address.";
    }
    if (!form.city.trim()) {
      errors.city = "Please enter a city.";
    }
    if (!form.state.trim()) {
      errors.state = "Please enter a state or region.";
    }
    if (!form.postalCode.trim()) {
      errors.postalCode = "Please enter a postal code.";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!validateForm()) return;
    if (!isValid || lines.length === 0) {
      setSubmitError(
        "Please resolve all bag validation issues before placing your demo order."
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await submitCheckout({
        idempotencyKey: idempotencyRef.current.key,
        customer: {
          fullName: form.fullName.trim(),
          email: form.email.trim(),
          addressLine1: form.addressLine1.trim(),
          addressLine2: form.addressLine2?.trim() || undefined,
          city: form.city.trim(),
          state: form.state.trim(),
          postalCode: form.postalCode.trim(),
        },
        lines,
      });

      rememberDemoCheckoutRefs({
        orderNumber: response.order.orderNumber,
        email: response.order.customerEmail,
        subscriptionNumbers: response.order.subscriptions.map(
          (s) => s.subscriptionNumber
        ),
      });

      clearCart();
      router.push(
        `/orders/${encodeURIComponent(response.order.orderNumber)}`
      );
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Demo checkout failed. Please try again."
      );
      setSubmitting(false);
    }
  };

  if (!isHydrated) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-96 bg-linen rounded-3xl animate-pulse" />
      </div>
    );
  }

  if (lines.length === 0 && !submitting) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <h1 className="font-serif text-4xl text-charcoal">
          Your bag is empty
        </h1>
        <p className="text-sm text-stone">
          Add an insert, cover, or quarterly subscription before proceeding to
          demo checkout.
        </p>
        <Link
          href="/starter-set"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-charcoal text-ivory text-sm font-medium"
        >
          <span>Build a starter set</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Prominent Demo Checkout Banner */}
      <div
        role="region"
        aria-label="Demo checkout notice"
        className="bg-olive-muted/85 border-2 border-olive/40 rounded-2xl p-4 sm:p-5 flex items-start gap-3"
      >
        <ShieldCheck
          className="w-5 h-5 text-olive-dark shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-0.5 text-xs sm:text-sm text-charcoal">
          <p className="font-semibold text-olive-dark">
            Demo Checkout &mdash; No real payment details collected or charged
          </p>
          <p className="text-charcoal/85">
            This demo order confirms immediately without requesting any credit
            card, CVV, or bank information. Any quarterly subscriptions created
            here can be managed under Manage Plan.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/cart"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone hover:text-charcoal mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Return to bag</span>
          </Link>
          <h1 className="font-serif text-3xl sm:text-5xl font-medium text-charcoal">
            Demo Checkout
          </h1>
        </div>
      </div>

      {issues.length > 0 && (
        <div
          role="alert"
          className="bg-terracotta-muted border border-terracotta rounded-2xl p-4 flex items-start gap-3 text-sm text-charcoal"
        >
          <AlertTriangle
            className="w-5 h-5 text-terracotta-dark shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">
              Your bag has validation issues that must be resolved first
            </p>
            <ul className="list-disc pl-5 mt-1 text-xs space-y-0.5">
              {issues.map((iss, idx) => (
                <li key={`${iss.lineId}-${idx}`}>{iss.message}</li>
              ))}
            </ul>
            <Link
              href="/cart"
              className="inline-block mt-2 text-xs font-semibold underline text-terracotta-dark"
            >
              Return to bag to fix items
            </Link>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-8 items-start">
        {/* LEFT: Contact & Shipping Form (NO payment fields) */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          noValidate
          className="bg-ivory border border-sand rounded-2xl p-5 sm:p-7 space-y-6"
        >
          <div className="space-y-1 border-b border-sand pb-4">
            <h2 className="font-serif text-2xl font-medium text-charcoal">
              Demo Contact &amp; Shipping Details
            </h2>
            <p className="text-xs text-stone">
              Used solely to generate your demo confirmation and link demo
              subscriptions.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="checkout-full-name"
                className="block text-xs font-semibold uppercase tracking-[0.14em] text-charcoal"
              >
                Full name <span aria-hidden="true">*</span>
              </label>
              <input
                id="checkout-full-name"
                name="fullName"
                type="text"
                autoComplete="name"
                required
                value={form.fullName}
                onChange={(e) => updateField("fullName", e.target.value)}
                aria-invalid={Boolean(fieldErrors.fullName)}
                aria-describedby={
                  fieldErrors.fullName ? "err-full-name" : undefined
                }
                placeholder="Claire Mercer"
                className="w-full rounded-xl border border-sand bg-ivory px-3.5 py-2.5 text-sm text-charcoal"
              />
              {fieldErrors.fullName && (
                <p id="err-full-name" className="text-xs text-terracotta-dark">
                  {fieldErrors.fullName}
                </p>
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="checkout-email"
                className="block text-xs font-semibold uppercase tracking-[0.14em] text-charcoal"
              >
                Email address <span aria-hidden="true">*</span>
              </label>
              <input
                id="checkout-email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={(e) => updateField("email", e.target.value)}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "err-email" : undefined}
                placeholder="claire@example.com"
                className="w-full rounded-xl border border-sand bg-ivory px-3.5 py-2.5 text-sm text-charcoal"
              />
              {fieldErrors.email && (
                <p id="err-email" className="text-xs text-terracotta-dark">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="checkout-address1"
                className="block text-xs font-semibold uppercase tracking-[0.14em] text-charcoal"
              >
                Street address <span aria-hidden="true">*</span>
              </label>
              <input
                id="checkout-address1"
                name="addressLine1"
                type="text"
                autoComplete="address-line1"
                required
                value={form.addressLine1}
                onChange={(e) => updateField("addressLine1", e.target.value)}
                aria-invalid={Boolean(fieldErrors.addressLine1)}
                aria-describedby={
                  fieldErrors.addressLine1 ? "err-address1" : undefined
                }
                placeholder="412 Mercer St"
                className="w-full rounded-xl border border-sand bg-ivory px-3.5 py-2.5 text-sm text-charcoal"
              />
              {fieldErrors.addressLine1 && (
                <p id="err-address1" className="text-xs text-terracotta-dark">
                  {fieldErrors.addressLine1}
                </p>
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <label
                htmlFor="checkout-address2"
                className="block text-xs font-semibold uppercase tracking-[0.14em] text-charcoal"
              >
                Apartment, suite, etc. (optional)
              </label>
              <input
                id="checkout-address2"
                name="addressLine2"
                type="text"
                autoComplete="address-line2"
                value={form.addressLine2 ?? ""}
                onChange={(e) => updateField("addressLine2", e.target.value)}
                placeholder="Apt 4B"
                className="w-full rounded-xl border border-sand bg-ivory px-3.5 py-2.5 text-sm text-charcoal"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="checkout-city"
                className="block text-xs font-semibold uppercase tracking-[0.14em] text-charcoal"
              >
                City <span aria-hidden="true">*</span>
              </label>
              <input
                id="checkout-city"
                name="city"
                type="text"
                autoComplete="address-level2"
                required
                value={form.city}
                onChange={(e) => updateField("city", e.target.value)}
                aria-invalid={Boolean(fieldErrors.city)}
                aria-describedby={fieldErrors.city ? "err-city" : undefined}
                placeholder="Portland"
                className="w-full rounded-xl border border-sand bg-ivory px-3.5 py-2.5 text-sm text-charcoal"
              />
              {fieldErrors.city && (
                <p id="err-city" className="text-xs text-terracotta-dark">
                  {fieldErrors.city}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-state"
                  className="block text-xs font-semibold uppercase tracking-[0.14em] text-charcoal"
                >
                  State <span aria-hidden="true">*</span>
                </label>
                <input
                  id="checkout-state"
                  name="state"
                  type="text"
                  autoComplete="address-level1"
                  required
                  value={form.state}
                  onChange={(e) => updateField("state", e.target.value)}
                  aria-invalid={Boolean(fieldErrors.state)}
                  aria-describedby={fieldErrors.state ? "err-state" : undefined}
                  placeholder="OR"
                  className="w-full rounded-xl border border-sand bg-ivory px-3.5 py-2.5 text-sm text-charcoal"
                />
                {fieldErrors.state && (
                  <p id="err-state" className="text-xs text-terracotta-dark">
                    {fieldErrors.state}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="checkout-postal"
                  className="block text-xs font-semibold uppercase tracking-[0.14em] text-charcoal"
                >
                  Postal code <span aria-hidden="true">*</span>
                </label>
                <input
                  id="checkout-postal"
                  name="postalCode"
                  type="text"
                  autoComplete="postal-code"
                  required
                  value={form.postalCode}
                  onChange={(e) => updateField("postalCode", e.target.value)}
                  aria-invalid={Boolean(fieldErrors.postalCode)}
                  aria-describedby={
                    fieldErrors.postalCode ? "err-postal" : undefined
                  }
                  placeholder="97205"
                  className="w-full rounded-xl border border-sand bg-ivory px-3.5 py-2.5 text-sm text-charcoal"
                />
                {fieldErrors.postalCode && (
                  <p id="err-postal" className="text-xs text-terracotta-dark">
                    {fieldErrors.postalCode}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Explicit Demo Payment Statement */}
          <div className="bg-linen/80 border border-sand rounded-xl p-4 flex items-center gap-3 text-xs text-stone">
            <Lock className="w-4 h-4 text-olive shrink-0" aria-hidden="true" />
            <span>
              <strong className="text-charcoal font-medium">
                Demo Payment Gateway active:
              </strong>{" "}
              No payment method required. Clicking below records a confirmed
              demo order without charging any card or bank account.
            </span>
          </div>

          {submitError && (
            <div
              role="alert"
              className="bg-terracotta-muted border border-terracotta rounded-xl px-4 py-3 text-xs sm:text-sm text-terracotta-dark"
            >
              {submitError}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !isValid || isValidating}
            className="w-full inline-flex items-center justify-center gap-2 py-4 px-6 rounded-full bg-charcoal text-ivory text-sm font-medium hover:bg-olive-dark transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span>
              {submitting
                ? "Confirming demo order…"
                : `Place demo order (${formatMoneyExact(
                    summary.dueTodayCents
                  )} due today)`}
            </span>
            {!submitting && <ArrowRight className="w-4 h-4" aria-hidden="true" />}
          </button>
        </form>

        {/* RIGHT: Itemized Summary */}
        <aside
          aria-label="Demo checkout order summary"
          className="sticky top-24 bg-linen/85 border border-sand rounded-2xl p-6 space-y-5"
        >
          <h2 className="font-serif text-2xl font-medium text-charcoal border-b border-sand pb-3">
            Order summary
          </h2>

          <ul className="space-y-3 text-sm">
            {validatedLines.map((line) => (
              <li
                key={line.id}
                className="flex items-start justify-between gap-3 bg-ivory border border-sand/80 rounded-xl p-3"
              >
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-olive-dark">
                    {line.isRecurring
                      ? "Quarterly subscription"
                      : line.type === "insert"
                      ? "One-time insert"
                      : "One-time cover"}
                  </p>
                  <p className="font-medium text-charcoal leading-snug">
                    {line.title}
                  </p>
                  <p className="text-xs text-stone">
                    Qty {line.quantity} &middot; {line.subtitle}
                  </p>
                </div>
                <p className="font-semibold text-charcoal whitespace-nowrap">
                  {formatMoneyExact(line.lineTotalCents)}
                </p>
              </li>
            ))}
          </ul>

          <dl className="border-t border-sand pt-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between text-stone">
              <dt>One-time items</dt>
              <dd className="text-charcoal font-medium">
                {formatMoneyExact(summary.oneTimeSubtotalCents)}
              </dd>
            </div>
            {summary.subscriptionDueTodayCents > 0 && (
              <div className="flex items-center justify-between text-stone">
                <dt>First quarterly shipment</dt>
                <dd className="text-charcoal font-medium">
                  {formatMoneyExact(summary.subscriptionDueTodayCents)}
                </dd>
              </div>
            )}
            <div className="flex items-baseline justify-between pt-2.5 border-t border-sand">
              <dt className="font-semibold text-charcoal">Due today</dt>
              <dd className="font-serif text-3xl font-semibold text-charcoal">
                {formatMoneyExact(summary.dueTodayCents)}
              </dd>
            </div>
            <div className="bg-ivory border border-sand rounded-xl p-3 flex items-baseline justify-between gap-2">
              <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-terracotta-dark">
                Recurs every 3 months
              </dt>
              <dd className="font-semibold text-charcoal">
                {formatMoneyExact(summary.recurringQuarterlyCents)}
              </dd>
            </div>
          </dl>
        </aside>
      </div>
    </div>
  );
}
