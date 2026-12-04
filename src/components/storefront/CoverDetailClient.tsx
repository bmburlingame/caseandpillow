"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Info,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
} from "lucide-react";
import type { CoverProduct } from "@/lib/contracts";
import { getCoverBySlug } from "@/lib/storefront/api";
import { formatMoney, SEASON_META } from "@/lib/storefront/format";
import { AvailabilityBadge } from "./AvailabilityBadge";
import { MeasuringGuide } from "./MeasuringGuide";
import { useCart } from "./CartProvider";

export function CoverDetailClient({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
  const initialPairedInsert = searchParams.get("insertVariantId") ?? "";

  const { addCover } = useCart();

  const [cover, setCover] = useState<CoverProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [activeImageMode, setActiveImageMode] = useState<"room" | "fabric">(
    "room"
  );
  const [pairedInsertId, setPairedInsertId] = useState<string>("");
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setNotFound(false);
      try {
        const result = await getCoverBySlug(slug);
        if (!active) return;
        if (!result) {
          setNotFound(true);
          setCover(null);
        } else {
          setCover(result);
          let initialIdx = 0;
          if (initialPairedInsert) {
            const matchedIdx = result.variants.findIndex((v) =>
              v.compatibleInsertVariantIds.includes(initialPairedInsert)
            );
            if (matchedIdx >= 0) {
              initialIdx = matchedIdx;
            }
          } else {
            const inStockIdx = result.variants.findIndex(
              (v) => v.availability !== "out_of_stock" && v.stockQuantity > 0
            );
            if (inStockIdx >= 0) {
              initialIdx = inStockIdx;
            }
          }
          setSelectedVariantIdx(initialIdx);
          const initialVariant = result.variants[initialIdx] ?? result.variants[0];
          const defaultCompat =
            initialPairedInsert &&
            initialVariant?.compatibleInsertVariantIds.includes(initialPairedInsert)
              ? initialPairedInsert
              : initialVariant?.compatibleInsertVariantIds[0] ??
                result.compatibleInserts[0]?.id ??
                "";
          setPairedInsertId(defaultCompat);
        }
      } catch {
        if (!active) return;
        setNotFound(true);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [slug, initialPairedInsert]);

  const activeVariant = useMemo(() => {
    if (!cover) return null;
    return cover.variants[selectedVariantIdx] ?? cover.variants[0] ?? null;
  }, [cover, selectedVariantIdx]);

  const compatibleInsertsForVariant = useMemo(() => {
    if (!cover || !activeVariant) return [];
    return cover.compatibleInserts.filter((ins) =>
      activeVariant.compatibleInsertVariantIds.includes(ins.id)
    );
  }, [cover, activeVariant]);

  useEffect(() => {
    if (
      pairedInsertId &&
      compatibleInsertsForVariant.length > 0 &&
      !compatibleInsertsForVariant.some((i) => i.id === pairedInsertId)
    ) {
      setPairedInsertId(compatibleInsertsForVariant[0].id);
    }
  }, [compatibleInsertsForVariant, pairedInsertId]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-7 aspect-square bg-linen rounded-3xl animate-pulse" />
          <div className="lg:col-span-5 space-y-4">
            <div className="h-8 w-48 bg-linen rounded animate-pulse" />
            <div className="h-12 w-full bg-linen rounded animate-pulse" />
            <div className="h-40 w-full bg-linen rounded-2xl animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound || !cover || !activeVariant) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-20 text-center space-y-4">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-olive">
          Cover Not Found
        </p>
        <h1 className="font-serif text-4xl text-charcoal">
          We couldn&apos;t find that cover style
        </h1>
        <p className="text-sm text-stone">
          It may have been rotated out of the seasonal edit. Browse all
          available covers below.
        </p>
        <Link
          href="/covers"
          className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-charcoal text-ivory text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Cover Shop</span>
        </Link>
      </div>
    );
  }

  const roomPhoto = activeVariant.imageUrl || cover.roomImageUrl;
  const fabricPhoto = activeVariant.fabricCloseUpUrl || cover.fabricImageUrl;
  const isSoldOut =
    activeVariant.stockQuantity <= 0 ||
    activeVariant.availability === "out_of_stock";
  const maxQty = Math.min(10, Math.max(1, activeVariant.stockQuantity));
  const seasonMeta = SEASON_META[cover.season];

  const handleAddToCart = () => {
    if (isSoldOut) return;
    addCover(activeVariant.id, quantity, pairedInsertId || undefined);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs sm:text-sm text-stone">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="hover:text-charcoal">
              Home
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link href="/covers" className="hover:text-charcoal">
              Shop Covers
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-charcoal font-medium" aria-current="page">
            {cover.name}
          </li>
        </ol>
      </nav>

      {/* Main PDP Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* LEFT: Dual Gallery (Room + Macro Fabric Close-Up) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative aspect-square rounded-3xl overflow-hidden bg-linen border border-sand">
            <Image
              src={activeImageMode === "room" ? roomPhoto : fabricPhoto}
              alt={
                activeImageMode === "room"
                  ? `${cover.name} styled in ${activeVariant.colorName}`
                  : `Macro fabric texture close-up of ${cover.name} (${activeVariant.material})`
              }
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 56vw"
              className="object-cover"
            />
            <span className="absolute top-4 left-4 inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-ivory/95 text-charcoal border border-sand shadow-sm">
              {activeImageMode === "room"
                ? "Natural-light room view"
                : "Macro fabric close-up"}
            </span>
          </div>

          {/* Thumbnail switcher */}
          <div
            role="group"
            aria-label="Product gallery views"
            className="grid grid-cols-2 gap-4"
          >
            <button
              type="button"
              onClick={() => setActiveImageMode("room")}
              aria-pressed={activeImageMode === "room"}
              className={`group relative rounded-2xl overflow-hidden border p-2 bg-ivory flex items-center gap-3 text-left transition-all ${
                activeImageMode === "room"
                  ? "border-olive ring-2 ring-olive/30"
                  : "border-sand hover:border-olive/50"
              }`}
            >
              <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-linen">
                <Image
                  src={roomPhoto}
                  alt={`Room photo thumbnail of ${cover.name}`}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-charcoal">Room view</p>
                <p className="text-[11px] text-stone truncate">
                  Styled drape &amp; tone
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setActiveImageMode("fabric")}
              aria-pressed={activeImageMode === "fabric"}
              className={`group relative rounded-2xl overflow-hidden border p-2 bg-ivory flex items-center gap-3 text-left transition-all ${
                activeImageMode === "fabric"
                  ? "border-olive ring-2 ring-olive/30"
                  : "border-sand hover:border-olive/50"
              }`}
            >
              <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0 bg-linen">
                <Image
                  src={fabricPhoto}
                  alt={`Fabric close-up thumbnail of ${cover.material}`}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-charcoal inline-flex items-center gap-1">
                  <Sparkles className="w-3 h-3 text-olive" aria-hidden="true" />
                  <span>Fabric weave</span>
                </p>
                <p className="text-[11px] text-stone truncate">
                  {activeVariant.material}
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* RIGHT: Product Information & Purchase Controls */}
        <div className="lg:col-span-5 space-y-6">
          {/* Prominent Cover-Only Notice */}
          <div className="bg-linen border border-sand rounded-2xl p-3.5 flex items-start gap-3">
            <Info
              className="w-4 h-4 text-olive shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div className="text-xs sm:text-sm text-charcoal leading-snug">
              <strong className="font-semibold">
                Cover only &mdash; insert sold separately.
              </strong>{" "}
              <Link
                href="/starter-set"
                className="text-olive-dark underline underline-offset-4 hover:text-charcoal"
              >
                Need a compatible insert?
              </Link>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${seasonMeta.badgeClass}`}
              >
                {seasonMeta.label} Edit
              </span>
              <AvailabilityBadge
                status={activeVariant.availability}
                stockQuantity={activeVariant.stockQuantity}
              />
            </div>
            <h1 className="font-serif text-3xl sm:text-4xl font-medium text-charcoal leading-tight">
              {cover.name}
            </h1>
            <p className="text-sm text-stone">{cover.subtitle}</p>
            <p className="font-serif text-3xl font-medium text-charcoal pt-1">
              {formatMoney(activeVariant.priceCents)}
            </p>
          </div>

          <p className="text-sm text-stone leading-relaxed">
            {cover.description}
          </p>

          {/* Accessible Color & Size Variant Selector */}
          <fieldset className="space-y-2.5 pt-2 border-t border-sand">
            <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-charcoal">
              Option:{" "}
              <span className="font-normal normal-case tracking-normal text-stone">
                {activeVariant.colorName}
                {compatibleInsertsForVariant.length > 0
                  ? ` · ${compatibleInsertsForVariant.map((i) => i.sizeLabel).join(", ")}`
                  : ""}
              </span>
            </legend>
            <div className="flex flex-wrap items-center gap-2.5">
              {cover.variants.map((variant, idx) => {
                const selected = idx === selectedVariantIdx;
                const soldOut =
                  variant.stockQuantity <= 0 ||
                  variant.availability === "out_of_stock";
                const variantSizes = cover.compatibleInserts
                  .filter((ins) =>
                    variant.compatibleInsertVariantIds.includes(ins.id)
                  )
                  .map((ins) => ins.sizeLabel)
                  .join(", ");
                const buttonLabel = variantSizes
                  ? `${variant.colorName} · ${variantSizes}`
                  : variant.colorName;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantIdx(idx);
                      setQuantity(1);
                    }}
                    aria-label={`${buttonLabel}${
                      soldOut ? " (Sold out)" : ""
                    }`}
                    aria-pressed={selected}
                    className={`inline-flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full border text-xs font-medium transition-all ${
                      selected
                        ? "border-olive ring-2 ring-olive/30 bg-linen text-charcoal"
                        : "border-sand bg-ivory text-charcoal hover:border-olive/50"
                    }`}
                  >
                    <span
                      className="relative w-5 h-5 rounded-full border border-charcoal/20 shrink-0"
                      style={{ backgroundColor: variant.colorHex }}
                      aria-hidden="true"
                    >
                      {soldOut && (
                        <span className="absolute inset-0 flex items-center justify-center">
                          <span className="w-full h-[1.5px] bg-ivory rotate-45 block" />
                        </span>
                      )}
                    </span>
                    <span>
                      {buttonLabel}
                      {soldOut ? " (Sold out)" : ""}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          {/* Compatible Insert Sizes & Pairing Selector */}
          <fieldset className="space-y-2.5 pt-2 border-t border-sand">
            <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-charcoal">
              Compatible Insert Sizes
            </legend>
            <p className="text-xs text-stone">
              Select the insert size you&apos;re pairing this cover with so we
              record your verified fit in your bag:
            </p>
            <div className="flex flex-wrap gap-2">
              {compatibleInsertsForVariant.map((ins) => {
                const selected = pairedInsertId === ins.id;
                return (
                  <button
                    key={ins.id}
                    type="button"
                    onClick={() => setPairedInsertId(ins.id)}
                    aria-pressed={selected}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-medium transition-colors ${
                      selected
                        ? "bg-olive text-ivory border-olive"
                        : "bg-ivory text-charcoal border-sand hover:border-olive/60"
                    }`}
                  >
                    {selected && (
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{ins.sizeLabel}</span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setPairedInsertId("")}
                aria-pressed={pairedInsertId === ""}
                className={`px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors ${
                  pairedInsertId === ""
                    ? "bg-charcoal text-ivory border-charcoal"
                    : "bg-ivory text-stone border-sand hover:border-charcoal/40"
                }`}
              >
                I&apos;ll pair later
              </button>
            </div>
          </fieldset>

          {/* Quantity + Add to Cart */}
          <div className="pt-2 space-y-3">
            {isSoldOut ? (
              <div
                role="status"
                className="rounded-2xl bg-linen border border-sand p-4 space-y-2"
              >
                <p className="text-sm font-medium text-charcoal">
                  Sold out in {activeVariant.colorName}
                </p>
                <p className="text-xs text-stone">
                  This colorway is currently out of stock. Select another
                  available colorway above or explore similar seasonal weaves.
                </p>
                <button
                  type="button"
                  disabled
                  className="w-full py-3.5 px-5 rounded-full bg-sand text-stone text-sm font-medium cursor-not-allowed"
                >
                  Sold out
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="inline-flex items-center justify-between sm:justify-center rounded-full border border-sand bg-ivory px-2 py-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    aria-label="Decrease cover quantity"
                    className="p-2 text-charcoal hover:text-olive disabled:opacity-35"
                  >
                    <Minus className="w-4 h-4" aria-hidden="true" />
                  </button>
                  <span
                    className="w-10 text-center text-sm font-semibold tabular-nums"
                    aria-live="polite"
                  >
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    disabled={quantity >= maxQty}
                    aria-label="Increase cover quantity"
                    className="p-2 text-charcoal hover:text-olive disabled:opacity-35"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-charcoal text-ivory text-sm font-medium hover:bg-olive-dark transition-colors shadow-sm"
                >
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Add cover to cart &mdash;{" "}
                    {formatMoney(activeVariant.priceCents * quantity)}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Fabric, Closure & Care Specifications */}
          <dl className="border-t border-sand pt-5 space-y-4 text-sm">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-charcoal">
                Fabric Composition
              </dt>
              <dd className="text-stone mt-1">{activeVariant.material}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-charcoal">
                Closure &amp; Tailoring
              </dt>
              <dd className="text-stone mt-1">{cover.closureType}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-charcoal">
                Care Instructions
              </dt>
              <dd className="text-stone mt-1">{cover.careInstructions}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-charcoal">
                Compatible Insert Sizes
              </dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {compatibleInsertsForVariant.map((ins) => (
                  <span
                    key={ins.id}
                    className="text-xs px-2.5 py-1 rounded-full bg-linen border border-sand text-charcoal"
                  >
                    {ins.sizeLabel} ({ins.widthInches}&Prime; &times;{" "}
                    {ins.heightInches}&Prime;)
                  </span>
                ))}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Built-in Measuring Guide */}
      <MeasuringGuide defaultOpen id="pdp-measuring-guide" />
    </div>
  );
}
