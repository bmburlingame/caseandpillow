"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Filter, SlidersHorizontal, X } from "lucide-react";
import type {
  CoverFilterParams,
  CoverProduct,
  InsertVariant,
  SeasonSlug,
} from "@/lib/contracts";
import { listCovers, listInserts } from "@/lib/storefront/api";
import { SEASON_META, SEASON_ORDER } from "@/lib/storefront/format";
import { CoverCard } from "./CoverCard";
import { MeasuringGuide } from "./MeasuringGuide";

interface ColorOption {
  name: string;
  hex: string;
}

export function CoverShopClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialSeason = searchParams.get("season") as SeasonSlug | null;
  const initialInsertId = searchParams.get("insertVariantId") ?? "";
  const initialColor = searchParams.get("color") ?? "";
  const initialMaterial = searchParams.get("material") ?? "";

  const [inserts, setInserts] = useState<InsertVariant[]>([]);
  const [allCoversForFacets, setAllCoversForFacets] = useState<CoverProduct[]>(
    []
  );
  const [covers, setCovers] = useState<CoverProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedInsertId, setSelectedInsertId] = useState<string>(
    initialInsertId
  );
  const [selectedSeason, setSelectedSeason] = useState<SeasonSlug | "">(
    initialSeason && SEASON_ORDER.includes(initialSeason) ? initialSeason : ""
  );
  const [selectedColor, setSelectedColor] = useState<string>(initialColor);
  const [selectedMaterial, setSelectedMaterial] =
    useState<string>(initialMaterial);
  const [inStockOnly, setInStockOnly] = useState(false);

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  // Sync URL query param changes (e.g., clicking season links in footer)
  useEffect(() => {
    const urlSeason = searchParams.get("season") as SeasonSlug | null;
    const urlInsert = searchParams.get("insertVariantId") ?? "";
    const urlColor = searchParams.get("color") ?? "";
    const urlMaterial = searchParams.get("material") ?? "";
    setSelectedSeason(
      urlSeason && SEASON_ORDER.includes(urlSeason) ? urlSeason : ""
    );
    setSelectedInsertId(urlInsert);
    setSelectedColor(urlColor);
    setSelectedMaterial(urlMaterial);
  }, [searchParams]);

  // Initial load for inserts + full facet catalog
  useEffect(() => {
    let active = true;
    async function loadFacets() {
      try {
        const [insertList, fullCoverList] = await Promise.all([
          listInserts(),
          listCovers({ includeOutOfStock: true }),
        ]);
        if (!active) return;
        setInserts(insertList.filter((i) => i.isActive));
        setAllCoversForFacets(fullCoverList);
      } catch {
        // Handled in main query
      }
    }
    void loadFacets();
    return () => {
      active = false;
    };
  }, []);

  // Fetch filtered covers whenever filters change
  useEffect(() => {
    let active = true;
    async function loadFiltered() {
      setLoading(true);
      setError(null);
      try {
        const params: CoverFilterParams = {
          includeOutOfStock: !inStockOnly,
        };
        if (selectedInsertId) params.insertVariantId = selectedInsertId;
        if (selectedSeason) params.season = selectedSeason;
        if (selectedColor) params.color = selectedColor;
        if (selectedMaterial) params.material = selectedMaterial;

        const results = await listCovers(params);
        if (!active) return;
        setCovers(results);
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Could not load cover catalog."
        );
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadFiltered();
    return () => {
      active = false;
    };
  }, [
    selectedInsertId,
    selectedSeason,
    selectedColor,
    selectedMaterial,
    inStockOnly,
  ]);

  // Escape key closes mobile drawer
  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileDrawerOpen]);

  // Update URL when filters change cleanly
  const syncUrl = (next: {
    insertVariantId: string;
    season: SeasonSlug | "";
    color: string;
    material: string;
  }) => {
    const qs = new URLSearchParams();
    if (next.insertVariantId) qs.set("insertVariantId", next.insertVariantId);
    if (next.season) qs.set("season", next.season);
    if (next.color) qs.set("color", next.color);
    if (next.material) qs.set("material", next.material);
    const queryStr = qs.toString();
    router.replace(queryStr ? `/covers?${queryStr}` : "/covers", {
      scroll: false,
    });
  };

  const applyFilter = (
    patch: Partial<{
      insertVariantId: string;
      season: SeasonSlug | "";
      color: string;
      material: string;
    }>
  ) => {
    const next = {
      insertVariantId:
        patch.insertVariantId !== undefined
          ? patch.insertVariantId
          : selectedInsertId,
      season: patch.season !== undefined ? patch.season : selectedSeason,
      color: patch.color !== undefined ? patch.color : selectedColor,
      material:
        patch.material !== undefined ? patch.material : selectedMaterial,
    };
    setSelectedInsertId(next.insertVariantId);
    setSelectedSeason(next.season);
    setSelectedColor(next.color);
    setSelectedMaterial(next.material);
    syncUrl(next);
  };

  const clearAllFilters = () => {
    setInStockOnly(false);
    applyFilter({
      insertVariantId: "",
      season: "",
      color: "",
      material: "",
    });
  };

  // Derive unique colors and materials from the full catalog
  const colorOptions = useMemo<ColorOption[]>(() => {
    const map = new Map<string, string>();
    for (const cover of allCoversForFacets) {
      for (const variant of cover.variants) {
        if (!map.has(variant.colorName)) {
          map.set(variant.colorName, variant.colorHex);
        }
      }
    }
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [allCoversForFacets]);

  const materialOptions = useMemo<string[]>(() => {
    const set = new Set<string>();
    for (const cover of allCoversForFacets) {
      set.add(cover.material);
    }
    return Array.from(set).sort();
  }, [allCoversForFacets]);

  const activeFilterCount =
    (selectedInsertId ? 1 : 0) +
    (selectedSeason ? 1 : 0) +
    (selectedColor ? 1 : 0) +
    (selectedMaterial ? 1 : 0) +
    (inStockOnly ? 1 : 0);

  const selectedInsertObj = inserts.find((i) => i.id === selectedInsertId);

  const renderFilterSections = (idPrefix: string) => (
    <div className="space-y-6">
      {/* Compatible Insert Size */}
      <fieldset className="space-y-2.5">
        <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-charcoal">
          Compatible Insert Size
        </legend>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => applyFilter({ insertVariantId: "" })}
            aria-pressed={selectedInsertId === ""}
            className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
              selectedInsertId === ""
                ? "bg-olive text-ivory font-medium"
                : "bg-ivory border border-sand text-charcoal hover:border-olive/50"
            }`}
          >
            All insert sizes
          </button>
          {inserts.map((ins) => {
            const active = selectedInsertId === ins.id;
            return (
              <button
                key={ins.id}
                type="button"
                onClick={() => applyFilter({ insertVariantId: ins.id })}
                aria-pressed={active}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between gap-2 ${
                  active
                    ? "bg-olive text-ivory font-medium"
                    : "bg-ivory border border-sand text-charcoal hover:border-olive/50"
                }`}
              >
                <span>{ins.sizeLabel}</span>
                <span
                  className={`text-[11px] capitalize ${
                    active ? "text-ivory/80" : "text-stone"
                  }`}
                >
                  {ins.shape}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Season */}
      <fieldset className="space-y-2.5 pt-5 border-t border-sand">
        <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-charcoal">
          Season
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {SEASON_ORDER.map((season) => {
            const active = selectedSeason === season;
            return (
              <button
                key={season}
                type="button"
                onClick={() =>
                  applyFilter({ season: active ? "" : season })
                }
                aria-pressed={active}
                className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors border ${
                  active
                    ? "bg-charcoal text-ivory border-charcoal"
                    : "bg-ivory text-charcoal border-sand hover:border-olive/50"
                }`}
              >
                {SEASON_META[season].label}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Color Swatches */}
      <fieldset className="space-y-2.5 pt-5 border-t border-sand">
        <legend className="text-xs font-semibold uppercase tracking-[0.16em] text-charcoal">
          Color
        </legend>
        <div className="flex flex-wrap gap-2">
          {colorOptions.map((color) => {
            const active = selectedColor === color.name;
            return (
              <button
                key={color.name}
                type="button"
                onClick={() =>
                  applyFilter({ color: active ? "" : color.name })
                }
                aria-label={`Filter by color ${color.name}`}
                aria-pressed={active}
                className={`inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full text-xs border transition-colors ${
                  active
                    ? "bg-charcoal text-ivory border-charcoal"
                    : "bg-ivory text-charcoal border-sand hover:border-olive/60"
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full border border-charcoal/20 shrink-0"
                  style={{ backgroundColor: color.hex }}
                  aria-hidden="true"
                />
                <span>{color.name}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Material */}
      <div className="space-y-2 pt-5 border-t border-sand">
        <label
          htmlFor={`${idPrefix}-material-select`}
          className="block text-xs font-semibold uppercase tracking-[0.16em] text-charcoal"
        >
          Material
        </label>
        <select
          id={`${idPrefix}-material-select`}
          value={selectedMaterial}
          onChange={(e) => applyFilter({ material: e.target.value })}
          className="w-full rounded-xl border border-sand bg-ivory px-3 py-2.5 text-sm text-charcoal"
        >
          <option value="">All natural fibers</option>
          {materialOptions.map((mat) => (
            <option key={mat} value={mat}>
              {mat}
            </option>
          ))}
        </select>
      </div>

      {/* Availability toggle */}
      <div className="pt-5 border-t border-sand">
        <label className="flex items-center gap-2.5 text-sm text-charcoal cursor-pointer">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(e) => setInStockOnly(e.target.checked)}
            className="w-4 h-4 rounded border-sand text-olive accent-olive"
          />
          <span>Hide sold-out styles</span>
        </label>
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="w-full py-2.5 rounded-full border border-sand bg-ivory text-xs font-medium text-charcoal hover:border-charcoal transition-colors"
        >
          Reset all filters ({activeFilterCount})
        </button>
      )}
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-sand pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-olive">
            Cover Shop &middot; Covers Sold Separately
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-medium text-charcoal leading-tight">
            Seasonal covers for inserts you already love
          </h1>
          <p className="text-sm sm:text-base text-stone leading-relaxed">
            Every style below is sold as a <strong className="text-charcoal font-medium">cover only</strong>. Filter by your insert dimensions, season, color, or weave to find an exact fit.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/starter-set"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-sand bg-linen/80 hover:bg-linen text-xs sm:text-sm font-medium text-charcoal transition-colors"
          >
            Need inserts too? Build a starter set
          </Link>
        </div>
      </div>

      {/* Expandable Measuring Guide */}
      <MeasuringGuide id="cover-shop-measuring-guide" />

      {/* Mobile Filter Trigger Bar + Active Filter Chips */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileDrawerOpen(true)}
            aria-expanded={mobileDrawerOpen}
            aria-controls="mobile-cover-filters"
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-charcoal/25 bg-ivory text-charcoal text-sm font-medium hover:bg-linen"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs rounded-full bg-olive text-ivory">
                {activeFilterCount}
              </span>
            )}
          </button>

          <p className="text-sm text-stone" aria-live="polite">
            {loading
              ? "Updating catalog…"
              : `${covers.length} ${
                  covers.length === 1 ? "cover style" : "cover styles"
                }`}
          </p>
        </div>

        {/* Active Filter Chips */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {selectedInsertObj && (
              <button
                type="button"
                onClick={() => applyFilter({ insertVariantId: "" })}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-olive-muted text-olive-dark text-xs font-medium"
              >
                <span>Fits {selectedInsertObj.sizeLabel}</span>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            {selectedSeason && (
              <button
                type="button"
                onClick={() => applyFilter({ season: "" })}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-linen border border-sand text-charcoal text-xs font-medium"
              >
                <span>{SEASON_META[selectedSeason].label}</span>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            {selectedColor && (
              <button
                type="button"
                onClick={() => applyFilter({ color: "" })}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-linen border border-sand text-charcoal text-xs font-medium"
              >
                <span>Color: {selectedColor}</span>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            {selectedMaterial && (
              <button
                type="button"
                onClick={() => applyFilter({ material: "" })}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-linen border border-sand text-charcoal text-xs font-medium"
              >
                <span>{selectedMaterial}</span>
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs text-stone hover:text-charcoal underline underline-offset-4 px-1"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Main Content Layout: Desktop Sidebar + Cover Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-8 items-start">
        {/* Desktop Filter Sidebar */}
        <aside
          aria-label="Cover catalog filters"
          className="hidden lg:block sticky top-24 bg-linen/70 border border-sand rounded-2xl p-5"
        >
          <div className="flex items-center gap-2 pb-4 mb-5 border-b border-sand">
            <Filter className="w-4 h-4 text-olive" aria-hidden="true" />
            <h2 className="font-serif text-xl font-medium text-charcoal">
              Refine Covers
            </h2>
          </div>
          {renderFilterSections("desktop")}
        </aside>

        {/* Product Grid */}
        <div className="min-w-0">
          {error ? (
            <div className="bg-terracotta-muted/60 border border-terracotta rounded-2xl p-6 text-sm text-charcoal">
              {error}
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div
                  key={n}
                  className="h-96 rounded-2xl bg-linen animate-pulse border border-sand"
                />
              ))}
            </div>
          ) : covers.length === 0 ? (
            <div className="bg-linen/60 border border-sand rounded-2xl p-8 sm:p-12 text-center space-y-4">
              <p className="font-serif text-2xl sm:text-3xl text-charcoal">
                No covers match these exact filters
              </p>
              <p className="text-sm text-stone max-w-md mx-auto">
                Try clearing one of your active filters—some specialty weaves
                are tailored exclusively for specific square or lumbar insert
                proportions.
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-charcoal text-ivory text-sm font-medium hover:bg-olive-dark transition-colors"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {covers.map((cover) => (
                <CoverCard
                  key={cover.id}
                  cover={cover}
                  selectedInsertId={selectedInsertId || undefined}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileDrawerOpen && (
        <div
          id="mobile-cover-filters"
          role="dialog"
          aria-modal="true"
          aria-label="Filter covers"
          className="fixed inset-0 z-50 lg:hidden flex justify-end"
        >
          <div
            className="fixed inset-0 bg-charcoal/45 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-[88vw] max-w-sm bg-ivory h-full shadow-2xl border-l border-sand flex flex-col">
            <div className="flex items-center justify-between px-5 h-16 border-b border-sand">
              <h2 className="font-serif text-2xl font-medium text-charcoal">
                Filter Covers
              </h2>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Close filters"
                className="p-2 -mr-2 text-stone hover:text-charcoal rounded"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-5">
              {renderFilterSections("mobile")}
            </div>
            <div className="p-4 border-t border-sand bg-linen/70">
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="w-full py-3 rounded-full bg-charcoal text-ivory text-sm font-medium"
              >
                Show {covers.length}{" "}
                {covers.length === 1 ? "cover" : "covers"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
