"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Sparkles } from "lucide-react";
import type { CoverProduct } from "@/lib/contracts";
import { formatMoney, SEASON_META } from "@/lib/storefront/format";
import { AvailabilityBadge } from "./AvailabilityBadge";

interface CoverCardProps {
  cover: CoverProduct;
  selectedInsertId?: string;
}

export function CoverCard({ cover, selectedInsertId }: CoverCardProps) {
  const defaultIdx = (() => {
    if (selectedInsertId) {
      const matchIdx = cover.variants.findIndex(
        (v) =>
          v.compatibleInsertVariantIds.includes(selectedInsertId) &&
          v.availability !== "out_of_stock" &&
          v.stockQuantity > 0
      );
      if (matchIdx >= 0) return matchIdx;
      const anyMatchIdx = cover.variants.findIndex((v) =>
        v.compatibleInsertVariantIds.includes(selectedInsertId)
      );
      if (anyMatchIdx >= 0) return anyMatchIdx;
    }
    const inStockIdx = cover.variants.findIndex(
      (v) => v.availability !== "out_of_stock" && v.stockQuantity > 0
    );
    return inStockIdx >= 0 ? inStockIdx : 0;
  })();

  const [selectedVariantIdx, setSelectedVariantIdx] = useState(defaultIdx);
  const [showFabricCloseUp, setShowFabricCloseUp] = useState(false);

  const activeVariant =
    cover.variants[selectedVariantIdx] ?? cover.variants[0] ?? null;

  const getVariantSizeHint = (variantId: string): string => {
    const v = cover.variants.find((item) => item.id === variantId);
    if (!v) return "";
    const matched = cover.compatibleInserts
      .filter((ins) => v.compatibleInsertVariantIds.includes(ins.id))
      .map((ins) => ins.sizeLabel);
    return matched.join(", ");
  };

  const displayImage = showFabricCloseUp
    ? activeVariant?.fabricCloseUpUrl || cover.fabricImageUrl
    : activeVariant?.imageUrl || cover.roomImageUrl;

  const seasonInfo = SEASON_META[cover.season];
  const detailHref = selectedInsertId
    ? `/covers/${cover.slug}?insertVariantId=${encodeURIComponent(
        selectedInsertId
      )}`
    : `/covers/${cover.slug}`;

  return (
    <article className="group bg-ivory border border-sand rounded-2xl overflow-hidden flex flex-col transition-all duration-300 hover:border-olive/50 hover:shadow-md">
      {/* Image stage */}
      <div className="relative aspect-square bg-linen overflow-hidden">
        <Link href={detailHref} className="block w-full h-full">
          <Image
            src={displayImage}
            alt={
              showFabricCloseUp
                ? `Macro fabric weave close-up of ${cover.name} in ${
                    activeVariant?.colorName ?? cover.material
                  }`
                : `${cover.name} in ${
                    activeVariant?.colorName ?? cover.material
                  }`
            }
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </Link>

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2 pointer-events-none">
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium tracking-wide bg-ivory/95 text-charcoal border border-sand/90 backdrop-blur-sm">
            Cover only
          </span>
          <AvailabilityBadge
            status={activeVariant?.availability ?? cover.availability}
            stockQuantity={activeVariant?.stockQuantity}
            className="backdrop-blur-sm"
          />
        </div>

        {/* Fabric close-up toggle */}
        <button
          type="button"
          onClick={() => setShowFabricCloseUp((prev) => !prev)}
          aria-pressed={showFabricCloseUp}
          aria-label={
            showFabricCloseUp
              ? `Show room view for ${cover.name}`
              : `Inspect fabric close-up for ${cover.name}`
          }
          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-medium bg-charcoal/85 text-ivory hover:bg-charcoal transition-colors backdrop-blur-sm"
        >
          <Sparkles className="w-3 h-3" aria-hidden="true" />
          <span>{showFabricCloseUp ? "Pillow view" : "Fabric weave"}</span>
        </button>
      </div>

      {/* Content */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col gap-3 min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.16em] text-stone">
              {seasonInfo.label} &middot; {cover.material}
            </p>
            <h3 className="font-serif text-xl font-medium text-charcoal mt-0.5 leading-snug">
              <Link
                href={detailHref}
                className="hover:text-olive transition-colors"
              >
                {cover.name}
              </Link>
            </h3>
          </div>
          <p className="text-base font-semibold text-charcoal whitespace-nowrap pt-1">
            {formatMoney(activeVariant?.priceCents ?? cover.minPriceCents)}
          </p>
        </div>

        {/* Accessible Color Swatches */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label={`Color options for ${cover.name}`}
            className="flex items-center gap-1.5"
          >
            {cover.variants.map((variant, idx) => {
              const selected = idx === selectedVariantIdx;
              const soldOut =
                variant.availability === "out_of_stock" ||
                variant.stockQuantity <= 0;
              const sizeHint = getVariantSizeHint(variant.id);
              const label = sizeHint
                ? `${variant.colorName} · ${sizeHint}`
                : variant.colorName;
              return (
                <button
                  key={variant.id}
                  type="button"
                  onClick={() => setSelectedVariantIdx(idx)}
                  aria-label={`${label}${soldOut ? " (Sold out)" : ""}`}
                  aria-pressed={selected}
                  title={`${label}${soldOut ? " — Sold out" : ""}`}
                  className={`relative w-6 h-6 rounded-full border transition-all ${
                    selected
                      ? "ring-2 ring-offset-2 ring-olive border-charcoal"
                      : "border-charcoal/25 hover:scale-110"
                  }`}
                  style={{ backgroundColor: variant.colorHex }}
                >
                  {soldOut && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center"
                    >
                      <span className="w-full h-[1.5px] bg-ivory/90 rotate-45 block shadow-sm" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <span className="text-xs text-stone truncate">
            {activeVariant?.colorName}
            {activeVariant && cover.variants.length > 1 && getVariantSizeHint(activeVariant.id)
              ? ` · ${getVariantSizeHint(activeVariant.id)}`
              : ""}
          </span>
        </div>

        {/* Compatible insert pills */}
        <div className="pt-2 mt-auto border-t border-sand/70 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-stone">Fits:</span>
            {cover.compatibleInserts.map((ins) => (
              <span
                key={ins.id}
                className="text-[11px] px-2 py-0.5 rounded bg-linen text-charcoal border border-sand/80"
              >
                {ins.sizeLabel}
              </span>
            ))}
          </div>
          <Link
            href={detailHref}
            className="text-xs font-medium text-olive-dark hover:text-charcoal underline underline-offset-4 whitespace-nowrap"
          >
            View details
          </Link>
        </div>
      </div>
    </article>
  );
}
