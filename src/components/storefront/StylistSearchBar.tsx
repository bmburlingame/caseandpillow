"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Search, Sparkles, X } from "lucide-react";

export const STYLIST_EXAMPLE_PROMPTS = [
  "Christmas theme",
  "Summer vibes",
  "Cozy fall cabin",
  "Minimalist neutrals",
  '14" × 22" lumbar covers',
] as const;

export interface StylistSearchBarProps {
  initialQuery?: string;
  onSearch?: (query: string) => void;
  onClear?: () => void;
  loading?: boolean;
  variant?: "hero" | "compact" | "header";
  autoFocus?: boolean;
  showExamplePills?: boolean;
  idPrefix?: string;
  placeholder?: string;
  submitLabel?: string;
}

export function StylistSearchBar({
  initialQuery = "",
  onSearch,
  onClear,
  loading = false,
  variant = "compact",
  autoFocus = false,
  showExamplePills = true,
  idPrefix = "stylist-search",
  placeholder = 'Try "Christmas theme", "summer vibes", or "cozy lumbar velvet"...',
  submitLabel,
}: StylistSearchBarProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(initialQuery);

  useEffect(() => {
    setValue(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    if (autoFocus) {
      inputRef.current?.focus();
    }
  }, [autoFocus]);

  const inputId = `${idPrefix}-input`;
  const trimmedValue = value.trim();

  const executeSearch = (rawQuery: string) => {
    const next = rawQuery.trim();
    if (!next) {
      if (onClear) {
        onClear();
      }
      return;
    }
    if (onSearch) {
      onSearch(next);
      return;
    }
    router.push(`/covers?aiQuery=${encodeURIComponent(next)}`);
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    executeSearch(value);
  };

  const handleClear = () => {
    setValue("");
    if (onClear) {
      onClear();
    }
    inputRef.current?.focus();
  };

  const handleExampleClick = (prompt: string) => {
    setValue(prompt);
    executeSearch(prompt);
  };

  const buttonText =
    submitLabel ?? (variant === "hero" ? "Ask Stylist" : "Filter");

  const isHero = variant === "hero";
  const isHeader = variant === "header";

  return (
    <div className="w-full min-w-0 space-y-3">
      <form
        role="search"
        aria-label="AI Stylist catalog filter"
        onSubmit={handleSubmit}
        className="w-full min-w-0"
      >
        <label htmlFor={inputId} className="sr-only">
          Describe a theme, season, color, or room vibe to filter covers
        </label>

        <div
          className={`flex items-center gap-2 min-w-0 w-full rounded-2xl border bg-ivory transition-all ${
            isHero
              ? "p-2 sm:p-2.5 border-charcoal/20 shadow-sm focus-within:border-olive focus-within:ring-2 focus-within:ring-olive/20"
              : isHeader
              ? "p-1.5 sm:p-2 border-sand shadow-sm focus-within:border-olive focus-within:ring-2 focus-within:ring-olive/20"
              : "p-1.5 sm:p-2 border-sand focus-within:border-olive focus-within:ring-2 focus-within:ring-olive/20"
          }`}
        >
          <span
            aria-hidden="true"
            className={`shrink-0 inline-flex items-center justify-center rounded-xl ${
              isHero
                ? "w-9 h-9 sm:w-10 sm:h-10 bg-olive-muted/80 text-olive-dark"
                : "w-8 h-8 sm:w-9 sm:h-9 bg-linen text-olive"
            }`}
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
          </span>

          <input
            ref={inputRef}
            id={inputId}
            type="search"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            maxLength={240}
            placeholder={placeholder}
            aria-busy={loading}
            className={`min-w-0 flex-1 w-full bg-transparent text-charcoal placeholder:text-stone/70 focus:outline-none ${
              isHero ? "text-sm sm:text-base py-1.5" : "text-sm py-1"
            }`}
          />

          {value.length > 0 && (
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear stylist search"
              className="shrink-0 p-1.5 rounded-full text-stone hover:text-charcoal hover:bg-linen transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}

          <button
            type="submit"
            disabled={loading || trimmedValue.length === 0}
            className={`shrink-0 inline-flex items-center justify-center gap-1.5 rounded-xl bg-charcoal text-ivory font-medium transition-colors hover:bg-olive-dark disabled:opacity-45 disabled:cursor-not-allowed ${
              isHero
                ? "px-3.5 sm:px-5 py-2.5 text-xs sm:text-sm"
                : "px-3 sm:px-4 py-2 text-xs sm:text-sm"
            }`}
          >
            {loading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="w-3.5 h-3.5 sm:hidden" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{buttonText}</span>
            <span className="sm:hidden">{isHero ? "Ask" : "Go"}</span>
            {!loading && (
              <ArrowRight
                className="w-3.5 h-3.5 hidden sm:inline"
                aria-hidden="true"
              />
            )}
          </button>
        </div>
      </form>

      {showExamplePills && (
        <div
          className="flex flex-wrap items-center gap-1.5 sm:gap-2 min-w-0"
          aria-label="Example stylist prompts"
        >
          <span className="text-[11px] uppercase tracking-[0.14em] text-stone mr-0.5">
            Try:
          </span>
          {STYLIST_EXAMPLE_PROMPTS.map((prompt) => {
            const isActive =
              trimmedValue.toLowerCase() === prompt.toLowerCase();
            return (
              <button
                key={prompt}
                type="button"
                disabled={loading}
                onClick={() => handleExampleClick(prompt)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs border transition-colors ${
                  isActive
                    ? "bg-olive text-ivory border-olive font-medium"
                    : "bg-linen/80 text-charcoal border-sand hover:border-olive/60 hover:bg-ivory"
                }`}
              >
                <span>{prompt}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
