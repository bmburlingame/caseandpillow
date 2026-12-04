"use client";

import { useState } from "react";
import { Check, Minus, AlertTriangle } from "lucide-react";
import type { AdminFitRuleView } from "@/lib/contracts";
import type { AdminVariantRecord } from "@/lib/db/admin";

interface FitRulesTabProps {
  variants: AdminVariantRecord[];
  fitRules: AdminFitRuleView[];
  onRefresh: () => Promise<void>;
  onNotify: (kind: "success" | "error", message: string) => void;
}

export function FitRulesTab({
  variants,
  fitRules,
  onRefresh,
  onNotify,
}: FitRulesTabProps) {
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const insertVariants = variants.filter((v) => v.productKind === "insert");
  const coverVariants = variants.filter((v) => v.productKind === "cover");

  const ruleMap = new Map<string, AdminFitRuleView>();
  for (const rule of fitRules) {
    ruleMap.set(`${rule.coverVariantId}:${rule.insertVariantId}`, rule);
  }

  async function toggleRule(cover: AdminVariantRecord, insert: AdminVariantRecord) {
    const key = `${cover.id}:${insert.id}`;
    const currentlyEnabled = ruleMap.has(key);
    setBusyKey(key);

    try {
      const res = await fetch("/api/admin/fit-rules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coverVariantId: cover.id,
          insertVariantId: insert.id,
          enabled: !currentlyEnabled,
          fitNote: !currentlyEnabled
            ? `Verified fit: ${cover.sku} ↔ ${insert.sizeLabel || insert.sku}`
            : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update fit rule.");
      await onRefresh();
      onNotify(
        "success",
        !currentlyEnabled
          ? `Added fit rule: ${cover.sku} fits ${insert.sizeLabel || insert.sku}.`
          : `Removed fit rule: ${cover.sku} no longer fits ${insert.sizeLabel || insert.sku}.`
      );
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to toggle fit rule.");
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-sand bg-linen/60 p-5">
        <h2 className="font-serif text-xl font-semibold text-charcoal">
          Explicit Cover ↔ Insert Compatibility Matrix
        </h2>
        <p className="mt-1 text-sm text-stone">
          Every storefront fit filter, Starter Set pairing check, and server-side checkout
          validation reads directly from the <code className="font-mono text-xs">variant_fit_rules</code>{" "}
          table below. Toggle any cell to update compatibility live in PostgreSQL.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-sand bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-sand bg-ivory text-xs uppercase tracking-wider text-stone">
            <tr>
              <th className="px-6 py-3.5">Cover Variant</th>
              {insertVariants.map((ins) => (
                <th key={ins.id} className="px-4 py-3.5 text-center">
                  <div className="font-semibold text-charcoal">{ins.sizeLabel || ins.name}</div>
                  <div className="font-mono text-[11px] font-normal text-stone">{ins.sku}</div>
                </th>
              ))}
              <th className="px-4 py-3.5 text-right">Rules</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sand/60">
            {coverVariants.map((cover) => {
              const matchedCount = insertVariants.filter((ins) =>
                ruleMap.has(`${cover.id}:${ins.id}`)
              ).length;

              return (
                <tr key={cover.id} className="hover:bg-ivory/40">
                  <td className="px-6 py-3.5">
                    <div className="flex items-center gap-2.5">
                      {cover.colorHex && (
                        <span
                          className="inline-block h-4 w-4 shrink-0 rounded-full border border-charcoal/20"
                          style={{ backgroundColor: cover.colorHex }}
                        />
                      )}
                      <div>
                        <div className="font-medium text-charcoal">{cover.name}</div>
                        <div className="text-xs text-stone">
                          {cover.productName} · <span className="font-mono">{cover.sku}</span>
                        </div>
                      </div>
                    </div>
                  </td>

                  {insertVariants.map((ins) => {
                    const key = `${cover.id}:${ins.id}`;
                    const enabled = ruleMap.has(key);
                    const isBusy = busyKey === key;

                    return (
                      <td key={ins.id} className="px-4 py-3.5 text-center">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => toggleRule(cover, ins)}
                          aria-pressed={enabled}
                          aria-label={`Toggle fit rule for ${cover.sku} and ${ins.sku}`}
                          className={`inline-flex items-center justify-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                            enabled
                              ? "bg-olive text-ivory hover:bg-olive-dark"
                              : "border border-sand bg-ivory text-stone hover:border-charcoal/40 hover:text-charcoal"
                          } ${isBusy ? "opacity-50" : ""}`}
                        >
                          {enabled ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Fits
                            </>
                          ) : (
                            <>
                              <Minus className="h-3.5 w-3.5" />
                              No
                            </>
                          )}
                        </button>
                      </td>
                    );
                  })}

                  <td className="px-4 py-3.5 text-right">
                    {matchedCount === 0 ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-terracotta-muted px-2.5 py-0.5 text-xs font-medium text-terracotta-dark">
                        <AlertTriangle className="h-3 w-3" />0 rules
                      </span>
                    ) : (
                      <span className="rounded-full bg-olive-muted px-2.5 py-0.5 text-xs font-medium text-olive-dark">
                        {matchedCount} {matchedCount === 1 ? "size" : "sizes"}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
