import type { Metadata } from "next";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { ManageSubscriptionsClient } from "@/components/storefront/ManageSubscriptionsClient";

export const metadata: Metadata = {
  title: "Manage Demo Subscriptions — Case & Pillow",
  description:
    "Skip, pause, resume, or cancel persisted demo Quarterly Cover Club subscriptions.",
};

export default function ManageSubscriptionsPage() {
  return (
    <StorefrontShell>
      <ManageSubscriptionsClient />
    </StorefrontShell>
  );
}
