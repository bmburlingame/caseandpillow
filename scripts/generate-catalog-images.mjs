#!/usr/bin/env node
/**
 * Generate editorial placeholder product PNGs for the Faire first-buy catalog.
 * Run: node scripts/generate-catalog-images.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const coversDir = path.join(root, "public/images/covers");
const fabricsDir = path.join(root, "public/images/fabrics");
const insertsDir = path.join(root, "public/images/inserts");

for (const dir of [coversDir, fabricsDir, insertsDir]) {
  fs.mkdirSync(dir, { recursive: true });
}

function svgCover({ bg, accent, label, motif = "grid" }) {
  let motifMarkup = "";
  if (motif === "grid") {
    motifMarkup = Array.from({ length: 6 }, (_, r) =>
      Array.from({ length: 6 }, (_, c) => {
        const x = 70 + c * 70;
        const y = 90 + r * 70;
        return `<rect x="${x}" y="${y}" width="54" height="54" rx="4" fill="none" stroke="${accent}" stroke-width="2" opacity="0.55"/>`;
      }).join("")
    ).join("");
  } else if (motif === "daisy") {
    motifMarkup = `
      <g transform="translate(280 280)" fill="${accent}" opacity="0.85">
        ${Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          const x = Math.cos(a) * 70;
          const y = Math.sin(a) * 70;
          return `<ellipse cx="${x}" cy="${y}" rx="22" ry="48" transform="rotate(${(i * 180) / 8} ${x} ${y})"/>`;
        }).join("")}
        <circle cx="0" cy="0" r="28" fill="#F5D76E"/>
      </g>`;
  } else if (motif === "palm") {
    motifMarkup = `
      <g transform="translate(280 220)" fill="none" stroke="${accent}" stroke-width="10" stroke-linecap="round" opacity="0.8">
        <path d="M0 180 C -20 80, -90 40, -140 10"/>
        <path d="M0 180 C 10 70, 70 20, 130 -10"/>
        <path d="M0 180 C -40 100, -20 40, 20 -20"/>
        <path d="M0 180 C 40 110, 30 50, -10 -30"/>
      </g>`;
  } else if (motif === "rabbit") {
    motifMarkup = `
      <g transform="translate(280 250)" fill="${accent}" opacity="0.82">
        <ellipse cx="-28" cy="-90" rx="18" ry="55"/>
        <ellipse cx="28" cy="-90" rx="18" ry="55"/>
        <circle cx="0" cy="-20" r="52"/>
        <ellipse cx="0" cy="70" rx="58" ry="72"/>
        <circle cx="-55" cy="40" r="16" fill="#E8B4B8"/>
      </g>`;
  } else if (motif === "floral") {
    motifMarkup = `
      <g transform="translate(280 280)" fill="none" stroke="${accent}" stroke-width="3" opacity="0.75">
        <circle cx="0" cy="0" r="40"/>
        <path d="M0 -40 C 50 -80, 90 -20, 40 0 C 90 20, 50 80, 0 40 C -50 80, -90 20, -40 0 C -90 -20, -50 -80, 0 -40"/>
        <circle cx="0" cy="0" r="12" fill="${accent}"/>
      </g>`;
  } else if (motif === "stripe") {
    motifMarkup = Array.from({ length: 9 }, (_, i) => {
      const x = 80 + i * 48;
      return `<rect x="${x}" y="80" width="22" height="400" fill="${accent}" opacity="${i % 2 === 0 ? 0.35 : 0.15}"/>`;
    }).join("");
  } else if (motif === "waffle") {
    motifMarkup = Array.from({ length: 8 }, (_, r) =>
      Array.from({ length: 8 }, (_, c) => {
        const x = 60 + c * 55;
        const y = 80 + r * 55;
        return `<rect x="${x}" y="${y}" width="42" height="42" rx="2" fill="${accent}" opacity="0.18"/>`;
      }).join("")
    ).join("");
  } else if (motif === "tuft") {
    motifMarkup = Array.from({ length: 4 }, (_, r) =>
      Array.from({ length: 4 }, (_, c) => {
        const x = 120 + c * 90;
        const y = 140 + r * 90;
        return `<circle cx="${x}" cy="${y}" r="18" fill="${accent}" opacity="0.45"/><circle cx="${x}" cy="${y}" r="6" fill="#F7F4EE"/>`;
      }).join("")
    ).join("");
  } else if (motif === "wave") {
    motifMarkup = `
      <g fill="none" stroke="${accent}" stroke-width="8" opacity="0.55">
        <path d="M60 180 Q 160 120, 260 180 T 460 180"/>
        <path d="M60 260 Q 160 200, 260 260 T 460 260"/>
        <path d="M60 340 Q 160 280, 260 340 T 460 340"/>
      </g>`;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="560" height="560" viewBox="0 0 560 560">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg}"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0.35"/>
    </linearGradient>
  </defs>
  <rect width="560" height="560" fill="#F4F1EA"/>
  <rect x="48" y="48" width="464" height="464" rx="28" fill="url(#g)" stroke="${accent}" stroke-width="3"/>
  ${motifMarkup}
  <rect x="48" y="430" width="464" height="82" fill="rgba(36,32,28,0.55)"/>
  <text x="280" y="478" text-anchor="middle" font-family="Georgia, serif" font-size="22" fill="#F7F4EE">${label}</text>
</svg>`;
}

function svgFabric({ bg, accent }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="560" height="560" viewBox="0 0 560 560">
  <rect width="560" height="560" fill="${bg}"/>
  ${Array.from({ length: 14 }, (_, r) =>
    Array.from({ length: 14 }, (_, c) => {
      const x = c * 40;
      const y = r * 40;
      return `<rect x="${x}" y="${y}" width="36" height="36" fill="${accent}" opacity="${((r + c) % 2) * 0.12 + 0.08}"/>`;
    }).join("")
  ).join("")}
</svg>`;
}

function svgInsert({ bg, accent, label }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="560" height="560" viewBox="0 0 560 560">
  <rect width="560" height="560" fill="#EFEAE3"/>
  <ellipse cx="280" cy="290" rx="190" ry="175" fill="${bg}" stroke="${accent}" stroke-width="4"/>
  <ellipse cx="280" cy="290" rx="150" ry="135" fill="none" stroke="${accent}" stroke-width="1.5" opacity="0.4"/>
  <text x="280" y="500" text-anchor="middle" font-family="Georgia, serif" font-size="24" fill="#3E3832">${label}</text>
</svg>`;
}

async function writePng(filePath, svg) {
  await sharp(Buffer.from(svg)).png().toFile(filePath);
  console.log("wrote", path.relative(root, filePath));
}

const basketweave = [
  { key: "offwhite", bg: "#F4F0E8", accent: "#D4CBB8", label: "Basketweave Off White" },
  { key: "khaki", bg: "#C9B896", accent: "#8F7A55", label: "Basketweave Khaki" },
  { key: "gray", bg: "#B8B6B1", accent: "#6E6C68", label: "Basketweave Gray" },
  { key: "yellow", bg: "#E8D27A", accent: "#C4A12A", label: "Basketweave Yellow" },
  { key: "green", bg: "#A8B892", accent: "#5F7350", label: "Basketweave Green" },
  { key: "brown", bg: "#9C7B5C", accent: "#5C4030", label: "Basketweave Brown" },
];

const covers = [
  ...basketweave.map((c) => ({
    file: `basketweave-${c.key}.png`,
    svg: svgCover({ bg: c.bg, accent: c.accent, label: c.label, motif: "grid" }),
  })),
  {
    file: "plush-daisy.png",
    svg: svgCover({ bg: "#F7F4EE", accent: "#E8B84A", label: "Daisy Plush", motif: "daisy" }),
  },
  {
    file: "plush-palm.png",
    svg: svgCover({ bg: "#E8F0E4", accent: "#4F7A4A", label: "Palm Tuft Plush", motif: "palm" }),
  },
  {
    file: "plush-rabbit.png",
    svg: svgCover({ bg: "#F6ECE8", accent: "#C9897A", label: "Rabbit Flower Bow", motif: "rabbit" }),
  },
  {
    file: "embroidered-floral-02.png",
    svg: svgCover({ bg: "#EEF2EA", accent: "#6F8F6A", label: "Embroidered Floral 02", motif: "floral" }),
  },
  {
    file: "embroidered-floral-03.png",
    svg: svgCover({ bg: "#F6EBE8", accent: "#C47A6A", label: "Embroidered Floral 03", motif: "floral" }),
  },
  {
    file: "embroidered-floral-04.png",
    svg: svgCover({ bg: "#E8EDF4", accent: "#4A5E7A", label: "Embroidered Floral 04", motif: "floral" }),
  },
  {
    file: "vhc-waffle-24.png",
    svg: svgCover({ bg: "#E8DFD0", accent: "#A89070", label: "VHC Waffle 24×24", motif: "waffle" }),
  },
  {
    file: "claire-stripe.png",
    svg: svgCover({ bg: "#F2EDE4", accent: "#7A8FA3", label: "Claire Stripe Linen", motif: "stripe" }),
  },
  {
    file: "amelia-stripe.png",
    svg: svgCover({ bg: "#F0E8DE", accent: "#A67C5D", label: "Amelia Stripe Linen", motif: "stripe" }),
  },
  {
    file: "tufted-type1.png",
    svg: svgCover({ bg: "#EFE6DA", accent: "#8B6F4E", label: "Tufted Geometric", motif: "tuft" }),
  },
  {
    file: "delmar-wave.png",
    svg: svgCover({ bg: "#E9E0D4", accent: "#6B5344", label: "Delmar Wave Tuft", motif: "wave" }),
  },
];

async function main() {
  for (const item of covers) {
    await writePng(path.join(coversDir, item.file), item.svg);
  }
  for (const c of basketweave) {
    await writePng(
      path.join(fabricsDir, `basketweave-${c.key}.png`),
      svgFabric({ bg: c.bg, accent: c.accent })
    );
  }
  await writePng(
    path.join(fabricsDir, "plush-cream.png"),
    svgFabric({ bg: "#F7F4EE", accent: "#E0C9A8" })
  );
  await writePng(
    path.join(fabricsDir, "embroidered-sage.png"),
    svgFabric({ bg: "#EEF2EA", accent: "#6F8F6A" })
  );
  await writePng(
    path.join(fabricsDir, "stripe-linen.png"),
    svgFabric({ bg: "#F2EDE4", accent: "#7A8FA3" })
  );
  await writePng(
    path.join(fabricsDir, "waffle-natural.png"),
    svgFabric({ bg: "#E8DFD0", accent: "#A89070" })
  );
  await writePng(
    path.join(fabricsDir, "tufted-boho.png"),
    svgFabric({ bg: "#EFE6DA", accent: "#8B6F4E" })
  );

  await writePng(
    path.join(insertsDir, "feather-18.png"),
    svgInsert({ bg: "#F5F1E8", accent: "#C4B59A", label: '18" Feather 95/5 Insert' })
  );
  await writePng(
    path.join(insertsDir, "down-alt-18.png"),
    svgInsert({ bg: "#F7F5F0", accent: "#B0A898", label: '18" Down-Alternative Insert' })
  );
  await writePng(
    path.join(insertsDir, "square-24-oos.png"),
    svgInsert({ bg: "#EDE6DA", accent: "#9A8B74", label: '24" Insert (OOS)' })
  );

  // Keep legacy insert paths working for any leftover UI references
  await writePng(
    path.join(root, "public/images/insert-square.png"),
    svgInsert({ bg: "#F7F5F0", accent: "#B0A898", label: '18" Square Insert' })
  );

  console.log("[generate-catalog-images] done");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
