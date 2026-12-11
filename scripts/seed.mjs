#!/usr/bin/env node
/**
 * Case & Pillow catalog seed — Faire first-buy inventory (2026-12-10).
 *
 * Wholesale costs (for admin notes / future cost fields):
 * - Basketweave covers: $5.19 each
 * - Plush covers (daisy / palm / rabbit): $5.54 each
 * - Embroidered floral MZY02225: $6.29 each
 * - Feather GD18: $9.15 / insert ($18.30 per 2-pack)
 * - Down-alt DL18: $7.80 / insert ($15.60 per 2-pack)
 * - OOS Claire/Amelia: $17.50; VHC 85100 set: $9.90; TYPE1 ~$10.75; Delmar $12
 *
 * Fit: every ~17.7"/18" cover → GD18 + DL18 only. VHC 24×24 → INS-24X24 only.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const { Client } = pg;
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function loadEnvIfMissing() {
  if (process.env.DATABASE_URL) return;
  for (const filename of [".env.local", ".env"]) {
    const filePath = path.join(rootDir, filename);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, "utf8");
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) process.env[key] = val;
    }
  }
}

function parseDatabaseUrl(connectionString) {
  try {
    return new URL(connectionString);
  } catch {
    return null;
  }
}

function shouldUseDatabaseSsl(connectionString) {
  const sslSetting = (process.env.DATABASE_SSL || "").trim().toLowerCase();
  if (sslSetting === "false" || sslSetting === "0" || sslSetting === "disable") {
    return false;
  }
  if (sslSetting === "true" || sslSetting === "1" || sslSetting === "require") {
    return true;
  }

  const parsed = parseDatabaseUrl(connectionString);
  const urlSslMode = (parsed?.searchParams.get("sslmode") || "").trim().toLowerCase();
  const pgSslMode = (process.env.PGSSLMODE || "").trim().toLowerCase();

  if (urlSslMode === "disable" || pgSslMode === "disable") {
    return false;
  }
  if (
    urlSslMode === "require" ||
    urlSslMode === "verify-ca" ||
    urlSslMode === "verify-full" ||
    pgSslMode === "require" ||
    pgSslMode === "verify-ca" ||
    pgSslMode === "verify-full"
  ) {
    return true;
  }

  const hostname = (parsed?.hostname || "").toLowerCase();
  if (
    !hostname ||
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]" ||
    /^dpg-[a-z0-9]+-a$/i.test(hostname)
  ) {
    return false;
  }

  if (
    hostname.endsWith(".rds.amazonaws.com") ||
    hostname.endsWith(".render.com")
  ) {
    return true;
  }

  return process.env.NODE_ENV === "production";
}

function buildClientConfig() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to run database seed.");
  }

  const wantsSsl = shouldUseDatabaseSsl(connectionString);

  return {
    connectionString,
    ssl: wantsSsl ? { rejectUnauthorized: false } : false,
  };
}

const FIT_18 = ["GD18", "DL18"];
const FIT_NOTE_18 =
  'Finished ~17.7" (size M) envelope — fits 18" × 18" inserts only (GD18 feather or DL18 down-alternative).';

const SEASONS = [
  {
    slug: "spring",
    name: "Spring",
    headline: "Embroidered florals & daisy plush",
    description:
      "Fresh botanical embroidery and soft daisy plush covers sized for 18\" inserts — lighten sofas after winter.",
    shipmentWindowLabel: "Ships mid-March",
    heroImageUrl: "/images/season-spring.png",
    paletteHexes: ["#6F8F6A", "#E8B84A", "#F7F4EE", "#C47A6A"],
    displayOrder: 1,
  },
  {
    slug: "summer",
    name: "Summer",
    headline: "Palm tuft & sunlit basketweave",
    description:
      "Palm-motif plush and bright basketweave colorways (yellow, green) for breezy, sunlit rooms.",
    shipmentWindowLabel: "Ships mid-June",
    heroImageUrl: "/images/season-summer.png",
    paletteHexes: ["#4F7A4A", "#E8D27A", "#A8B892", "#F2ECE1"],
    displayOrder: 2,
  },
  {
    slug: "fall",
    name: "Fall",
    headline: "Khaki, brown & woven neutrals",
    description:
      "Warm khaki and brown basketweave grids plus textured OOS linen favorites for hearthside layering.",
    shipmentWindowLabel: "Ships mid-September",
    heroImageUrl: "/images/season-fall.png",
    paletteHexes: ["#C9B896", "#9C7B5C", "#8B6F4E", "#EFEAE0"],
    displayOrder: 3,
  },
  {
    slug: "winter",
    name: "Winter",
    headline: "Off-white, gray & rabbit plush",
    description:
      "Quiet OffWhite and Gray basketweave with rabbit-flower plush for soft winter seating.",
    shipmentWindowLabel: "Ships early December",
    heroImageUrl: "/images/season-winter.png",
    paletteHexes: ["#F4F0E8", "#B8B6B1", "#C9897A", "#25221E"],
    displayOrder: 4,
  },
];

const INSERTS = [
  {
    productSlug: "insert-18x18-feather",
    variantSlug: "18x18-feather-95-5",
    sku: "GD18",
    name: '18" × 18" Feather 95/5 Insert',
    subtitle: "Borden Textile feather blend — sold as single inserts from 2-packs",
    sizeLabel: '18" × 18"',
    widthInches: 18,
    heightInches: 18,
    shape: "square",
    fillMaterial: "95% Feather / 5% Down",
    material: "Downproof Cotton Shell",
    priceCents: 3200,
    stockQuantity: 10,
    imageUrl: "/images/inserts/feather-18.png",
    description:
      "Single 18\" × 18\" feather insert (sourced as GD18 2PK 95/5 from Borden Textile; wholesale ~$9.15 each). Soft sink-in loft for tailored 17.7\" covers.",
    careInstructions:
      "Fluff regularly. Spot clean or professional launder; tumble dry low with dryer balls until thoroughly dry.",
  },
  {
    productSlug: "insert-18x18-down-alternative",
    variantSlug: "18x18-down-alternative",
    sku: "DL18",
    name: '18" × 18" Down-Alternative Insert',
    subtitle: "Hypoallergenic loft — sold as single inserts from 2-packs",
    sizeLabel: '18" × 18"',
    widthInches: 18,
    heightInches: 18,
    shape: "square",
    fillMaterial: "Hypoallergenic Down Alternative",
    material: "Cotton Cambric Shell",
    priceCents: 2800,
    stockQuantity: 10,
    imageUrl: "/images/inserts/down-alt-18.png",
    description:
      "Single 18\" × 18\" down-alternative insert (sourced as DL18 2PK from Borden Textile; wholesale ~$7.80 each). Crisp, resilient fill for everyday covers.",
    careInstructions:
      "Machine wash cold on gentle cycle. Tumble dry low with wool dryer balls until thoroughly dry.",
  },
  {
    productSlug: "insert-24x24-square",
    variantSlug: "24x24-square-placeholder",
    sku: "INS-24X24",
    name: '24" × 24" Square Insert',
    subtitle: "Placeholder for 24×24 covers — currently unavailable",
    sizeLabel: '24" × 24"',
    widthInches: 24,
    heightInches: 24,
    shape: "square",
    fillMaterial: "Down Alternative (when restocked)",
    material: "Cotton Shell",
    priceCents: 4200,
    stockQuantity: 0,
    imageUrl: "/images/inserts/square-24-oos.png",
    description:
      "Placeholder 24\" insert for VHC waffle-weave 24×24 covers. Not stocked in the first Faire buy — listed so fit rules stay explicit (no 18\" pairing).",
    careInstructions: "Care instructions provided when restocked.",
  },
];

const BASKETWEAVE_COLORS = [
  { key: "OffWhite", hex: "#F4F0E8", image: "basketweave-offwhite", fabric: "basketweave-offwhite" },
  { key: "Khaki", hex: "#C9B896", image: "basketweave-khaki", fabric: "basketweave-khaki" },
  { key: "Gray", hex: "#B8B6B1", image: "basketweave-gray", fabric: "basketweave-gray" },
  { key: "Yellow", hex: "#E8D27A", image: "basketweave-yellow", fabric: "basketweave-yellow" },
  { key: "Green", hex: "#A8B892", image: "basketweave-green", fabric: "basketweave-green" },
  { key: "Brown", hex: "#9C7B5C", image: "basketweave-brown", fabric: "basketweave-brown" },
];

const COVERS = [
  {
    slug: "minimalist-basketweave",
    name: "Minimalist Basketweave Cover",
    subtitle: "Quilted grid / basketweave — MKS America size M (~17.7\")",
    description:
      "Modern decorative pillow cover with a quilted basketweave grid. Finished ~17.7\" (size M); fits 18\" inserts only. Vendor MKS America; wholesale $5.19. Retail $42.",
    season: "fall",
    material: "Basketweave Polyester Blend",
    closureType: "Concealed Zipper",
    careInstructions: "Spot clean or gentle machine wash cold; hang dry.",
    roomImageUrl: "/images/covers/basketweave-khaki.png",
    fabricImageUrl: "/images/fabrics/basketweave-khaki.png",
    isFeatured: true,
    variants: BASKETWEAVE_COLORS.map((c) => ({
      sku: `MZY02230-${c.key}-M`,
      name: `Minimalist Basketweave — ${c.key}`,
      sizeLabel: '17.7" × 17.7" (fits 18")',
      widthInches: 17.7,
      heightInches: 17.7,
      shape: "square",
      colorName: c.key,
      colorHex: c.hex,
      material: "Basketweave Polyester Blend",
      priceCents: 4200,
      stockQuantity: 3,
      isActive: true,
      imageUrl: `/images/covers/${c.image}.png`,
      fabricCloseUpUrl: `/images/fabrics/${c.fabric}.png`,
      fitsInsertSkus: FIT_18,
      fitNote: FIT_NOTE_18,
    })),
  },
  {
    slug: "plush-daisy",
    name: "Daisy Plush Cover",
    subtitle: "Tufted daisy motif plush — ~17.72\"",
    description:
      "Soft plush cover with raised daisy centers. Size ~17.72\" square; fits 18\" inserts only. Wholesale $5.54. Retail $44.",
    season: "spring",
    material: "Plush Polyester",
    closureType: "Concealed Zipper",
    careInstructions: "Spot clean; gentle cold wash if needed; air dry.",
    roomImageUrl: "/images/covers/plush-daisy.png",
    fabricImageUrl: "/images/fabrics/plush-cream.png",
    isFeatured: true,
    variants: [
      {
        sku: "MZY02226-Daisy-M",
        name: "Daisy Plush — White / Yellow",
        sizeLabel: '17.72" × 17.72" (fits 18")',
        widthInches: 17.72,
        heightInches: 17.72,
        shape: "square",
        colorName: "White Daisy",
        colorHex: "#F7F4EE",
        material: "Plush Polyester",
        priceCents: 4400,
        stockQuantity: 3,
        isActive: true,
        imageUrl: "/images/covers/plush-daisy.png",
        fabricCloseUpUrl: "/images/fabrics/plush-cream.png",
        fitsInsertSkus: FIT_18,
        fitNote: FIT_NOTE_18,
      },
    ],
  },
  {
    slug: "plush-palm",
    name: "Palm Tuft Plush Cover",
    subtitle: "Green palm / tuft plush — ~17.72\"",
    description:
      "Plush cover with palm-leaf tuft motif in green. Size ~17.72\"; fits 18\" inserts only. Wholesale $5.54. Retail $44.",
    season: "summer",
    material: "Plush Polyester",
    closureType: "Concealed Zipper",
    careInstructions: "Spot clean; gentle cold wash if needed; air dry.",
    roomImageUrl: "/images/covers/plush-palm.png",
    fabricImageUrl: "/images/fabrics/plush-cream.png",
    isFeatured: true,
    variants: [
      {
        sku: "MZY02226-Palm-M",
        name: "Palm Tuft Plush — Green",
        sizeLabel: '17.72" × 17.72" (fits 18")',
        widthInches: 17.72,
        heightInches: 17.72,
        shape: "square",
        colorName: "Palm Green",
        colorHex: "#4F7A4A",
        material: "Plush Polyester",
        priceCents: 4400,
        stockQuantity: 3,
        isActive: true,
        imageUrl: "/images/covers/plush-palm.png",
        fabricCloseUpUrl: "/images/fabrics/plush-cream.png",
        fitsInsertSkus: FIT_18,
        fitNote: FIT_NOTE_18,
      },
    ],
  },
  {
    slug: "plush-rabbit-flower-bow",
    name: "Rabbit Flower Bow Plush Cover",
    subtitle: "MZY02226 rabbit floral plush — ~17.72\"",
    description:
      "Rabbit Flower Bow Pattern plush cover (MZY02226-A_Rabbit-M). Size ~17.72\"; fits 18\" inserts only. Wholesale $5.54. Retail $44.",
    season: "winter",
    material: "Plush Polyester",
    closureType: "Concealed Zipper",
    careInstructions: "Spot clean; gentle cold wash if needed; air dry.",
    roomImageUrl: "/images/covers/plush-rabbit.png",
    fabricImageUrl: "/images/fabrics/plush-cream.png",
    isFeatured: true,
    variants: [
      {
        sku: "MZY02226-A_Rabbit-M",
        name: "Rabbit Flower Bow — Blush",
        sizeLabel: '17.72" × 17.72" (fits 18")',
        widthInches: 17.72,
        heightInches: 17.72,
        shape: "square",
        colorName: "Rabbit Blush",
        colorHex: "#C9897A",
        material: "Plush Polyester",
        priceCents: 4400,
        stockQuantity: 3,
        isActive: true,
        imageUrl: "/images/covers/plush-rabbit.png",
        fabricCloseUpUrl: "/images/fabrics/plush-cream.png",
        fitsInsertSkus: FIT_18,
        fitNote: FIT_NOTE_18,
      },
    ],
  },
  {
    slug: "embroidered-floral-towel",
    name: "Embroidered Floral Cover",
    subtitle: "Modern minimalist towel embroidery — MZY02225",
    description:
      "Towel-embroidered floral pillow cover (MZY02225). Size ~17.72\"; fits 18\" inserts only. Wholesale $6.29. Retail $46.",
    season: "spring",
    material: "Embroidered Cotton Blend",
    closureType: "Concealed Zipper",
    careInstructions: "Gentle cold wash inside out; hang dry; do not iron embroidery.",
    roomImageUrl: "/images/covers/embroidered-floral-02.png",
    fabricImageUrl: "/images/fabrics/embroidered-sage.png",
    isFeatured: true,
    variants: [
      {
        sku: "MZY02225-Color_02-M",
        name: "Embroidered Floral — Color 02 Sage Bloom",
        sizeLabel: '17.72" × 17.72" (fits 18")',
        widthInches: 17.72,
        heightInches: 17.72,
        shape: "square",
        colorName: "Sage Bloom",
        colorHex: "#6F8F6A",
        material: "Embroidered Cotton Blend",
        priceCents: 4600,
        stockQuantity: 3,
        isActive: true,
        imageUrl: "/images/covers/embroidered-floral-02.png",
        fabricCloseUpUrl: "/images/fabrics/embroidered-sage.png",
        fitsInsertSkus: FIT_18,
        fitNote: FIT_NOTE_18,
      },
      {
        sku: "MZY02225-Color_03-M",
        name: "Embroidered Floral — Color 03 Blush Petal",
        sizeLabel: '17.72" × 17.72" (fits 18")',
        widthInches: 17.72,
        heightInches: 17.72,
        shape: "square",
        colorName: "Blush Petal",
        colorHex: "#C47A6A",
        material: "Embroidered Cotton Blend",
        priceCents: 4600,
        stockQuantity: 3,
        isActive: true,
        imageUrl: "/images/covers/embroidered-floral-03.png",
        fabricCloseUpUrl: "/images/fabrics/embroidered-sage.png",
        fitsInsertSkus: FIT_18,
        fitNote: FIT_NOTE_18,
      },
      {
        sku: "MZY02225-Color_04-M",
        name: "Embroidered Floral — Color 04 Navy Stem",
        sizeLabel: '17.72" × 17.72" (fits 18")',
        widthInches: 17.72,
        heightInches: 17.72,
        shape: "square",
        colorName: "Navy Stem",
        colorHex: "#4A5E7A",
        material: "Embroidered Cotton Blend",
        priceCents: 4600,
        stockQuantity: 3,
        isActive: true,
        imageUrl: "/images/covers/embroidered-floral-04.png",
        fabricCloseUpUrl: "/images/fabrics/embroidered-sage.png",
        fitsInsertSkus: FIT_18,
        fitNote: FIT_NOTE_18,
      },
    ],
  },

  // ---- OUT OF STOCK (listed, stock=0) ----
  {
    slug: "vhc-waffle-weave-24",
    name: "VHC Waffle Weave Cover Set",
    subtitle: "Natural waffle weave 24×24 set/2 — does not fit 18\" inserts",
    description:
      "VHC Brands Waffle Weave Natural Pillow Cover Set/2 (SKU 85100). Size 24×24 only — requires 24\" inserts; not compatible with 18\" inserts. Wholesale $9.90/set. Currently out of stock.",
    season: "fall",
    material: "Waffle Weave Cotton",
    closureType: "Concealed Zipper",
    careInstructions: "Machine wash cold gentle; tumble dry low.",
    roomImageUrl: "/images/covers/vhc-waffle-24.png",
    fabricImageUrl: "/images/fabrics/waffle-natural.png",
    isFeatured: false,
    variants: [
      {
        sku: "85100",
        name: "VHC Waffle Weave — Natural 24×24",
        sizeLabel: '24" × 24"',
        widthInches: 24,
        heightInches: 24,
        shape: "square",
        colorName: "Natural",
        colorHex: "#E8DFD0",
        material: "Waffle Weave Cotton",
        priceCents: 4800,
        stockQuantity: 0,
        isActive: true,
        imageUrl: "/images/covers/vhc-waffle-24.png",
        fabricCloseUpUrl: "/images/fabrics/waffle-natural.png",
        fitsInsertSkus: ["INS-24X24"],
        fitNote:
          '24×24 cover — fits 24" inserts only. Does not fit 18" inserts (GD18 / DL18).',
      },
    ],
  },
  {
    slug: "claire-stripe-linen",
    name: "Claire Pillow Cover",
    subtitle: "Cotton & Crate striped linen — 18×18",
    description:
      "Claire striped linen pillow cover (PC-LAY-D08-18x18) from Cotton & Crate. Fits 18\" inserts. Wholesale $17.50. Retail $48. Currently out of stock.",
    season: "summer",
    material: "Striped Linen",
    closureType: "Concealed Zipper",
    careInstructions: "Dry clean or gentle cold wash; line dry.",
    roomImageUrl: "/images/covers/claire-stripe.png",
    fabricImageUrl: "/images/fabrics/stripe-linen.png",
    isFeatured: false,
    variants: [
      {
        sku: "PC-LAY-D08-18x18",
        name: "Claire — Striped Linen 18×18",
        sizeLabel: '18" × 18"',
        widthInches: 18,
        heightInches: 18,
        shape: "square",
        colorName: "Claire Stripe",
        colorHex: "#7A8FA3",
        material: "Striped Linen",
        priceCents: 4800,
        stockQuantity: 0,
        isActive: true,
        imageUrl: "/images/covers/claire-stripe.png",
        fabricCloseUpUrl: "/images/fabrics/stripe-linen.png",
        fitsInsertSkus: FIT_18,
        fitNote: FIT_NOTE_18,
      },
    ],
  },
  {
    slug: "amelia-stripe-linen",
    name: "Amelia Pillow Cover",
    subtitle: "Cotton & Crate striped linen — 18×18",
    description:
      "Amelia striped linen pillow cover (PC-LAY-D06-18X18) from Cotton & Crate. Fits 18\" inserts. Wholesale $17.50. Retail $48. Currently out of stock.",
    season: "summer",
    material: "Striped Linen",
    closureType: "Concealed Zipper",
    careInstructions: "Dry clean or gentle cold wash; line dry.",
    roomImageUrl: "/images/covers/amelia-stripe.png",
    fabricImageUrl: "/images/fabrics/stripe-linen.png",
    isFeatured: false,
    variants: [
      {
        sku: "PC-LAY-D06-18X18",
        name: "Amelia — Striped Linen 18×18",
        sizeLabel: '18" × 18"',
        widthInches: 18,
        heightInches: 18,
        shape: "square",
        colorName: "Amelia Stripe",
        colorHex: "#A67C5D",
        material: "Striped Linen",
        priceCents: 4800,
        stockQuantity: 0,
        isActive: true,
        imageUrl: "/images/covers/amelia-stripe.png",
        fabricCloseUpUrl: "/images/fabrics/stripe-linen.png",
        fitsInsertSkus: FIT_18,
        fitNote: FIT_NOTE_18,
      },
    ],
  },
  {
    slug: "tufted-geometric-type1",
    name: "Tufted Geometric Cover",
    subtitle: "Boho diamond tuft + tassels — TYPE1",
    description:
      "Tufted geometric / TYPE1 single pillowcase (CWMM7705-TYPE1-Single-pillowcase). Boho diamond tufts with tassels. Assumed 18\" fit. Wholesale ~$10.75. Currently out of stock.",
    season: "fall",
    material: "Tufted Cotton Blend",
    closureType: "Concealed Zipper / Tassel Trim",
    careInstructions: "Spot clean preferred; gentle cold wash; air dry.",
    roomImageUrl: "/images/covers/tufted-type1.png",
    fabricImageUrl: "/images/fabrics/tufted-boho.png",
    isFeatured: false,
    variants: [
      {
        sku: "CWMM7705-TYPE1-Single-pillowcase",
        name: "Tufted Geometric TYPE1",
        sizeLabel: '18" × 18"',
        widthInches: 18,
        heightInches: 18,
        shape: "square",
        colorName: "Natural Tuft",
        colorHex: "#EFE6DA",
        material: "Tufted Cotton Blend",
        priceCents: 4600,
        stockQuantity: 0,
        isActive: true,
        imageUrl: "/images/covers/tufted-type1.png",
        fabricCloseUpUrl: "/images/fabrics/tufted-boho.png",
        fitsInsertSkus: FIT_18,
        fitNote: FIT_NOTE_18,
      },
    ],
  },
  {
    slug: "delmar-wave-tuft",
    name: "Delmar Wave Tuft Cover",
    subtitle: "Modern eclectic wavy tuft — 18×18",
    description:
      "Delmar Decor Modern Eclectic Throw Pillow Cover 18×18 (TPC3-BRN and colorways). Wavy tuft texture. Fits 18\" inserts. Wholesale $12. Currently out of stock.",
    season: "fall",
    material: "Tufted Polyester Blend",
    closureType: "Concealed Zipper",
    careInstructions: "Spot clean; gentle cold wash; air dry.",
    roomImageUrl: "/images/covers/delmar-wave.png",
    fabricImageUrl: "/images/fabrics/tufted-boho.png",
    isFeatured: false,
    variants: [
      {
        sku: "TPC3-BRN",
        name: "Delmar Wave Tuft — Brown",
        sizeLabel: '18" × 18"',
        widthInches: 18,
        heightInches: 18,
        shape: "square",
        colorName: "Brown",
        colorHex: "#6B5344",
        material: "Tufted Polyester Blend",
        priceCents: 4400,
        stockQuantity: 0,
        isActive: true,
        imageUrl: "/images/covers/delmar-wave.png",
        fabricCloseUpUrl: "/images/fabrics/tufted-boho.png",
        fitsInsertSkus: FIT_18,
        fitNote: FIT_NOTE_18,
      },
    ],
  },
];

// Quarterly subscription pricing — 18" inserts only (feather + down-alt)
const SUBSCRIPTION_TIERS = [
  { insertSku: "GD18", coversPerShipment: 1, priceCentsPerQuarter: 3900, savingsPercent: 12 },
  { insertSku: "GD18", coversPerShipment: 2, priceCentsPerQuarter: 7400, savingsPercent: 16 },
  { insertSku: "GD18", coversPerShipment: 4, priceCentsPerQuarter: 13800, savingsPercent: 22 },
  { insertSku: "DL18", coversPerShipment: 1, priceCentsPerQuarter: 3600, savingsPercent: 12 },
  { insertSku: "DL18", coversPerShipment: 2, priceCentsPerQuarter: 6800, savingsPercent: 16 },
  { insertSku: "DL18", coversPerShipment: 4, priceCentsPerQuarter: 12800, savingsPercent: 22 },
];

const KEEP_PRODUCT_SLUGS = new Set([
  ...INSERTS.map((i) => i.productSlug),
  ...COVERS.map((c) => c.slug),
]);
const KEEP_SKUS = new Set([
  ...INSERTS.map((i) => i.sku),
  ...COVERS.flatMap((c) => c.variants.map((v) => v.sku)),
]);

async function seed() {
  loadEnvIfMissing();
  const client = new Client(buildClientConfig());
  await client.connect();

  try {
    await client.query("BEGIN");

    // 1. Upsert Seasons
    for (const season of SEASONS) {
      await client.query(
        `
        INSERT INTO seasons (
          slug, name, headline, description, shipment_window_label,
          hero_image_url, palette_hexes, display_order, updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
        ON CONFLICT (slug) DO UPDATE SET
          name = EXCLUDED.name,
          headline = EXCLUDED.headline,
          description = EXCLUDED.description,
          shipment_window_label = EXCLUDED.shipment_window_label,
          hero_image_url = EXCLUDED.hero_image_url,
          palette_hexes = EXCLUDED.palette_hexes,
          display_order = EXCLUDED.display_order,
          updated_at = NOW()
        `,
        [
          season.slug,
          season.name,
          season.headline,
          season.description,
          season.shipmentWindowLabel,
          season.heroImageUrl,
          season.paletteHexes,
          season.displayOrder,
        ]
      );
    }

    // 2. Upsert Inserts
    const insertVariantIdBySku = new Map();
    for (const ins of INSERTS) {
      const prodRes = await client.query(
        `
        INSERT INTO products (
          slug, kind, name, subtitle, description, season_slug,
          material, closure_type, care_instructions, fill_material,
          room_image_url, fabric_image_url, is_active, is_featured, updated_at
        )
        VALUES ($1, 'insert', $2, $3, $4, NULL, $5, NULL, $6, $7, $8, $8, TRUE, TRUE, NOW())
        ON CONFLICT (slug) DO UPDATE SET
          name = EXCLUDED.name,
          subtitle = EXCLUDED.subtitle,
          description = EXCLUDED.description,
          material = EXCLUDED.material,
          care_instructions = EXCLUDED.care_instructions,
          fill_material = EXCLUDED.fill_material,
          room_image_url = EXCLUDED.room_image_url,
          fabric_image_url = EXCLUDED.fabric_image_url,
          is_active = TRUE,
          updated_at = NOW()
        RETURNING id
        `,
        [
          ins.productSlug,
          ins.name,
          ins.subtitle,
          ins.description,
          ins.material,
          ins.careInstructions,
          ins.fillMaterial,
          ins.imageUrl,
        ]
      );
      const productId = prodRes.rows[0].id;

      const varRes = await client.query(
        `
        INSERT INTO product_variants (
          product_id, sku, slug, name, size_label, width_inches, height_inches,
          shape, color_name, color_hex, material, fill_material, description,
          care_instructions, price_cents, stock_quantity, is_active,
          image_url, fabric_closeup_url, updated_at
        )
        VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, 'Natural Ivory', '#F7F4EE', $9, $10, $11,
          $12, $13, $14, TRUE, $15, $15, NOW()
        )
        ON CONFLICT (sku) DO UPDATE SET
          product_id = EXCLUDED.product_id,
          slug = EXCLUDED.slug,
          name = EXCLUDED.name,
          size_label = EXCLUDED.size_label,
          width_inches = EXCLUDED.width_inches,
          height_inches = EXCLUDED.height_inches,
          shape = EXCLUDED.shape,
          material = EXCLUDED.material,
          fill_material = EXCLUDED.fill_material,
          description = EXCLUDED.description,
          care_instructions = EXCLUDED.care_instructions,
          price_cents = EXCLUDED.price_cents,
          stock_quantity = EXCLUDED.stock_quantity,
          is_active = TRUE,
          image_url = EXCLUDED.image_url,
          fabric_closeup_url = EXCLUDED.fabric_closeup_url,
          updated_at = NOW()
        RETURNING id
        `,
        [
          productId,
          ins.sku,
          ins.variantSlug,
          ins.name,
          ins.sizeLabel,
          ins.widthInches,
          ins.heightInches,
          ins.shape,
          ins.material,
          ins.fillMaterial,
          ins.description,
          ins.careInstructions,
          ins.priceCents,
          ins.stockQuantity,
          ins.imageUrl,
        ]
      );

      insertVariantIdBySku.set(ins.sku, varRes.rows[0].id);
    }

    // 3. Upsert Covers + rebuild fit rules per cover variant
    let coverVariantCount = 0;
    let fitRuleCount = 0;
    for (const cover of COVERS) {
      const prodRes = await client.query(
        `
        INSERT INTO products (
          slug, kind, name, subtitle, description, season_slug,
          material, closure_type, care_instructions, fill_material,
          room_image_url, fabric_image_url, is_active, is_featured, updated_at
        )
        VALUES ($1, 'cover', $2, $3, $4, $5, $6, $7, $8, NULL, $9, $10, TRUE, $11, NOW())
        ON CONFLICT (slug) DO UPDATE SET
          name = EXCLUDED.name,
          subtitle = EXCLUDED.subtitle,
          description = EXCLUDED.description,
          season_slug = EXCLUDED.season_slug,
          material = EXCLUDED.material,
          closure_type = EXCLUDED.closure_type,
          care_instructions = EXCLUDED.care_instructions,
          room_image_url = EXCLUDED.room_image_url,
          fabric_image_url = EXCLUDED.fabric_image_url,
          is_active = TRUE,
          is_featured = EXCLUDED.is_featured,
          updated_at = NOW()
        RETURNING id
        `,
        [
          cover.slug,
          cover.name,
          cover.subtitle,
          cover.description,
          cover.season,
          cover.material,
          cover.closureType,
          cover.careInstructions,
          cover.roomImageUrl,
          cover.fabricImageUrl,
          cover.isFeatured,
        ]
      );
      const productId = prodRes.rows[0].id;

      for (const variant of cover.variants) {
        const varRes = await client.query(
          `
          INSERT INTO product_variants (
            product_id, sku, name, size_label, width_inches, height_inches,
            shape, color_name, color_hex, material, price_cents, stock_quantity,
            is_active, image_url, fabric_closeup_url, updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, NOW())
          ON CONFLICT (sku) DO UPDATE SET
            product_id = EXCLUDED.product_id,
            name = EXCLUDED.name,
            size_label = EXCLUDED.size_label,
            width_inches = EXCLUDED.width_inches,
            height_inches = EXCLUDED.height_inches,
            shape = EXCLUDED.shape,
            color_name = EXCLUDED.color_name,
            color_hex = EXCLUDED.color_hex,
            material = EXCLUDED.material,
            price_cents = EXCLUDED.price_cents,
            stock_quantity = EXCLUDED.stock_quantity,
            is_active = EXCLUDED.is_active,
            image_url = EXCLUDED.image_url,
            fabric_closeup_url = EXCLUDED.fabric_closeup_url,
            updated_at = NOW()
          RETURNING id
          `,
          [
            productId,
            variant.sku,
            variant.name,
            variant.sizeLabel,
            variant.widthInches,
            variant.heightInches,
            variant.shape,
            variant.colorName,
            variant.colorHex,
            variant.material,
            variant.priceCents,
            variant.stockQuantity,
            variant.isActive,
            variant.imageUrl,
            variant.fabricCloseUpUrl,
          ]
        );
        const coverVariantId = varRes.rows[0].id;
        coverVariantCount += 1;

        await client.query(
          `DELETE FROM variant_fit_rules WHERE cover_variant_id = $1`,
          [coverVariantId]
        );

        for (const insertSku of variant.fitsInsertSkus) {
          const insertVariantId = insertVariantIdBySku.get(insertSku);
          if (!insertVariantId) {
            throw new Error(`Unknown insert SKU in seed fit rule: ${insertSku}`);
          }
          await client.query(
            `
            INSERT INTO variant_fit_rules (cover_variant_id, insert_variant_id, fit_note)
            VALUES ($1, $2, $3)
            ON CONFLICT (cover_variant_id, insert_variant_id) DO UPDATE SET
              fit_note = EXCLUDED.fit_note
            `,
            [coverVariantId, insertVariantId, variant.fitNote || null]
          );
          fitRuleCount += 1;
        }
      }
    }

    // 4. Deactivate legacy demo products / variants not in this Faire catalog
    await client.query(
      `
      UPDATE product_variants
      SET is_active = FALSE, updated_at = NOW()
      WHERE sku <> ALL($1::text[])
      `,
      [Array.from(KEEP_SKUS)]
    );
    await client.query(
      `
      UPDATE products
      SET is_active = FALSE, updated_at = NOW()
      WHERE slug <> ALL($1::text[])
      `,
      [Array.from(KEEP_PRODUCT_SLUGS)]
    );
    await client.query(
      `
      DELETE FROM variant_fit_rules vfr
      USING product_variants cv
      WHERE vfr.cover_variant_id = cv.id
        AND cv.sku <> ALL($1::text[])
      `,
      [Array.from(KEEP_SKUS)]
    );

    // 5. Upsert Quarterly Subscription Plan + Tiers (18" only)
    const nextBillingDate = new Date();
    nextBillingDate.setUTCMonth(nextBillingDate.getUTCMonth() + 3);
    nextBillingDate.setUTCDate(1);
    nextBillingDate.setUTCHours(14, 0, 0, 0);

    const planRes = await client.query(
      `
      INSERT INTO subscription_plans (
        slug, name, description, billing_interval_months, is_active,
        first_shipment_window, next_billing_date, allowed_covers_per_shipment, updated_at
      )
      VALUES (
        'seasonal-cover-club',
        'Seasonal Cover Club',
        'Receive freshly curated seasonal pillow covers every quarter tailored to your 18" insert. Skip any season, pause, or cancel anytime with one click.',
        3,
        TRUE,
        'Ships with next seasonal drop (mid-March)',
        $1,
        '{1,2,4}',
        NOW()
      )
      ON CONFLICT (slug) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        billing_interval_months = EXCLUDED.billing_interval_months,
        is_active = TRUE,
        first_shipment_window = EXCLUDED.first_shipment_window,
        next_billing_date = EXCLUDED.next_billing_date,
        allowed_covers_per_shipment = EXCLUDED.allowed_covers_per_shipment,
        updated_at = NOW()
      RETURNING id
      `,
      [nextBillingDate.toISOString()]
    );
    const planId = planRes.rows[0].id;

    const keepInsertIds = Array.from(insertVariantIdBySku.values());
    await client.query(
      `
      DELETE FROM subscription_plan_tiers
      WHERE plan_id = $1
        AND insert_variant_id <> ALL($2::uuid[])
      `,
      [planId, keepInsertIds]
    );

    for (const tier of SUBSCRIPTION_TIERS) {
      const insertVariantId = insertVariantIdBySku.get(tier.insertSku);
      if (!insertVariantId) {
        throw new Error(`Unknown insert SKU in subscription tier: ${tier.insertSku}`);
      }
      await client.query(
        `
        INSERT INTO subscription_plan_tiers (
          plan_id, insert_variant_id, covers_per_shipment,
          price_cents_per_quarter, savings_percent
        )
        VALUES ($1, $2, $3, $4, $5)
        ON CONFLICT (plan_id, insert_variant_id, covers_per_shipment) DO UPDATE SET
          price_cents_per_quarter = EXCLUDED.price_cents_per_quarter,
          savings_percent = EXCLUDED.savings_percent
        `,
        [
          planId,
          insertVariantId,
          tier.coversPerShipment,
          tier.priceCentsPerQuarter,
          tier.savingsPercent,
        ]
      );
    }

    await client.query("COMMIT");
    console.log(
      `[seed] Faire catalog complete: ${SEASONS.length} seasons, ${INSERTS.length} inserts, ${COVERS.length} cover products (${coverVariantCount} variants, ${fitRuleCount} explicit fit rules), 1 quarterly plan (${SUBSCRIPTION_TIERS.length} tiers). Legacy demo SKUs deactivated.`
    );
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    await client.end();
  }
}

seed().catch((err) => {
  console.error("[seed] failed:", err);
  process.exit(1);
});
