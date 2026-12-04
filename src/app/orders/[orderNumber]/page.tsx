import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { OrderConfirmationClient } from "@/components/storefront/OrderConfirmationClient";

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;

  return (
    <StorefrontShell>
      <OrderConfirmationClient orderNumber={orderNumber} />
    </StorefrontShell>
  );
}
