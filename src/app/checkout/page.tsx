import type { Metadata } from "next";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { CheckoutClient } from "@/components/storefront/CheckoutClient";

export const metadata: Metadata = {
  title: "Demo Checkout — Case & Pillow",
  description:
    "Complete your Case & Pillow demo order with no real payment credentials collected or charged.",
};

export default function CheckoutPage() {
  return (
    <StorefrontShell>
      <CheckoutClient />
    </StorefrontShell>
  );
}
