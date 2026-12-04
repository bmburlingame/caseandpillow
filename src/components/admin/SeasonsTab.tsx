"use client";

import { useState } from "react";
import { Save } from "lucide-react";
import type { SeasonalCollection } from "@/lib/contracts";

interface SeasonsTabProps {
  seasons: SeasonalCollection[];
  onRefresh: () => Promise<void>;
  onNotify: (kind: "success" | "error", message: string) => void;
}

export function SeasonsTab({ seasons, onRefresh, onNotify }: SeasonsTabProps) {
  const [drafts, setDrafts] = useState<
    Record<
      string,
      {
        name: string;
        headline: string;
        description: string;
        shipmentWindowLabel: string;
        paletteCsv: string;
      }
    >
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);

  function getDraft(s: SeasonalCollection) {
    return (
      drafts[s.id] ?? {
        name: s.name,
        headline: s.headline,
        description: s.description,
        shipmentWindowLabel: s.shipmentWindowLabel,
        paletteCsv: s.paletteHexes.join(", "),
      }
    );
  }

  function patchDraft(
    s: SeasonalCollection,
    patch: Partial<{
      name: string;
      headline: string;
      description: string;
      shipmentWindowLabel: string;
      paletteCsv: string;
    }>
  ) {
    const curr = getDraft(s);
    setDrafts((prev) => ({ ...prev, [s.id]: { ...curr, ...patch } }));
  }

  async function saveSeason(s: SeasonalCollection) {
    const draft = getDraft(s);
    const paletteHexes = draft.paletteCsv
      .split(",")
      .map((hex) => hex.trim())
      .filter(Boolean);

    setSavingId(s.id);
    try {
      const res = await fetch(`/api/admin/seasons/${s.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: draft.name,
          headline: draft.headline,
          description: draft.description,
          shipmentWindowLabel: draft.shipmentWindowLabel,
          paletteHexes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update season.");
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[s.id];
        return next;
      });
      await onRefresh();
      onNotify("success", `Updated ${draft.name} seasonal collection.`);
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to save season.");
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {seasons.map((season) => {
        const draft = getDraft(season);
        const isDirty = Boolean(drafts[season.id]);

        return (
          <div
            key={season.id}
            className="rounded-2xl border border-sand bg-white p-6 shadow-sm space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-full bg-linen px-2.5 py-0.5 text-xs font-medium uppercase tracking-wider text-stone">
                  {season.slug}
                </span>
                <h3 className="mt-1 font-serif text-2xl font-semibold text-charcoal">
                  {season.name}
                </h3>
                <p className="text-xs text-stone">
                  {season.featuredCovers.length} active cover styles assigned
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {season.paletteHexes.map((hex) => (
                  <span
                    key={hex}
                    title={hex}
                    className="h-6 w-6 rounded-full border border-charcoal/15"
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-3 text-sm">
              <label className="block">
                <span className="text-xs font-medium text-stone">Display Name</span>
                <input
                  value={draft.name}
                  onChange={(e) => patchDraft(season, { name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-sand bg-ivory px-3 py-2 text-charcoal"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-stone">Editorial Headline</span>
                <input
                  value={draft.headline}
                  onChange={(e) => patchDraft(season, { headline: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-sand bg-ivory px-3 py-2 text-charcoal"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-stone">Shipment Window Label</span>
                <input
                  value={draft.shipmentWindowLabel}
                  onChange={(e) =>
                    patchDraft(season, { shipmentWindowLabel: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-sand bg-ivory px-3 py-2 text-charcoal"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-stone">Description</span>
                <textarea
                  rows={3}
                  value={draft.description}
                  onChange={(e) => patchDraft(season, { description: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-sand bg-ivory px-3 py-2 text-charcoal"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-stone">
                  Palette Hexes (comma-separated)
                </span>
                <input
                  value={draft.paletteCsv}
                  onChange={(e) => patchDraft(season, { paletteCsv: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-sand bg-ivory px-3 py-2 font-mono text-xs text-charcoal"
                />
              </label>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={!isDirty || savingId === season.id}
                onClick={() => saveSeason(season)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition ${
                  isDirty
                    ? "bg-olive text-ivory hover:bg-olive-dark"
                    : "border border-sand text-stone/60 cursor-not-allowed"
                }`}
              >
                <Save className="h-3.5 w-3.5" />
                {savingId === season.id ? "Saving..." : "Save Season"}
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
