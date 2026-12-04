import React, { Suspense } from "react";
import type { Metadata } from "next";
import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { CoverShopClient } from "@/components/storefront/CoverShopClient";

export const metadata: Metadata = {
  title: "Shop Seasonal Covers — Case & Pillow",
  description:
    "Browse interchangeable throw pillow covers with our built-in AI Stylist filter, or refine by compatible insert size, season, color, and natural fiber material.",
};

export default function CoversPage() {
  return (
    <StorefrontShell>
      <Suspense
        fallback={
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            <div className="h-10 w-64 bg-linen rounded-lg animate-pulse mb-6" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-96 bg-linen rounded-2xl animate-pulse border border-sand"
                />
              ))}
            </div>
          </div>
        }
      >
        <CoverShopClient />
      </Suspense>
    </StorefrontShell>
  );
}
