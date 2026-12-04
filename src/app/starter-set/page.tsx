import type { Metadata } from "next";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { StarterSetBuilder } from "@/components/storefront/StarterSetBuilder";

export const metadata: Metadata = {
  title: "Build a Starter Set — Case & Pillow",
  description:
    "Choose your heirloom pillow insert size and pair with explicitly compatible seasonal covers.",
};

export default function StarterSetPage() {
  return (
    <StorefrontShell>
      <StarterSetBuilder />
    </StorefrontShell>
  );
}
