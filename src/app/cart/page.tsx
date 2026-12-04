import type { Metadata } from "next";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { CartClient } from "@/components/storefront/CartClient";

export const metadata: Metadata = {
  title: "Shopping Bag — Case & Pillow",
  description:
    "Review your pillow inserts, compatible seasonal covers, and quarterly subscriptions before demo checkout.",
};

export default function CartPage() {
  return (
    <StorefrontShell>
      <CartClient />
    </StorefrontShell>
  );
}
