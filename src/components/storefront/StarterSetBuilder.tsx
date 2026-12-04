"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Trash2,
} from "lucide-react";
import type { CoverProduct, CoverVariant, InsertVariant } from "@/lib/contracts";
import { listCovers, listInserts } from "@/lib/storefront/api";
import { formatMoney, SEASON_META } from "@/lib/storefront/format";
import { AvailabilityBadge } from "./AvailabilityBadge";
import { useCart } from "./CartProvider";

interface SelectedCoverEntry {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  colorName: string;
  colorHex: string;
  material: string;
  priceCents: number;
  imageUrl: string;
  stockQuantity: number;
  compatibleInsertVariantIds: string[];
  quantity: number;
}

export function StarterSetBuilder() {
  const { addInsert, addStarterSet } = useCart();

  const [inserts, setInserts] = useState<InsertVariant[]>([]);
  const [allCovers, setAllCovers] = useState<CoverProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedInsertId, setSelectedInsertId] = useState<string>("");
  const [insertQuantity, setInsertQuantity] = useState<number>(2);
  const [selectedCovers, setSelectedCovers] = useState<SelectedCoverEntry[]>(
    []
  );

  // Per-card UI state: active color variant index + fabric weave toggle
  const [cardVariantIdx, setCardVariantIdx] = useState<Record<string, number>>(
    {}
  );
  const [fabricViewIds, setFabricViewIds] = useState<Record<string, boolean>>(
    {}
  );

  // Conflict resolution: which incompatible cover currently has the inline replacement picker open
  const [replacingVariantId, setReplacingVariantId] = useState<string | null>(
    null
  );

  // Mobile sticky summary sheet expanded state
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadCatalog() {
      setLoading(true);
      setLoadError(null);
      try {
        const [insertList, coverList] = await Promise.all([
          listInserts(),
          listCovers({ includeOutOfStock: true }),
        ]);
        if (!active) return;
        const activeInserts = insertList.filter((i) => i.isActive);
        setInserts(activeInserts);
        setAllCovers(coverList);
        if (activeInserts.length > 0) {
          setSelectedInsertId((prev) => prev || activeInserts[0].id);
        }
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof Error
            ? err.message
            : "Unable to load inserts and covers."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadCatalog();
    return () => {
      active = false;
    };
  }, []);

  const selectedInsert = useMemo(
    () => inserts.find((i) => i.id === selectedInsertId) ?? null,
    [inserts, selectedInsertId]
  );

  // Only covers with at least one variant whose explicit fit rules include selectedInsert.id
  const compatibleCovers = useMemo(() => {
    if (!selectedInsert) return [];
    return allCovers
      .map((product) => ({
        ...product,
        variants: product.variants.filter(
          (v) =>
            v.isActive &&
            v.compatibleInsertVariantIds.includes(selectedInsert.id)
        ),
      }))
      .filter((product) => product.variants.length > 0);
  }, [allCovers, selectedInsert]);

  // Flat list of compatible in-stock variants for quick inline conflict replacement
  const compatibleReplacementOptions = useMemo(() => {
    const options: Array<{ product: CoverProduct; variant: CoverVariant }> = [];
    for (const product of compatibleCovers) {
      for (const variant of product.variants) {
        if (
          variant.stockQuantity > 0 &&
          variant.availability !== "out_of_stock"
        ) {
          options.push({ product, variant });
        }
      }
    }
    return options;
  }, [compatibleCovers]);

  // Partition selected covers into compatible vs incompatible with current selectedInsert
  const { incompatibleSelections, compatibleSelections } = useMemo(() => {
    if (!selectedInsert) {
      return { incompatibleSelections: [], compatibleSelections: [] };
    }
    const incompatible: SelectedCoverEntry[] = [];
    const compatible: SelectedCoverEntry[] = [];
    for (const entry of selectedCovers) {
      if (entry.compatibleInsertVariantIds.includes(selectedInsert.id)) {
        compatible.push(entry);
      } else {
        incompatible.push(entry);
      }
    }
    return {
      incompatibleSelections: incompatible,
      compatibleSelections: compatible,
    };
  }, [selectedCovers, selectedInsert]);

  const hasConflicts = incompatibleSelections.length > 0;

  const insertLabelById = useMemo(() => {
    const map = new Map<string, string>();
    for (const ins of inserts) {
      map.set(ins.id, ins.sizeLabel);
    }
    return map;
  }, [inserts]);

  const handleSelectInsert = (nextInsertId: string) => {
    setSelectedInsertId(nextInsertId);
    setReplacingVariantId(null);
  };

  const handleAddOrIncrementCover = (
    product: CoverProduct,
    variant: CoverVariant
  ) => {
    if (variant.stockQuantity <= 0 || variant.availability === "out_of_stock") {
      return;
    }
    setSelectedCovers((prev) => {
      const idx = prev.findIndex((item) => item.variantId === variant.id);
      if (idx >= 0) {
        const next = [...prev];
        const maxQty = Math.min(10, variant.stockQuantity);
        next[idx] = {
          ...next[idx],
          quantity: Math.min(maxQty, next[idx].quantity + 1),
        };
        return next;
      }
      return [
        ...prev,
        {
          variantId: variant.id,
          productId: product.id,
          productName: product.name,
          productSlug: product.slug,
          colorName: variant.colorName,
          colorHex: variant.colorHex,
          material: variant.material,
          priceCents: variant.priceCents,
          imageUrl: variant.imageUrl,
          stockQuantity: variant.stockQuantity,
          compatibleInsertVariantIds: variant.compatibleInsertVariantIds,
          quantity: 1,
        },
      ];
    });
  };

  const handleSetCoverQuantity = (variantId: string, nextQty: number) => {
    if (nextQty <= 0) {
      setSelectedCovers((prev) =>
        prev.filter((item) => item.variantId !== variantId)
      );
      if (replacingVariantId === variantId) {
        setReplacingVariantId(null);
      }
      return;
    }
    setSelectedCovers((prev) =>
      prev.map((item) =>
        item.variantId === variantId
          ? {
              ...item,
              quantity: Math.min(Math.min(10, item.stockQuantity), nextQty),
            }
          : item
      )
    );
  };

  const handleReplaceIncompatibleCover = (
    oldVariantId: string,
    replacementProduct: CoverProduct,
    replacementVariant: CoverVariant
  ) => {
    setSelectedCovers((prev) => {
      const oldItem = prev.find((i) => i.variantId === oldVariantId);
      const preservedQty = oldItem?.quantity ?? 1;
      const withoutOld = prev.filter((i) => i.variantId !== oldVariantId);
      const existingNewIdx = withoutOld.findIndex(
        (i) => i.variantId === replacementVariant.id
      );

      if (existingNewIdx >= 0) {
        const next = [...withoutOld];
        next[existingNewIdx] = {
          ...next[existingNewIdx],
          quantity: Math.min(
            Math.min(10, replacementVariant.stockQuantity),
            next[existingNewIdx].quantity + preservedQty
          ),
        };
        return next;
      }

      return [
        ...withoutOld,
        {
          variantId: replacementVariant.id,
          productId: replacementProduct.id,
          productName: replacementProduct.name,
          productSlug: replacementProduct.slug,
          colorName: replacementVariant.colorName,
          colorHex: replacementVariant.colorHex,
          material: replacementVariant.material,
          priceCents: replacementVariant.priceCents,
          imageUrl: replacementVariant.imageUrl,
          stockQuantity: replacementVariant.stockQuantity,
          compatibleInsertVariantIds:
            replacementVariant.compatibleInsertVariantIds,
          quantity: Math.min(replacementVariant.stockQuantity, preservedQty),
        },
      ];
    });
    setReplacingVariantId(null);
  };

  const insertLineTotal = selectedInsert
    ? selectedInsert.priceCents * insertQuantity
    : 0;
  const coversSubtotal = selectedCovers.reduce(
    (sum, c) => sum + c.priceCents * c.quantity,
    0
  );
  const totalCoversSelected = selectedCovers.reduce(
    (sum, c) => sum + c.quantity,
    0
  );
  const grandTotal = insertLineTotal + coversSubtotal;

  const insertOutOfStock =
    !selectedInsert ||
    selectedInsert.stockQuantity <= 0 ||
    selectedInsert.availability === "out_of_stock";

  const handleAddInsertsOnly = () => {
    if (!selectedInsert || insertOutOfStock) return;
    addInsert(selectedInsert.id, insertQuantity);
  };

  const handleAddStarterSet = () => {
    if (!selectedInsert || insertOutOfStock || hasConflicts) return;
    if (compatibleSelections.length === 0) {
      addInsert(selectedInsert.id, insertQuantity);
      return;
    }
    addStarterSet(
      selectedInsert.id,
      insertQuantity,
      compatibleSelections.map((c) => ({
        variantId: c.variantId,
        quantity: c.quantity,
      }))
    );
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-10 w-72 bg-linen rounded-lg animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-4">
            <div className="h-56 bg-linen rounded-2xl animate-pulse" />
            <div className="h-96 bg-linen rounded-2xl animate-pulse" />
          </div>
          <div className="lg:col-span-4 h-80 bg-linen rounded-2xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <p className="font-serif text-3xl text-charcoal">
          Couldn&apos;t load the starter-set builder
        </p>
        <p className="text-sm text-stone">{loadError}</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-32 lg:pb-16">
      {/* Page Header */}
      <div className="max-w-3xl space-y-2 mb-8 sm:mb-10">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-olive">
          Starter-Set Builder
        </p>
        <h1 className="font-serif text-3xl sm:text-5xl font-medium text-charcoal leading-tight">
          Build your pillow foundation
        </h1>
        <p className="text-sm sm:text-base text-stone leading-relaxed">
          Start by choosing your heirloom insert size and quantity—buy inserts
          on their own, or pair them with rule-verified covers that add to your
          bag as separate, transparent lines.
        </p>
      </div>

      {/* Responsive 2-column layout on desktop, stacked on mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_370px] gap-8 xl:gap-10 items-start">
        {/* LEFT COLUMN: Steps 1 & 2 */}
        <div className="space-y-10 min-w-0">
          {/* STEP 1: Choose Insert Size & Quantity */}
          <section
            aria-labelledby="step-1-heading"
            className="bg-ivory border border-sand rounded-2xl p-5 sm:p-7 space-y-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-olive">
                  Step 1 of 2
                </p>
                <h2
                  id="step-1-heading"
                  className="font-serif text-2xl sm:text-3xl font-medium text-charcoal mt-0.5"
                >
                  Choose your insert size &amp; quantity
                </h2>
              </div>
              <span className="text-xs px-3 py-1 rounded-full bg-linen border border-sand text-stone">
                One-time heirloom purchase
              </span>
            </div>

            {/* Insert Size Cards */}
            <div
              role="radiogroup"
              aria-label="Choose pillow insert size"
              className="grid grid-cols-1 sm:grid-cols-3 gap-4"
            >
              {inserts.map((insert) => {
                const isSelected = insert.id === selectedInsertId;
                const soldOut =
                  insert.stockQuantity <= 0 ||
                  insert.availability === "out_of_stock";
                return (
                  <button
                    key={insert.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleSelectInsert(insert.id)}
                    className={`text-left rounded-2xl border p-3.5 transition-all flex flex-col gap-3 ${
                      isSelected
                        ? "border-olive ring-2 ring-olive/30 bg-linen/70 shadow-xs"
                        : "border-sand bg-ivory hover:border-olive/50"
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden bg-linen">
                      <Image
                        src={insert.imageUrl}
                        alt={insert.name}
                        fill
                        sizes="(max-width: 640px) 100vw, 240px"
                        className="object-cover"
                      />
                      {isSelected && (
                        <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-olive text-ivory flex items-center justify-center shadow-xs">
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                      )}
                    </div>
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-serif text-lg font-medium text-charcoal">
                          {insert.sizeLabel}
                        </span>
                        <span className="text-sm font-semibold text-charcoal">
                          {formatMoney(insert.priceCents)}
                        </span>
                      </div>
                      <p className="text-xs text-stone line-clamp-2">
                        {insert.fillMaterial}
                      </p>
                      <div className="pt-1">
                        <AvailabilityBadge
                          status={soldOut ? "out_of_stock" : insert.availability}
                          stockQuantity={insert.stockQuantity}
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Selected Insert Details + Quantity + Buy Inserts Alone Action */}
            {selectedInsert && (
              <div className="bg-linen/70 border border-sand rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-medium text-charcoal">
                    {selectedInsert.name}
                  </p>
                  <p className="text-xs text-stone leading-relaxed max-w-md">
                    {selectedInsert.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="insert-quantity-select"
                      className="text-xs font-medium text-stone uppercase tracking-wider"
                    >
                      Qty
                    </label>
                    <div className="inline-flex items-center rounded-full border border-sand bg-ivory">
                      <button
                        type="button"
                        onClick={() =>
                          setInsertQuantity((q) => Math.max(1, q - 1))
                        }
                        aria-label="Decrease insert quantity"
                        disabled={insertQuantity <= 1}
                        className="p-2 text-charcoal hover:text-olive disabled:opacity-35"
                      >
                        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                      <span
                        id="insert-quantity-select"
                        className="w-8 text-center text-sm font-semibold text-charcoal tabular-nums"
                        aria-live="polite"
                      >
                        {insertQuantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setInsertQuantity((q) =>
                            Math.min(
                              Math.min(10, selectedInsert.stockQuantity || 10),
                              q + 1
                            )
                          )
                        }
                        aria-label="Increase insert quantity"
                        disabled={
                          insertQuantity >=
                          Math.min(10, selectedInsert.stockQuantity || 10)
                        }
                        className="p-2 text-charcoal hover:text-olive disabled:opacity-35"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddInsertsOnly}
                    disabled={insertOutOfStock}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-charcoal/30 bg-ivory text-charcoal text-xs sm:text-sm font-medium hover:bg-charcoal hover:text-ivory transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add inserts only to cart</span>
                  </button>
                </div>
              </div>
            )}
          </section>

          {/* INSERT SIZE CHANGE CONFLICT PANEL */}
          {hasConflicts && selectedInsert && (
            <section
              role="alert"
              aria-labelledby="fit-conflict-heading"
              className="bg-terracotta-muted/75 border-2 border-terracotta rounded-2xl p-5 sm:p-6 space-y-4 shadow-sm"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className="w-5 h-5 text-terracotta-dark shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="space-y-1 min-w-0">
                  <h2
                    id="fit-conflict-heading"
                    className="font-serif text-xl sm:text-2xl font-medium text-charcoal"
                  >
                    {incompatibleSelections.length === 1
                      ? "1 selected cover does not fit your new insert size"
                      : `${incompatibleSelections.length} selected covers do not fit your new insert size`}
                  </h2>
                  <p className="text-xs sm:text-sm text-charcoal/85 leading-relaxed">
                    You switched to{" "}
                    <strong className="font-semibold">
                      {selectedInsert.sizeLabel}
                    </strong>
                    . Replace or remove each incompatible cover below before
                    adding your starter set to the bag.
                  </p>
                </div>
              </div>

              <ul className="space-y-3">
                {incompatibleSelections.map((item) => {
                  const fitsLabels = item.compatibleInsertVariantIds
                    .map((id) => insertLabelById.get(id))
                    .filter(Boolean)
                    .join(", ");
                  const pickerOpen = replacingVariantId === item.variantId;

                  return (
                    <li
                      key={item.variantId}
                      className="bg-ivory border border-terracotta/40 rounded-xl p-4 space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          <div className="relative w-14 h-14 rounded-lg overflow-hidden bg-linen shrink-0 border border-sand">
                            <Image
                              src={item.imageUrl}
                              alt={item.productName}
                              fill
                              sizes="56px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-sm text-charcoal">
                              {item.productName}{" "}
                              <span className="text-stone font-normal">
                                ({item.colorName}) &times; {item.quantity}
                              </span>
                            </p>
                            <p className="text-xs text-terracotta-dark mt-0.5 leading-snug">
                              {item.productName} ({fitsLabels || "different size"}{" "}
                              only) does not fit the{" "}
                              <strong>{selectedInsert.sizeLabel}</strong> insert.
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setReplacingVariantId(
                                pickerOpen ? null : item.variantId
                              )
                            }
                            aria-expanded={pickerOpen}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-olive text-ivory text-xs font-medium hover:bg-olive-dark transition-colors"
                          >
                            <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Replace with compatible cover</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleSetCoverQuantity(item.variantId, 0)
                            }
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-sand bg-linen text-charcoal text-xs font-medium hover:border-terracotta hover:text-terracotta-dark transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>

                      {/* Inline Replacement Picker */}
                      {pickerOpen && (
                        <div className="pt-3 border-t border-sand space-y-2.5">
                          <p className="text-xs font-medium text-charcoal">
                            Select an in-stock cover tailored for{" "}
                            <span className="text-olive-dark">
                              {selectedInsert.sizeLabel}
                            </span>
                            :
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                            {compatibleReplacementOptions.map(
                              ({ product, variant }) => (
                                <button
                                  key={variant.id}
                                  type="button"
                                  onClick={() =>
                                    handleReplaceIncompatibleCover(
                                      item.variantId,
                                      product,
                                      variant
                                    )
                                  }
                                  className="flex items-center gap-3 p-2.5 rounded-xl border border-sand bg-linen/50 hover:border-olive hover:bg-olive-muted/40 text-left transition-colors"
                                >
                                  <div className="relative w-11 h-11 rounded-lg overflow-hidden shrink-0 bg-linen">
                                    <Image
                                      src={variant.imageUrl}
                                      alt={`${product.name} in ${variant.colorName}`}
                                      fill
                                      sizes="44px"
                                      className="object-cover"
                                    />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="text-xs font-medium text-charcoal truncate">
                                      {product.name}
                                    </p>
                                    <p className="text-[11px] text-stone truncate">
                                      {variant.colorName} &middot;{" "}
                                      {formatMoney(variant.priceCents)}
                                    </p>
                                  </div>
                                  <span className="text-[11px] font-semibold text-olive-dark shrink-0">
                                    Swap
                                  </span>
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {/* STEP 2: Pair Compatible Covers */}
          <section
            aria-labelledby="step-2-heading"
            className="space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-olive">
                  Step 2 of 2 &middot; Optional
                </p>
                <h2
                  id="step-2-heading"
                  className="font-serif text-2xl sm:text-3xl font-medium text-charcoal mt-0.5"
                >
                  Pair covers verified for{" "}
                  <span className="text-olive-dark">
                    {selectedInsert?.sizeLabel}
                  </span>
                </h2>
                <p className="text-xs sm:text-sm text-stone mt-1">
                  Showing {compatibleCovers.length} cover styles explicitly
                  tailored to fit your selected insert.
                </p>
              </div>
              <Link
                href={
                  selectedInsert
                    ? `/covers?insertVariantId=${encodeURIComponent(
                        selectedInsert.id
                      )}`
                    : "/covers"
                }
                className="text-xs font-medium text-olive-dark hover:text-charcoal underline underline-offset-4 shrink-0"
              >
                Open full cover shop
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {compatibleCovers.map((product) => {
                const activeIdx = cardVariantIdx[product.id] ?? 0;
                const activeVariant =
                  product.variants[activeIdx] ?? product.variants[0];
                if (!activeVariant) return null;

                const showFabric = !!fabricViewIds[product.id];
                const selectedEntry = selectedCovers.find(
                  (c) => c.variantId === activeVariant.id
                );
                const soldOut =
                  activeVariant.stockQuantity <= 0 ||
                  activeVariant.availability === "out_of_stock";

                return (
                  <article
                    key={product.id}
                    className={`bg-ivory border rounded-2xl overflow-hidden flex flex-col transition-all ${
                      selectedEntry
                        ? "border-olive ring-1 ring-olive/40 shadow-sm"
                        : "border-sand hover:border-olive/50"
                    }`}
                  >
                    <div className="relative aspect-[4/3] bg-linen overflow-hidden">
                      <Image
                        src={
                          showFabric
                            ? activeVariant.fabricCloseUpUrl ||
                              product.fabricImageUrl
                            : activeVariant.imageUrl || product.roomImageUrl
                        }
                        alt={
                          showFabric
                            ? `Close-up fabric weave of ${product.name} in ${activeVariant.colorName}`
                            : `${product.name} in ${activeVariant.colorName}`
                        }
                        fill
                        sizes="(max-width: 640px) 100vw, 400px"
                        className="object-cover"
                      />
                      <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
                        <span className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-ivory/95 text-charcoal border border-sand">
                          {SEASON_META[product.season].label}
                        </span>
                        <AvailabilityBadge
                          status={activeVariant.availability}
                          stockQuantity={activeVariant.stockQuantity}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setFabricViewIds((prev) => ({
                            ...prev,
                            [product.id]: !prev[product.id],
                          }))
                        }
                        aria-pressed={showFabric}
                        aria-label={
                          showFabric
                            ? `Show pillow view for ${product.name}`
                            : `Show macro fabric close-up for ${product.name}`
                        }
                        className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-medium bg-charcoal/85 text-ivory hover:bg-charcoal transition-colors"
                      >
                        <Sparkles className="w-3 h-3" aria-hidden="true" />
                        <span>{showFabric ? "Pillow view" : "Fabric weave"}</span>
                      </button>
                    </div>

                    <div className="p-4 flex-1 flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-serif text-xl font-medium text-charcoal leading-snug">
                            {product.name}
                          </h3>
                          <p className="text-xs text-stone mt-0.5">
                            {activeVariant.material} &middot; Fits{" "}
                            {selectedInsert?.sizeLabel}
                          </p>
                        </div>
                        <p className="text-base font-semibold text-charcoal whitespace-nowrap">
                          {formatMoney(activeVariant.priceCents)}
                        </p>
                      </div>

                      {/* Accessible color swatches */}
                      <div className="flex flex-wrap items-center gap-2">
                        <div
                          role="group"
                          aria-label={`Color swatches for ${product.name}`}
                          className="flex items-center gap-1.5"
                        >
                          {product.variants.map((variant, idx) => {
                            const isCurrent = idx === activeIdx;
                            const isOos =
                              variant.stockQuantity <= 0 ||
                              variant.availability === "out_of_stock";
                            return (
                              <button
                                key={variant.id}
                                type="button"
                                onClick={() =>
                                  setCardVariantIdx((prev) => ({
                                    ...prev,
                                    [product.id]: idx,
                                  }))
                                }
                                aria-label={`${variant.colorName}${
                                  isOos ? " (Sold out)" : ""
                                }`}
                                aria-pressed={isCurrent}
                                className={`relative w-6 h-6 rounded-full border transition-all ${
                                  isCurrent
                                    ? "ring-2 ring-offset-2 ring-olive border-charcoal"
                                    : "border-charcoal/25"
                                }`}
                                style={{ backgroundColor: variant.colorHex }}
                              >
                                {isOos && (
                                  <span
                                    aria-hidden="true"
                                    className="absolute inset-0 flex items-center justify-center"
                                  >
                                    <span className="w-full h-[1.5px] bg-ivory rotate-45 block" />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                        <span className="text-xs text-stone">
                          {activeVariant.colorName}
                        </span>
                      </div>

                      {/* Select / Quantity Controls */}
                      <div className="pt-2 mt-auto border-t border-sand/70 flex items-center justify-between gap-2">
                        {soldOut ? (
                          <span className="text-xs font-medium text-stone">
                            Sold out in {activeVariant.colorName}
                          </span>
                        ) : selectedEntry ? (
                          <div className="flex items-center justify-between w-full gap-2">
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-olive-dark">
                              <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              In starter set
                            </span>
                            <div className="inline-flex items-center rounded-full border border-olive/40 bg-linen">
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetCoverQuantity(
                                    activeVariant.id,
                                    selectedEntry.quantity - 1
                                  )
                                }
                                aria-label={`Decrease quantity for ${product.name} in ${activeVariant.colorName}`}
                                className="p-1.5 text-charcoal hover:text-terracotta"
                              >
                                <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                              <span className="w-7 text-center text-xs font-semibold tabular-nums">
                                {selectedEntry.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetCoverQuantity(
                                    activeVariant.id,
                                    selectedEntry.quantity + 1
                                  )
                                }
                                aria-label={`Increase quantity for ${product.name} in ${activeVariant.colorName}`}
                                disabled={
                                  selectedEntry.quantity >=
                                  Math.min(10, activeVariant.stockQuantity)
                                }
                                className="p-1.5 text-charcoal hover:text-olive disabled:opacity-35"
                              >
                                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              handleAddOrIncrementCover(product, activeVariant)
                            }
                            className="w-full py-2.5 px-4 rounded-full border border-charcoal/25 bg-linen/60 hover:bg-charcoal hover:text-ivory text-charcoal text-xs font-medium transition-colors"
                          >
                            + Add cover to set ({formatMoney(activeVariant.priceCents)})
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (Desktop/Tablet Sticky Itemized Summary) */}
        <aside
          aria-label="Starter set itemized summary"
          className="hidden lg:block sticky top-24 bg-linen/80 border border-sand rounded-2xl p-6 space-y-5"
        >
          <div className="border-b border-sand pb-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-olive">
              Your Starter Set
            </p>
            <h2 className="font-serif text-2xl font-medium text-charcoal mt-0.5">
              Itemized summary
            </h2>
            <p className="text-xs text-stone mt-1">
              Inserts and covers are added as separate bag lines so you can
              adjust quantities freely.
            </p>
          </div>

          {/* Itemized Lines */}
          <div className="space-y-3 text-sm">
            {selectedInsert && (
              <div className="flex items-start justify-between gap-3 bg-ivory border border-sand rounded-xl p-3">
                <div className="min-w-0">
                  <p className="text-[10px] uppercase tracking-[0.15em] text-olive font-semibold">
                    One-time insert
                  </p>
                  <p className="font-medium text-charcoal truncate">
                    {selectedInsert.sizeLabel} Insert
                  </p>
                  <p className="text-xs text-stone">
                    Qty {insertQuantity} &times;{" "}
                    {formatMoney(selectedInsert.priceCents)}
                  </p>
                </div>
                <p className="font-semibold text-charcoal whitespace-nowrap">
                  {formatMoney(insertLineTotal)}
                </p>
              </div>
            )}

            {selectedCovers.length === 0 ? (
              <div className="border border-dashed border-sand rounded-xl p-3.5 text-xs text-stone">
                No covers selected yet. Add one or more compatible covers in
                Step 2, or purchase inserts on their own.
              </div>
            ) : (
              <ul className="space-y-2.5">
                {selectedCovers.map((cover) => {
                  const isConflict =
                    !!selectedInsert &&
                    !cover.compatibleInsertVariantIds.includes(
                      selectedInsert.id
                    );
                  return (
                    <li
                      key={cover.variantId}
                      className={`flex items-start justify-between gap-2 rounded-xl p-3 border ${
                        isConflict
                          ? "bg-terracotta-muted/70 border-terracotta"
                          : "bg-ivory border-sand"
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-[0.14em] text-stone">
                          {isConflict ? "Incompatible cover" : "Cover only"}
                        </p>
                        <p className="font-medium text-charcoal text-xs sm:text-sm leading-snug">
                          {cover.productName}
                        </p>
                        <p className="text-xs text-stone">
                          {cover.colorName} &middot; Qty {cover.quantity}
                        </p>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <p className="font-semibold text-charcoal text-sm">
                          {formatMoney(cover.priceCents * cover.quantity)}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            handleSetCoverQuantity(cover.variantId, 0)
                          }
                          aria-label={`Remove ${cover.productName} (${cover.colorName}) from starter set`}
                          className="text-[11px] text-stone hover:text-terracotta-dark underline"
                        >
                          Remove
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Running Total */}
          <div className="border-t border-sand pt-4 space-y-2">
            <div className="flex items-center justify-between text-xs text-stone">
              <span>Inserts ({insertQuantity})</span>
              <span>{formatMoney(insertLineTotal)}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-stone">
              <span>Covers ({totalCoversSelected})</span>
              <span>{formatMoney(coversSubtotal)}</span>
            </div>
            <div className="flex items-baseline justify-between pt-2 border-t border-sand/70">
              <span className="text-sm font-medium text-charcoal">
                Running total
              </span>
              <span className="font-serif text-2xl font-semibold text-charcoal">
                {formatMoney(grandTotal)}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2.5">
            {hasConflicts && (
              <p className="text-xs text-terracotta-dark font-medium leading-snug">
                Resolve the size mismatch above before adding covers to your
                bag.
              </p>
            )}
            <button
              type="button"
              onClick={handleAddStarterSet}
              disabled={insertOutOfStock || hasConflicts}
              className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-5 rounded-full bg-charcoal text-ivory text-sm font-medium hover:bg-olive-dark transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <span>
                {compatibleSelections.length > 0
                  ? "Add starter set to cart"
                  : "Add inserts to cart"}
              </span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>

            {selectedCovers.length > 0 && (
              <button
                type="button"
                onClick={handleAddInsertsOnly}
                disabled={insertOutOfStock}
                className="w-full py-2.5 px-4 rounded-full border border-sand bg-ivory text-charcoal text-xs font-medium hover:border-charcoal transition-colors disabled:opacity-40"
              >
                Or add inserts only ({formatMoney(insertLineTotal)})
              </button>
            )}
          </div>
        </aside>
      </div>

      {/* MOBILE STICKY BOTTOM SUMMARY BAR & DRAWER */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-ivory/95 backdrop-blur-md border-t border-sand shadow-[0_-8px_24px_rgba(37,34,30,0.08)]">
        {mobileSummaryOpen && (
          <div className="max-h-[55vh] overflow-y-auto px-4 py-4 border-b border-sand bg-linen/70 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-olive">
                Itemized Starter Set
              </p>
              <button
                type="button"
                onClick={() => setMobileSummaryOpen(false)}
                className="text-xs text-stone underline"
              >
                Close
              </button>
            </div>
            {selectedInsert && (
              <div className="flex items-center justify-between text-xs bg-ivory p-2.5 rounded-lg border border-sand">
                <span className="font-medium text-charcoal">
                  {selectedInsert.sizeLabel} Insert &times; {insertQuantity}
                </span>
                <span className="font-semibold">
                  {formatMoney(insertLineTotal)}
                </span>
              </div>
            )}
            {selectedCovers.map((cover) => (
              <div
                key={cover.variantId}
                className="flex items-center justify-between gap-2 text-xs bg-ivory p-2.5 rounded-lg border border-sand"
              >
                <span className="truncate text-charcoal">
                  {cover.productName} ({cover.colorName}) &times;{" "}
                  {cover.quantity}
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-semibold">
                    {formatMoney(cover.priceCents * cover.quantity)}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSetCoverQuantity(cover.variantId, 0)}
                    aria-label={`Remove ${cover.productName}`}
                    className="text-terracotta-dark"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="px-4 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setMobileSummaryOpen((prev) => !prev)}
            aria-expanded={mobileSummaryOpen}
            className="text-left min-w-0 flex items-center gap-2"
          >
            <div className="min-w-0">
              <p className="text-[11px] text-stone truncate">
                {selectedInsert?.sizeLabel} (&times;{insertQuantity}) &middot;{" "}
                {totalCoversSelected}{" "}
                {totalCoversSelected === 1 ? "cover" : "covers"}
              </p>
              <p className="font-serif text-lg font-semibold text-charcoal leading-tight">
                {formatMoney(grandTotal)}
              </p>
            </div>
            {mobileSummaryOpen ? (
              <ChevronDown className="w-4 h-4 text-stone shrink-0" aria-hidden="true" />
            ) : (
              <ChevronUp className="w-4 h-4 text-stone shrink-0" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={handleAddStarterSet}
            disabled={insertOutOfStock || hasConflicts}
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-charcoal text-ivory text-xs sm:text-sm font-medium hover:bg-olive-dark disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <span>
              {hasConflicts
                ? "Resolve fit conflict"
                : compatibleSelections.length > 0
                ? "Add starter set"
                : "Add inserts"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
