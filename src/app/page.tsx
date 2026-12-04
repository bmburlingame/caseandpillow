import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { HomeClient } from "@/components/storefront/HomeClient";

export default function HomePage() {
  return (
    <StorefrontShell>
      <HomeClient />
    </StorefrontShell>
  );
}
