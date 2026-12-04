import type { CoverProduct, SeasonSlug } from "./catalog";

export interface StylistSearchRequest {
  query: string;
  currentInsertVariantId?: string;
}

export interface StylistAppliedFilters {
  seasons?: SeasonSlug[];
  insertVariantIds?: string[];
  materials?: string[];
  colors?: string[];
  maxPriceCents?: number;
}

export interface StylistMatchReason {
  coverSlug: string;
  reason: string;
  score: number;
}

export interface StylistSearchResponse {
  query: string;
  mode: "llm" | "semantic";
  summary: string;
  vibeTitle: string;
  matchedCoverSlugs: string[];
  matchReasons: StylistMatchReason[];
  appliedFilters: StylistAppliedFilters;
  suggestedRefinements: string[];
  covers: CoverProduct[];
}
