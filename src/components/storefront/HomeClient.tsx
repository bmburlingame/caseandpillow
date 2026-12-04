"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CalendarRange,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { CoverProduct, SeasonalCollection } from "@/lib/contracts";
import { listCovers, listSeasonalCollections } from "@/lib/storefront/api";
import { SEASON_META } from "@/lib/storefront/format";
import { CoverCard } from "./CoverCard";
import { StylistSearchBar } from "./StylistSearchBar";

export function HomeClient() {
  const [seasons, setSeasons] = useState<SeasonalCollection[]>([]);
  const [featuredCovers, setFeaturedCovers] = useState<CoverProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [seasonList, coverList] = await Promise.all([
          listSeasonalCollections(),
          listCovers({ includeOutOfStock: true }),
        ]);
        if (!active) return;
        setSeasons(seasonList);
        const featured = coverList.filter((c) => c.isFeatured);
        setFeaturedCovers(
          (featured.length >= 3 ? featured : coverList).slice(0, 6)
        );
      } catch {
        // Keep clean fallback if API is warming
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-sand bg-linen/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-6">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-olive">
                Heirloom Inserts &amp; Seasonal Covers
              </p>
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-medium tracking-tight text-charcoal leading-[1.08]">
                Buy the insert once. Change the cover with the season.
              </h1>
              <p className="text-base sm:text-lg text-stone leading-relaxed max-w-xl">
                Start with our tailored organic-cotton inserts engineered to
                keep their loft for years, then refresh your sofa in minutes
                with natural-fiber covers guaranteed to fit your exact size.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-2">
                <Link
                  href="/starter-set"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-charcoal text-ivory font-medium text-sm tracking-wide hover:bg-olive-dark transition-colors shadow-sm"
                >
                  <span>Build a starter set</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/covers"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full border border-charcoal/30 bg-ivory text-charcoal font-medium text-sm tracking-wide hover:border-charcoal hover:bg-linen transition-colors"
                >
                  <span>Shop covers</span>
                </Link>
              </div>

              <dl className="grid grid-cols-3 gap-4 pt-6 border-t border-sand">
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.14em] text-stone">
                    Insert Sizes
                  </dt>
                  <dd className="font-serif text-lg sm:text-xl text-charcoal mt-0.5">
                    3 Tailored
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.14em] text-stone">
                    Fit Guarantee
                  </dt>
                  <dd className="font-serif text-lg sm:text-xl text-charcoal mt-0.5">
                    Rule-Checked
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.14em] text-stone">
                    Refresh Cadence
                  </dt>
                  <dd className="font-serif text-lg sm:text-xl text-charcoal mt-0.5">
                    4 Seasons
                  </dd>
                </div>
              </dl>
            </div>

            <div className="lg:col-span-7">
              <div className="relative aspect-[16/10] sm:aspect-[16/11] rounded-3xl overflow-hidden border border-sand shadow-lg bg-linen">
                <Image
                  src="/images/hero-living-room.png"
                  alt="Sunlit editorial living room with a warm ivory linen sofa layered with ivory bouclé, sage olive linen, and terracotta throw pillows"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover"
                />
                <div className="absolute bottom-4 left-4 right-4 sm:right-auto bg-ivory/95 backdrop-blur-md border border-sand/90 rounded-2xl px-4 py-3 max-w-sm shadow-md">
                  <p className="text-[11px] uppercase tracking-[0.16em] text-olive font-semibold">
                    The Living Room Edit
                  </p>
                  <p className="text-xs sm:text-sm text-charcoal mt-0.5 leading-snug">
                    Layered 20&Prime; &times; 20&Prime; and 18&Prime; &times;
                    18&Prime; inserts dressed in Belgian Linen &amp; Winter
                    Bouclé.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AI Stylist Discovery Band */}
      <section
        aria-labelledby="ai-stylist-home-heading"
        className="border-b border-sand bg-ivory"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
          <div className="bg-linen/75 border border-sand rounded-3xl p-5 sm:p-8 lg:p-10 space-y-6">
            <div className="max-w-2xl space-y-2">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.2em] text-olive">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>AI Stylist &middot; Instant Catalog Filtering</span>
              </p>
              <h2
                id="ai-stylist-home-heading"
                className="font-serif text-2xl sm:text-4xl font-medium text-charcoal leading-tight"
              >
                Describe your room, holiday, or season.
              </h2>
              <p className="text-sm sm:text-base text-stone leading-relaxed">
                Search naturally—try{" "}
                <span className="text-charcoal font-medium">
                  &ldquo;Christmas theme&rdquo;
                </span>
                ,{" "}
                <span className="text-charcoal font-medium">
                  &ldquo;summer vibes&rdquo;
                </span>
                , or{" "}
                <span className="text-charcoal font-medium">
                  &ldquo;cozy 20&Prime; &times; 20&Prime; winter velvet&rdquo;
                </span>
                —and our stylist filters the storefront straight to matching
                covers.
              </p>
            </div>

            <StylistSearchBar
              variant="hero"
              showExamplePills
              idPrefix="home-stylist"
            />
          </div>
        </div>
      </section>

      {/* How the System Works */}
      <section
        aria-labelledby="how-it-works-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
      >
        <div className="max-w-2xl space-y-2 mb-10 sm:mb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-olive">
            How the System Works
          </p>
          <h2
            id="how-it-works-heading"
            className="font-serif text-3xl sm:text-4xl font-medium text-charcoal"
          >
            Less closet clutter. Better textiles on your sofa.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 lg:gap-8">
          <div className="bg-linen/60 border border-sand rounded-2xl p-6 space-y-4">
            <div className="w-11 h-11 rounded-full bg-ivory border border-sand flex items-center justify-center text-olive">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone">
              Step 01
            </p>
            <h3 className="font-serif text-2xl font-medium text-charcoal">
              Invest in the insert once
            </h3>
            <p className="text-sm text-stone leading-relaxed">
              Choose from 18&Prime; &times; 18&Prime; Classic Square, 20&Prime;
              &times; 20&Prime; Generous Square, or 14&Prime; &times; 22&Prime;
              Tailored Lumbar—filled for lasting bounce and architectural drape.
            </p>
          </div>

          <div className="bg-linen/60 border border-sand rounded-2xl p-6 space-y-4">
            <div className="w-11 h-11 rounded-full bg-ivory border border-sand flex items-center justify-center text-terracotta">
              <Layers className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone">
              Step 02
            </p>
            <h3 className="font-serif text-2xl font-medium text-charcoal">
              Pair covers with zero guesswork
            </h3>
            <p className="text-sm text-stone leading-relaxed">
              Every cover is explicitly fit-matched to its compatible insert
              sizes. Swap inserts anytime and we&apos;ll flag any size mismatch
              before it reaches your bag.
            </p>
          </div>

          <div className="bg-linen/60 border border-sand rounded-2xl p-6 space-y-4">
            <div className="w-11 h-11 rounded-full bg-ivory border border-sand flex items-center justify-center text-olive-dark">
              <CalendarRange className="w-5 h-5" aria-hidden="true" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stone">
              Step 03
            </p>
            <h3 className="font-serif text-2xl font-medium text-charcoal">
              Rotate with the light
            </h3>
            <p className="text-sm text-stone leading-relaxed">
              Shop individual seasonal covers whenever inspiration strikes, or
              join the Quarterly Cover Club for four curated natural-fiber drops
              a year.
            </p>
          </div>
        </div>
      </section>

      {/* Seasonal Palette Preview */}
      <section
        aria-labelledby="seasonal-palette-heading"
        className="bg-linen/65 border-y border-sand py-14 sm:py-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2 max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-olive">
                Seasonal Palette Preview
              </p>
              <h2
                id="seasonal-palette-heading"
                className="font-serif text-3xl sm:text-4xl font-medium text-charcoal"
              >
                Four curated atmospheres across the year
              </h2>
            </div>
            <Link
              href="/covers"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-charcoal hover:text-olive underline underline-offset-4"
            >
              <span>Explore all covers</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {seasons.map((season) => {
              const meta = SEASON_META[season.slug];
              return (
                <Link
                  key={season.id}
                  href={`/covers?season=${season.slug}`}
                  className="group bg-ivory border border-sand rounded-2xl overflow-hidden flex flex-col hover:border-olive/60 hover:shadow-md transition-all"
                >
                  <div className="relative aspect-[4/3] bg-linen overflow-hidden">
                    <Image
                      src={season.heroImageUrl}
                      alt={`${season.name} living room styling preview`}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span
                      className={`absolute top-3 left-3 text-[11px] font-medium px-2.5 py-1 rounded-full ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col gap-3">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.15em] text-stone">
                        {meta.months}
                      </p>
                      <h3 className="font-serif text-2xl font-medium text-charcoal mt-0.5">
                        {season.name}
                      </h3>
                      <p className="text-xs sm:text-sm text-stone mt-1.5 leading-relaxed">
                        {season.headline}
                      </p>
                    </div>
                    <div className="mt-auto pt-3 border-t border-sand/70 flex items-center justify-between gap-2">
                      <div
                        className="flex items-center gap-1.5"
                        aria-label={`${season.name} color palette`}
                      >
                        {season.paletteHexes.map((hex) => (
                          <span
                            key={hex}
                            className="w-4 h-4 rounded-full border border-charcoal/20"
                            style={{ backgroundColor: hex }}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <span className="text-xs font-medium text-olive-dark group-hover:translate-x-0.5 transition-transform inline-flex items-center gap-1">
                        Shop {meta.label}
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Featured Covers */}
      <section
        aria-labelledby="featured-covers-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2 max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-olive">
              Tactile Natural Fibers
            </p>
            <h2
              id="featured-covers-heading"
              className="font-serif text-3xl sm:text-4xl font-medium text-charcoal"
            >
              Featured seasonal covers
            </h2>
            <p className="text-sm text-stone">
              Tap &ldquo;Fabric weave&rdquo; on any cover to inspect the macro
              textile grain up close.
            </p>
          </div>
          <Link
            href="/covers"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-charcoal hover:text-olive underline underline-offset-4"
          >
            <span>Browse all 12 styles</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-96 rounded-2xl bg-linen animate-pulse border border-sand"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredCovers.map((cover) => (
              <CoverCard key={cover.id} cover={cover} />
            ))}
          </div>
        )}
      </section>

      {/* Quarterly Cover Club Teaser */}
      <section
        aria-labelledby="club-teaser-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-6"
      >
        <div className="bg-charcoal text-ivory rounded-3xl overflow-hidden border border-charcoal grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 flex flex-col justify-center space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-terracotta-light">
              Quarterly Cover Club
            </p>
            <h2
              id="club-teaser-heading"
              className="font-serif text-3xl sm:text-4xl lg:text-5xl font-medium leading-tight"
            >
              A fresh living room palette, delivered every three months.
            </h2>
            <p className="text-sm sm:text-base text-ivory/80 leading-relaxed max-w-xl">
              Pick your insert size and choose 1, 2, or 4 seasonal covers per
              quarter. Transparent recurring pricing with skip, pause, or cancel
              anytime.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/subscriptions"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-ivory text-charcoal font-medium text-sm hover:bg-linen transition-colors"
              >
                <span>Configure quarterly plan</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                href="/subscriptions/manage"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-full border border-ivory/30 text-ivory text-sm hover:bg-ivory/10 transition-colors"
              >
                <span>Manage demo subscription</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[260px] lg:min-h-full">
            <Image
              src="/images/season-fall.png"
              alt="Autumn living room styled with seasonal wool, ochre velvet, and terracotta bouclé covers"
              fill
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
