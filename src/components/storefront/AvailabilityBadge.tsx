"use client";

import React from "react";
import type { AvailabilityStatus } from "@/lib/contracts";
import { getAvailabilityMeta } from "@/lib/storefront/format";

export function AvailabilityBadge({
  status,
  stockQuantity,
  className = "",
}: {
  status: AvailabilityStatus;
  stockQuantity?: number;
  className?: string;
}) {
  const meta = getAvailabilityMeta(status);
  const label =
    status === "low_stock" && typeof stockQuantity === "number" && stockQuantity > 0
      ? `Only ${stockQuantity} left`
      : meta.label;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${meta.badgeClass} ${className}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotClass}`}
        aria-hidden="true"
      />
      <span>{label}</span>
    </span>
  );
}
