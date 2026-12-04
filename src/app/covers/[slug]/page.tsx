import React, { Suspense } from "react";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { CoverDetailClient } from "@/components/storefront/CoverDetailClient";

export default async function CoverDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return (
    <StorefrontShell>
      <Suspense
        fallback={
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="h-96 bg-linen rounded-3xl animate-pulse" />
          </div>
        }
      >
        <CoverDetailClient slug={slug} />
      </Suspense>
    </StorefrontShell>
  );
}
