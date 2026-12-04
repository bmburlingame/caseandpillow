"use client";

import React, { useState } from "react";
import { ChevronDown, Ruler } from "lucide-react";

interface MeasuringGuideProps {
  defaultOpen?: boolean;
  compact?: boolean;
  id?: string;
}

export function MeasuringGuide({
  defaultOpen = false,
  compact = false,
  id = "measuring-guide",
}: MeasuringGuideProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="bg-linen/80 border border-sand rounded-2xl overflow-hidden"
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        className="w-full flex items-center justify-between gap-3 px-4 sm:px-6 py-4 text-left hover:bg-linen transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="w-9 h-9 rounded-full bg-ivory border border-sand flex items-center justify-center shrink-0 text-olive">
            <Ruler className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3
              id={`${id}-heading`}
              className="font-serif text-lg sm:text-xl font-medium text-charcoal leading-snug"
            >
              How to Measure Your Existing Insert
            </h3>
            <p className="text-xs sm:text-sm text-stone">
              Seam-to-seam measuring tips so every Case &amp; Pillow cover fits
              tailored and plump.
            </p>
          </div>
        </div>
        <ChevronDown
          className={`w-5 h-5 text-stone shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          id={`${id}-panel`}
          className={`border-t border-sand px-4 sm:px-6 py-5 bg-ivory/70 space-y-5 ${
            compact ? "text-xs sm:text-sm" : "text-sm"
          }`}
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-ivory border border-sand rounded-xl p-4 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-olive">
                1. Lay Flat &amp; Pull Corners
              </p>
              <p className="text-stone leading-relaxed">
                Remove any old cover and rest your bare insert flat on a table.
                Gently straighten the outer piping seams so corners lie crisp.
              </p>
            </div>
            <div className="bg-ivory border border-sand rounded-xl p-4 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-olive">
                2. Measure Seam to Seam
              </p>
              <p className="text-stone leading-relaxed">
                Run a soft measuring tape straight across the center from outer
                seam to outer seam (not around the loft curve). Record width and
                height to the nearest inch.
              </p>
            </div>
            <div className="bg-ivory border border-sand rounded-xl p-4 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-olive">
                3. Account for Tailored Loft
              </p>
              <p className="text-stone leading-relaxed">
                Our covers are cut slightly tailored (&frac12;&Prime; trimmer) for
                a crisp designer silhouette. Match your insert&apos;s exact tag
                size—no need to size down yourself.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-sand text-stone">
                  <th className="py-2 pr-4 font-medium">Measured Insert</th>
                  <th className="py-2 pr-4 font-medium">Select Fit Size</th>
                  <th className="py-2 font-medium">Best Styling Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70 text-charcoal">
                <tr>
                  <td className="py-2.5 pr-4 whitespace-nowrap font-medium">
                    18&Prime; &times; 18&Prime; (or 17.5&Prime;&ndash;18.5&Prime;)
                  </td>
                  <td className="py-2.5 pr-4 whitespace-nowrap text-olive-dark font-medium">
                    18&Prime; &times; 18&Prime; Classic Square
                  </td>
                  <td className="py-2.5 text-stone">
                    Accent chairs, loveseats, front-layer square
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 whitespace-nowrap font-medium">
                    20&Prime; &times; 20&Prime; (or 19.5&Prime;&ndash;21&Prime;)
                  </td>
                  <td className="py-2.5 pr-4 whitespace-nowrap text-olive-dark font-medium">
                    20&Prime; &times; 20&Prime; Generous Square
                  </td>
                  <td className="py-2.5 text-stone">
                    Deep sofas, sectionals, anchor corner pillows
                  </td>
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 whitespace-nowrap font-medium">
                    14&Prime; &times; 22&Prime; (or 13&Prime;&ndash;14&Prime; &times; 21&Prime;&ndash;22&Prime;)
                  </td>
                  <td className="py-2.5 pr-4 whitespace-nowrap text-olive-dark font-medium">
                    14&Prime; &times; 22&Prime; Tailored Lumbar
                  </td>
                  <td className="py-2.5 text-stone">
                    Center sofa accent, dining bench, lower-back support
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
