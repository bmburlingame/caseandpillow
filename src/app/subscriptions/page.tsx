import type { Metadata } from "next";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { SubscriptionsClient } from "@/components/storefront/SubscriptionsClient";

export const metadata: Metadata = {
  title: "Quarterly Cover Club — Case & Pillow",
  description:
    "Configure your quarterly pillow cover subscription by insert size and cover count with previews of all four seasons.",
};

export default function SubscriptionsPage() {
  return (
    <StorefrontShell>
      <SubscriptionsClient />
    </StorefrontShell>
  );
}
