import crypto from "node:crypto";
import type {
  PaymentChargeRequest,
  PaymentChargeResult,
  PaymentGateway,
  PaymentSubscriptionRequest,
  PaymentSubscriptionResult,
} from "@/lib/contracts";

/**
 * Simulated payment gateway for demo checkouts and recurring subscriptions.
 * Never collects, transmits, or stores real payment card data.
 */
export class DemoPaymentGateway implements PaymentGateway {
  readonly providerName = "demo";
  readonly isDemo = true;

  async chargeOneTime(input: PaymentChargeRequest): Promise<PaymentChargeResult> {
    if (input.amountCents < 0) {
      return {
        provider: this.providerName,
        transactionId: "",
        status: "failed",
        amountCents: input.amountCents,
        currency: input.currency,
        isDemo: true,
        processedAt: new Date().toISOString(),
        errorMessage: "Charge amount cannot be negative.",
      };
    }

    const digest = crypto
      .createHash("sha256")
      .update(`${input.idempotencyKey}:${input.amountCents}:${input.customerEmail}`)
      .digest("hex")
      .slice(0, 16);

    return {
      provider: this.providerName,
      transactionId: `demo_chg_${digest}`,
      status: "succeeded",
      amountCents: input.amountCents,
      currency: input.currency,
      isDemo: true,
      processedAt: new Date().toISOString(),
    };
  }

  async createSubscription(
    input: PaymentSubscriptionRequest
  ): Promise<PaymentSubscriptionResult> {
    const nextBilling = new Date();
    nextBilling.setUTCMonth(nextBilling.getUTCMonth() + input.billingIntervalMonths);

    const suffix = crypto.randomBytes(8).toString("hex");

    return {
      provider: this.providerName,
      externalSubscriptionId: `demo_sub_${suffix}`,
      status: "active",
      amountCentsPerInterval: input.amountCentsPerInterval,
      billingIntervalMonths: input.billingIntervalMonths,
      currency: input.currency,
      isDemo: true,
      nextBillingDateIso: nextBilling.toISOString(),
      processedAt: new Date().toISOString(),
    };
  }

  async cancelSubscription(
    externalSubscriptionId: string
  ): Promise<{ canceled: boolean; canceledAt: string }> {
    return {
      canceled: Boolean(externalSubscriptionId || true),
      canceledAt: new Date().toISOString(),
    };
  }
}

let cachedGateway: PaymentGateway | null = null;

/**
 * Factory for the active PaymentGateway.
 * Defaults to DemoPaymentGateway; swap in a production provider (e.g. Stripe)
 * here based on PAYMENT_PROVIDER without touching route or order logic.
 */
export function getPaymentGateway(): PaymentGateway {
  if (cachedGateway) return cachedGateway;

  const provider = (process.env.PAYMENT_PROVIDER || "demo").toLowerCase();
  switch (provider) {
    case "demo":
    default:
      cachedGateway = new DemoPaymentGateway();
      return cachedGateway;
  }
}
