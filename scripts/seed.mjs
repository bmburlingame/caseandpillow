#!/usr/bin/env node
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

const SEASONS = [
  {
    slug: "spring",
    name: "Spring",
    headline: "Washed Linen & Soft Garden Clay",
    description:
      "Airy Belgian linens, breathable slub cottons, and sun-washed botanical hues crafted to lighten living spaces after winter.",
    shipmentWindowLabel: "Ships mid-March",
    heroImageUrl: "/images/season-spring.png",
    paletteHexes: ["#7D8A6B", "#DDD3C2", "#C98C78", "#F7F4EE"],
    displayOrder: 1,
  },
  {
    slug: "summer",
    name: "Summer",
    headline: "Sunbaked Terracotta & Coastal Weaves",
    description:
      "Crisp yarn-dyed stripes, heavyweight sun-dried linen, and sculpted matelassé textures made for long, bright afternoons.",
    shipmentWindowLabel: "Ships mid-June",
    heroImageUrl: "/images/season-summer.png",
    paletteHexes: ["#8FA3B3", "#B66345", "#F2ECE1", "#E3DACB"],
    displayOrder: 2,
  },
  {
    slug: "fall",
    name: "Fall",
    headline: "Brushed Wool, Ochre Velvet & Bouclé",
    description:
      "Tactile herringbone weaves, matte cotton velvet, and cozy rust bouclé that bring hearthside warmth to any sofa.",
    shipmentWindowLabel: "Ships mid-September",
    heroImageUrl: "/images/season-fall.png",
    paletteHexes: ["#5E674C", "#B8833E", "#9F5137", "#EFEAE0"],
    displayOrder: 3,
  },
  {
    slug: "winter",
    name: "Winter",
    headline: "Alpine Bouclé, Deep Moss & Corduroy",
    description:
      "Plush deep-pile velvet, heavy winter ivory bouclé, and wide-wale corduroy tailored for restorative evenings indoors.",
    shipmentWindowLabel: "Ships early December",
    heroImageUrl: "/images/season-winter.png",
    paletteHexes: ["#ECE6DA", "#3E4D3B", "#4E3E35", "#25221E"],
    displayOrder: 4,
  },
];

const INSERTS = [
  {
    productSlug: "insert-18x18-square",
    variantSlug: "18x18-square-down-alternative",
    sku: "INS-18X18",
    name: '18" × 18" Square Down-Alternative Insert',
    subtitle: "Crisp, hypoallergenic loft for accent chairs & compact sofas",
    sizeLabel: '18" × 18"',
    widthInches: 18,
    heightInches: 18,
    shape: "square",
    fillMaterial: "Hypoallergenic Micro-Denier Down Alternative",
    material: "233-Thread-Count Organic Cotton Cambric Shell",
    priceCents: 2800,
    stockQuantity: 45,
    imageUrl: "/images/insert-square.png",
    description:
      "Engineered with resilient, cloud-soft micro-denier fill inside a double-stitched organic cotton shell. Holds a tailored karate-chop silhouette without flattening.",
    careInstructions:
      "Machine wash cold on gentle cycle with mild detergent. Tumble dry low with wool dryer balls until thoroughly dry.",
  },
  {
    productSlug: "insert-20x20-classic-square",
    variantSlug: "20x20-classic-square-feather-down",
    sku: "INS-20X20",
    name: '20" × 20" Classic Square Feather-Down Insert',
    subtitle: "Our signature living-room foundation with sink-in drape",
    sizeLabel: '20" × 20"',
    widthInches: 20,
    heightInches: 20,
    shape: "square",
    fillMaterial: "90/10 RDS-Certified Duck Feather & Down Blend",
    material: "260-Thread-Count Downproof Cotton Twill Shell",
    priceCents: 3600,
    stockQuantity: 50,
    imageUrl: "/images/insert-square-20.png",
    description:
      "Generously overfilled by 10% with ethically sourced 90/10 feather and down so every 20×20 Case & Pillow cover looks full to the corners for years.",
    careInstructions:
      "Fluff regularly and air in indirect sunlight. Spot clean or professional launder only; tumble dry low with dryer balls.",
  },
  {
    productSlug: "insert-14x22-lumbar",
    variantSlug: "14x22-lumbar-support",
    sku: "INS-14X22",
    name: '14" × 22" Lumbar Support Insert',
    subtitle: "Structured lower-back support for sectionals, beds & benches",
    sizeLabel: '14" × 22" Lumbar',
    widthInches: 22,
    heightInches: 14,
    shape: "lumbar",
    fillMaterial: "High-Resilience Down-Alternative & Feather Core",
    material: "240-Thread-Count Organic Cotton Sateen Shell",
    priceCents: 3200,
    stockQuantity: 30,
    imageUrl: "/images/insert-lumbar.png",
    description:
      "Weighted for balanced ergonomic support while maintaining relaxed visual warmth at the center of a sofa or layered on a bed.",
    careInstructions:
      "Machine wash cold on delicate cycle. Tumble dry low with clean tennis or wool dryer balls until completely dry.",
  },
];

const COVERS = [
  // ---- SPRING ----
  {
    slug: "meadow-washed-linen",
    name: "Meadow Washed Linen Cover",
    subtitle: "Stonewashed Belgian flax with relaxed drape",
    description:
      "Garment-washed in small batches for an effortlessly lived-in softness that grows richer with every wash. Finished with a knife-edge seam and concealed brass zipper.",
    season: "spring",
    material: "Belgian Washed Linen",
    closureType: "Concealed YKK Brass Zipper",
    careInstructions:
      "Machine wash cold with like colors on gentle cycle. Line dry or tumble dry low; warm iron if desired.",
    roomImageUrl: "/images/covers/meadow-washed-linen.png",
    fabricImageUrl: "/images/fabrics/linen-sage.png",
    isFeatured: true,
    variants: [
      {
        sku: "COV-MEADOW-18",
        name: 'Meadow Washed Linen — 18" Square',
        sizeLabel: '18" × 18"',
        widthInches: 18,
        heightInches: 18,
        shape: "square",
        colorName: "Sage Olive",
        colorHex: "#7D8A6B",
        material: "Belgian Washed Linen",
        priceCents: 4400,
        stockQuantity: 24,
        isActive: true,
        imageUrl: "/images/covers/meadow-washed-linen.png",
        fabricCloseUpUrl: "/images/fabrics/linen-sage.png",
        fitsInsertSkus: ["INS-18X18"],
        fitNote: 'Tailored 17.5" finished envelope for crisp 18" × 18" corner fill.',
      },
      {
        sku: "COV-MEADOW-20",
        name: 'Meadow Washed Linen — 20" Classic Square',
        sizeLabel: '20" × 20"',
        widthInches: 20,
        heightInches: 20,
        shape: "square",
        colorName: "Sage Olive",
        colorHex: "#7D8A6B",
        material: "Belgian Washed Linen",
        priceCents: 4800,
        stockQuantity: 32,
        isActive: true,
        imageUrl: "/images/covers/meadow-washed-linen.png",
        fabricCloseUpUrl: "/images/fabrics/linen-sage.png",
        fitsInsertSkus: ["INS-20X20"],
        fitNote: 'Tailored 19.5" finished envelope for plush 20" × 20" drape.',
      },
    ],
  },
  {
    slug: "oatmeal-slub-cotton",
    name: "Oatmeal Slub Cotton Cover",
    subtitle: "Organic textured weave in warm unbleached neutral",
    description:
      "Loomed from thick-and-thin organic cotton yarns that lend quiet architectural texture to neutral palettes. Effortlessly pairs with every seasonal shade.",
    season: "spring",
    material: "Organic Slub Cotton",
    closureType: "Hidden Bottom Zipper",
    careInstructions:
      "Machine wash cold gentle. Reshape while damp and lay flat or tumble dry low.",
    roomImageUrl: "/images/covers/oatmeal-slub-cotton.png",
    fabricImageUrl: "/images/fabrics/cotton-oatmeal.png",
    isFeatured: true,
    variants: [
      {
        sku: "COV-OATMEAL-18",
        name: 'Oatmeal Slub Cotton — 18" Square',
        sizeLabel: '18" × 18"',
        widthInches: 18,
        heightInches: 18,
        shape: "square",
        colorName: "Warm Oatmeal",
        colorHex: "#DDD3C2",
        material: "Organic Slub Cotton",
        priceCents: 3800,
        stockQuantity: 28,
        isActive: true,
        imageUrl: "/images/covers/oatmeal-slub-cotton.png",
        fabricCloseUpUrl: "/images/fabrics/cotton-oatmeal.png",
        fitsInsertSkus: ["INS-18X18"],
        fitNote: 'Cut for a snug, structured 18" × 18" fit.',
      },
      {
        sku: "COV-OATMEAL-20",
        name: 'Oatmeal Slub Cotton — 20" Classic Square',
        sizeLabel: '20" × 20"',
        widthInches: 20,
        heightInches: 20,
        shape: "square",
        colorName: "Warm Oatmeal",
        colorHex: "#DDD3C2",
        material: "Organic Slub Cotton",
        priceCents: 4200,
        stockQuantity: 36,
        isActive: true,
        imageUrl: "/images/covers/oatmeal-slub-cotton.png",
        fabricCloseUpUrl: "/images/fabrics/cotton-oatmeal.png",
        fitsInsertSkus: ["INS-20X20"],
        fitNote: 'Cut for a lofty 20" × 20" feather-down fill.',
      },
    ],
  },
  {
    slug: "blush-clay-gauze",
    name: "Blush Clay Gauze Cover",
    subtitle: "Airy four-ply cotton gauze in sun-warmed clay",
    description:
      "Woven in soft double-layer cotton gauze with a naturally crinkled hand feel. Adds understated terracotta warmth without visual heaviness.",
    season: "spring",
    material: "Double-Weave Cotton Gauze",
    closureType: "Concealed Side Zipper",
    careInstructions:
      "Machine wash cold in mesh laundry bag. Tumble dry low; do not iron to preserve natural gauze texture.",
    roomImageUrl: "/images/covers/blush-clay-gauze.png",
    fabricImageUrl: "/images/fabrics/gauze-clay.png",
    isFeatured: false,
    variants: [
      {
        sku: "COV-BLUSH-1422",
        name: 'Blush Clay Gauze — 14" × 22" Lumbar',
        sizeLabel: '14" × 22" Lumbar',
        widthInches: 22,
        heightInches: 14,
        shape: "lumbar",
        colorName: "Soft Clay",
        colorHex: "#C98C78",
        material: "Double-Weave Cotton Gauze",
        priceCents: 4200,
        stockQuantity: 22,
        isActive: true,
        imageUrl: "/images/covers/blush-clay-gauze.png",
        fabricCloseUpUrl: "/images/fabrics/gauze-clay.png",
        fitsInsertSkus: ["INS-14X22"],
        fitNote: 'Tailored exclusively for our 14" × 22" Lumbar Support Insert.',
      },
      {
        sku: "COV-BLUSH-18",
        name: 'Blush Clay Gauze — 18" Square',
        sizeLabel: '18" × 18"',
        widthInches: 18,
        heightInches: 18,
        shape: "square",
        colorName: "Soft Clay",
        colorHex: "#C98C78",
        material: "Double-Weave Cotton Gauze",
        priceCents: 4000,
        stockQuantity: 16,
        isActive: true,
        imageUrl: "/images/covers/blush-clay-gauze.png",
        fabricCloseUpUrl: "/images/fabrics/gauze-clay.png",
        fitsInsertSkus: ["INS-18X18"],
        fitNote: 'Tailored for 18" × 18" square down-alternative inserts.',
      },
    ],
  },

  // ---- SUMMER ----
  {
    slug: "coastal-stripe-linen",
    name: "Coastal Stripe Linen Cover",
    subtitle: "Yarn-dyed chambray and ivory ticking stripe",
    description:
      "Woven from dyed-before-looming European flax yarns for crisp, fade-resistant stripes. Designed to anchor bright summer seating.",
    season: "summer",
    material: "Yarn-Dyed Linen",
    closureType: "Concealed YKK Brass Zipper",
    careInstructions:
      "Machine wash cold on gentle cycle. Line dry in shade to keep stripes crisp.",
    roomImageUrl: "/images/covers/coastal-stripe-linen.png",
    fabricImageUrl: "/images/fabrics/linen-chambray.png",
    isFeatured: true,
    variants: [
      {
        sku: "COV-COASTAL-1422",
        name: 'Coastal Stripe Linen — 14" × 22" Lumbar',
        sizeLabel: '14" × 22" Lumbar',
        widthInches: 22,
        heightInches: 14,
        shape: "lumbar",
        colorName: "Ivory & Chambray",
        colorHex: "#8FA3B3",
        material: "Yarn-Dyed Linen",
        priceCents: 4600,
        stockQuantity: 25,
        isActive: true,
        imageUrl: "/images/covers/coastal-stripe-linen.png",
        fabricCloseUpUrl: "/images/fabrics/linen-chambray.png",
        fitsInsertSkus: ["INS-14X22"],
        fitNote: 'Horizontal ticking stripe cut specifically for 14" × 22" Lumbar.',
      },
      {
        sku: "COV-COASTAL-20",
        name: 'Coastal Stripe Linen — 20" Classic Square',
        sizeLabel: '20" × 20"',
        widthInches: 20,
        heightInches: 20,
        shape: "square",
        colorName: "Ivory & Chambray",
        colorHex: "#8FA3B3",
        material: "Yarn-Dyed Linen",
        priceCents: 4800,
        stockQuantity: 19,
        isActive: true,
        imageUrl: "/images/covers/coastal-stripe-linen.png",
        fabricCloseUpUrl: "/images/fabrics/linen-chambray.png",
        fitsInsertSkus: ["INS-20X20"],
        fitNote: 'Tailored square cover for 20" × 20" Classic Square insert.',
      },
    ],
  },
  {
    slug: "sunbaked-terracotta-linen",
    name: "Sunbaked Terracotta Linen Cover",
    subtitle: "Heavyweight 290gsm Mediterranean flax",
    description:
      "Rich earth-pigmented heavyweight linen with substantial drape and tailored flange stitching. A warm focal point across sunlit sofas.",
    season: "summer",
    material: "Heavyweight Linen",
    closureType: "Concealed YKK Brass Zipper",
    careInstructions:
      "Machine wash cold separately on gentle cycle. Tumble dry low or line dry.",
    roomImageUrl: "/images/covers/sunbaked-terracotta-linen.png",
    fabricImageUrl: "/images/fabrics/linen-terracotta.png",
    isFeatured: true,
    variants: [
      {
        sku: "COV-TERRA-20",
        name: 'Sunbaked Terracotta Linen — 20" Classic Square',
        sizeLabel: '20" × 20"',
        widthInches: 20,
        heightInches: 20,
        shape: "square",
        colorName: "Sunbaked Terracotta",
        colorHex: "#B66345",
        material: "Heavyweight Linen",
        priceCents: 5200,
        stockQuantity: 28,
        isActive: true,
        imageUrl: "/images/covers/sunbaked-terracotta-linen.png",
        fabricCloseUpUrl: "/images/fabrics/linen-terracotta.png",
        fitsInsertSkus: ["INS-20X20"],
        fitNote: 'Precision tailored for our 20" × 20" Classic Square insert.',
      },
      {
        sku: "COV-TERRA-18-LTD",
        name: 'Sunbaked Terracotta — Limited 18"',
        sizeLabel: '18" × 18"',
        widthInches: 18,
        heightInches: 18,
        shape: "square",
        colorName: "Sunbaked Terracotta",
        colorHex: "#B66345",
        material: "Heavyweight Linen",
        priceCents: 4600,
        stockQuantity: 0,
        isActive: true,
        imageUrl: "/images/covers/sunbaked-terracotta-linen.png",
        fabricCloseUpUrl: "/images/fabrics/linen-terracotta.png",
        fitsInsertSkus: ["INS-18X18"],
        fitNote: 'Small-batch 18" × 18" edition — currently sold out until next dye lot.',
      },
    ],
  },
  {
    slug: "ivory-matelasse-weave",
    name: "Ivory Matelassé Weave Cover",
    subtitle: "Sculpted quilted-effect cotton jacquard",
    description:
      "Lofty matelassé weave crafted in Portugal for dimensional light-and-shadow texture that elevates bright, minimalist arrangements.",
    season: "summer",
    material: "Textured Cotton Matelassé",
    closureType: "Hidden Bottom Zipper",
    careInstructions:
      "Machine wash cold gentle cycle. Tumble dry low; do not bleach.",
    roomImageUrl: "/images/covers/ivory-matelasse-weave.png",
    fabricImageUrl: "/images/fabrics/matelasse-ivory.png",
    isFeatured: false,
    variants: [
      {
        sku: "COV-MATELASSE-18",
        name: 'Ivory Matelassé Weave — 18" Square',
        sizeLabel: '18" × 18"',
        widthInches: 18,
        heightInches: 18,
        shape: "square",
        colorName: "Warm Ivory",
        colorHex: "#F2ECE1",
        material: "Textured Cotton Matelassé",
        priceCents: 4400,
        stockQuantity: 21,
        isActive: true,
        imageUrl: "/images/covers/ivory-matelasse-weave.png",
        fabricCloseUpUrl: "/images/fabrics/matelasse-ivory.png",
        fitsInsertSkus: ["INS-18X18"],
        fitNote: 'Structured jacquard tailored for 18" × 18" inserts.',
      },
      {
        sku: "COV-MATELASSE-20",
        name: 'Ivory Matelassé Weave — 20" Classic Square',
        sizeLabel: '20" × 20"',
        widthInches: 20,
        heightInches: 20,
        shape: "square",
        colorName: "Warm Ivory",
        colorHex: "#F2ECE1",
        material: "Textured Cotton Matelassé",
        priceCents: 4800,
        stockQuantity: 26,
        isActive: true,
        imageUrl: "/images/covers/ivory-matelasse-weave.png",
        fabricCloseUpUrl: "/images/fabrics/matelasse-ivory.png",
        fitsInsertSkus: ["INS-20X20"],
        fitNote: 'Structured jacquard tailored for 20" × 20" inserts.',
      },
    ],
  },

  // ---- FALL ----
  {
    slug: "olive-herringbone-wool",
    name: "Olive Herringbone Wool Cover",
    subtitle: "Brushed merino-cotton twill in autumn olive",
    description:
      "Softly brushed herringbone wool blend that delivers heritage tailoring without itch. Engineered exclusively for our generous 20×20 feather-down insert.",
    season: "fall",
    material: "Brushed Wool Blend",
    closureType: "Concealed Antique Brass Zipper",
    careInstructions:
      "Dry clean recommended, or gentle cold hand wash with wool detergent and dry flat.",
    roomImageUrl: "/images/covers/olive-herringbone-wool.png",
    fabricImageUrl: "/images/fabrics/wool-olive.png",
    isFeatured: true,
    variants: [
      {
        sku: "COV-OLIVEWOOL-20",
        name: 'Olive Herringbone Wool — 20" Classic Square',
        sizeLabel: '20" × 20"',
        widthInches: 20,
        heightInches: 20,
        shape: "square",
        colorName: "Muted Olive",
        colorHex: "#5E674C",
        material: "Brushed Wool Blend",
        priceCents: 5800,
        stockQuantity: 18,
        isActive: true,
        imageUrl: "/images/covers/olive-herringbone-wool.png",
        fabricCloseUpUrl: "/images/fabrics/wool-olive.png",
        fitsInsertSkus: ["INS-20X20"],
        fitNote: 'Tailored exclusively for our 20" × 20" Classic Square insert.',
      },
    ],
  },
  {
    slug: "spiced-ochre-velvet",
    name: "Spiced Ochre Velvet Cover",
    subtitle: "Matte Italian cotton velvet with warm luster",
    description:
      "Short-pile matte cotton velvet dyed in golden ochre. Catches low autumn light softly while resisting crushing.",
    season: "fall",
    material: "Matte Cotton Velvet",
    closureType: "Hidden Seam Zipper",
    careInstructions:
      "Spot clean with damp cloth or dry clean. Steam lightly from reverse to refresh pile.",
    roomImageUrl: "/images/covers/spiced-ochre-velvet.png",
    fabricImageUrl: "/images/fabrics/velvet-ochre.png",
    isFeatured: true,
    variants: [
      {
        sku: "COV-OCHRE-18",
        name: 'Spiced Ochre Velvet — 18" Square',
        sizeLabel: '18" × 18"',
        widthInches: 18,
        heightInches: 18,
        shape: "square",
        colorName: "Spiced Ochre",
        colorHex: "#B8833E",
        material: "Matte Cotton Velvet",
        priceCents: 5000,
        stockQuantity: 15,
        isActive: true,
        imageUrl: "/images/covers/spiced-ochre-velvet.png",
        fabricCloseUpUrl: "/images/fabrics/velvet-ochre.png",
        fitsInsertSkus: ["INS-18X18"],
        fitNote: 'Tailored exclusively for our 18" × 18" Square insert.',
      },
    ],
  },
  {
    slug: "canyon-boucle-lumbar",
    name: "Canyon Bouclé Lumbar Cover",
    subtitle: "Looped rust-terracotta bouclé with organic cotton back",
    description:
      "Tactile, richly flecked bouclé face backed in breathable cotton twill for everyday durability. Designed as the signature autumn centerpiece lumbar.",
    season: "fall",
    material: "Looped Bouclé",
    closureType: "Concealed Bottom Zipper",
    careInstructions:
      "Spot clean or dry clean only to maintain sculpted bouclé loops.",
    roomImageUrl: "/images/covers/canyon-boucle-lumbar.png",
    fabricImageUrl: "/images/fabrics/boucle-rust.png",
    isFeatured: false,
    variants: [
      {
        sku: "COV-CANYON-1422",
        name: 'Canyon Bouclé — 14" × 22" Lumbar',
        sizeLabel: '14" × 22" Lumbar',
        widthInches: 22,
        heightInches: 14,
        shape: "lumbar",
        colorName: "Rust Terracotta",
        colorHex: "#9F5137",
        material: "Looped Bouclé",
        priceCents: 5400,
        stockQuantity: 14,
        isActive: true,
        imageUrl: "/images/covers/canyon-boucle-lumbar.png",
        fabricCloseUpUrl: "/images/fabrics/boucle-rust.png",
        fitsInsertSkus: ["INS-14X22"],
        fitNote: 'Tailored exclusively for our 14" × 22" Lumbar Support Insert.',
      },
    ],
  },

  // ---- WINTER ----
  {
    slug: "alpine-ivory-boucle",
    name: "Alpine Ivory Bouclé Cover",
    subtitle: "Plush heavyweight winter-white bouclé",
    description:
      "Dense, snow-soft bouclé yarn woven for winter sanctuary seating. Adds sculptural warmth without competing with holiday or evergreen accents.",
    season: "winter",
    material: "Heavyweight Bouclé",
    closureType: "Concealed YKK Brass Zipper",
    careInstructions:
      "Dry clean or cold hand wash gently. Lay flat to dry away from direct heat.",
    roomImageUrl: "/images/covers/alpine-ivory-boucle.png",
    fabricImageUrl: "/images/fabrics/boucle-ivory.png",
    isFeatured: true,
    variants: [
      {
        sku: "COV-ALPINE-18",
        name: 'Alpine Ivory Bouclé — 18" Square',
        sizeLabel: '18" × 18"',
        widthInches: 18,
        heightInches: 18,
        shape: "square",
        colorName: "Winter Ivory",
        colorHex: "#ECE6DA",
        material: "Heavyweight Bouclé",
        priceCents: 5200,
        stockQuantity: 20,
        isActive: true,
        imageUrl: "/images/covers/alpine-ivory-boucle.png",
        fabricCloseUpUrl: "/images/fabrics/boucle-ivory.png",
        fitsInsertSkus: ["INS-18X18"],
        fitNote: 'Sized for 18" × 18" Square insert with lofty corner tension.',
      },
      {
        sku: "COV-ALPINE-20",
        name: 'Alpine Ivory Bouclé — 20" Classic Square',
        sizeLabel: '20" × 20"',
        widthInches: 20,
        heightInches: 20,
        shape: "square",
        colorName: "Winter Ivory",
        colorHex: "#ECE6DA",
        material: "Heavyweight Bouclé",
        priceCents: 5600,
        stockQuantity: 24,
        isActive: true,
        imageUrl: "/images/covers/alpine-ivory-boucle.png",
        fabricCloseUpUrl: "/images/fabrics/boucle-ivory.png",
        fitsInsertSkus: ["INS-20X20"],
        fitNote: 'Sized for 20" × 20" Classic Square feather-down insert.',
      },
    ],
  },
  {
    slug: "forest-moss-velvet",
    name: "Forest Moss Velvet Cover",
    subtitle: "Deep evergreen plush cotton velvet",
    description:
      "Sumptuous deep-moss cotton velvet with subtle corded piping along every edge. Anchors winter rooms with quiet depth.",
    season: "winter",
    material: "Plush Cotton Velvet",
    closureType: "Hidden Seam Zipper",
    careInstructions:
      "Dry clean recommended. Refresh pile with gentle vertical steam.",
    roomImageUrl: "/images/covers/forest-moss-velvet.png",
    fabricImageUrl: "/images/fabrics/velvet-moss.png",
    isFeatured: true,
    variants: [
      {
        sku: "COV-MOSS-20",
        name: 'Forest Moss Velvet — 20" Classic Square',
        sizeLabel: '20" × 20"',
        widthInches: 20,
        heightInches: 20,
        shape: "square",
        colorName: "Deep Moss",
        colorHex: "#3E4D3B",
        material: "Plush Cotton Velvet",
        priceCents: 5800,
        stockQuantity: 22,
        isActive: true,
        imageUrl: "/images/covers/forest-moss-velvet.png",
        fabricCloseUpUrl: "/images/fabrics/velvet-moss.png",
        fitsInsertSkus: ["INS-20X20"],
        fitNote: 'Tailored exclusively for our 20" × 20" Classic Square insert.',
      },
    ],
  },
  {
    slug: "espresso-ribbed-corduroy",
    name: "Espresso Ribbed Corduroy Cover",
    subtitle: "8-wale brushed cotton corduroy in rich espresso",
    description:
      "Generously ribbed heritage corduroy that brings architectural lines and plush warmth to winter lounges.",
    season: "winter",
    material: "Wide-Wale Corduroy",
    closureType: "Concealed Antique Brass Zipper",
    careInstructions:
      "Machine wash cold inside out on gentle cycle. Tumble dry low.",
    roomImageUrl: "/images/covers/espresso-ribbed-corduroy.png",
    fabricImageUrl: "/images/fabrics/corduroy-espresso.png",
    isFeatured: false,
    variants: [
      {
        sku: "COV-ESPRESSO-1422",
        name: 'Espresso Ribbed Corduroy — 14" × 22" Lumbar',
        sizeLabel: '14" × 22" Lumbar',
        widthInches: 22,
        heightInches: 14,
        shape: "lumbar",
        colorName: "Warm Espresso",
        colorHex: "#4E3E35",
        material: "Wide-Wale Corduroy",
        priceCents: 4600,
        stockQuantity: 17,
        isActive: true,
        imageUrl: "/images/covers/espresso-ribbed-corduroy.png",
        fabricCloseUpUrl: "/images/fabrics/corduroy-espresso.png",
        fitsInsertSkus: ["INS-14X22"],
        fitNote: 'Tailored for 14" × 22" Lumbar Support Insert.',
      },
      {
        sku: "COV-ESPRESSO-18",
        name: 'Espresso Ribbed Corduroy — 18" Square',
        sizeLabel: '18" × 18"',
        widthInches: 18,
        heightInches: 18,
        shape: "square",
        colorName: "Warm Espresso",
        colorHex: "#4E3E35",
        material: "Wide-Wale Corduroy",
        priceCents: 4600,
        stockQuantity: 19,
        isActive: true,
        imageUrl: "/images/covers/espresso-ribbed-corduroy.png",
        fabricCloseUpUrl: "/images/fabrics/corduroy-espresso.png",
        fitsInsertSkus: ["INS-18X18"],
        fitNote: 'Tailored for 18" × 18" Square Down-Alternative Insert.',
      },
    ],
  },
];

// Quarterly subscription pricing per insert size × covers per shipment (1, 2, 4)
const SUBSCRIPTION_TIERS = [
  // 18" x 18"
  { insertSku: "INS-18X18", coversPerShipment: 1, priceCentsPerQuarter: 3900, savingsPercent: 12 },
  { insertSku: "INS-18X18", coversPerShipment: 2, priceCentsPerQuarter: 7400, savingsPercent: 16 },
  { insertSku: "INS-18X18", coversPerShipment: 4, priceCentsPerQuarter: 13800, savingsPercent: 22 },
  // 20" x 20"
  { insertSku: "INS-20X20", coversPerShipment: 1, priceCentsPerQuarter: 4400, savingsPercent: 12 },
  { insertSku: "INS-20X20", coversPerShipment: 2, priceCentsPerQuarter: 8400, savingsPercent: 16 },
  { insertSku: "INS-20X20", coversPerShipment: 4, priceCentsPerQuarter: 15600, savingsPercent: 22 },
  // 14" x 22" Lumbar
  { insertSku: "INS-14X22", coversPerShipment: 1, priceCentsPerQuarter: 4100, savingsPercent: 12 },
  { insertSku: "INS-14X22", coversPerShipment: 2, priceCentsPerQuarter: 7800, savingsPercent: 16 },
  { insertSku: "INS-14X22", coversPerShipment: 4, priceCentsPerQuarter: 14600, savingsPercent: 22 },
];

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

    // 2. Upsert Inserts (product + variant) and collect insertVariantId by SKU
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

    // 3. Upsert Covers (12 cover products, their variants, and explicit variant_fit_rules)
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

    // 4. Upsert Quarterly Subscription Plan ("Seasonal Cover Club") + Tiers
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
        'Receive freshly curated seasonal pillow covers every quarter tailored to the exact insert size you already own. Skip any season, pause, or cancel anytime with one click.',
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
      `[seed] complete: ${SEASONS.length} seasons, ${INSERTS.length} inserts, ${COVERS.length} cover products (${coverVariantCount} variants, ${fitRuleCount} explicit fit rules), 1 quarterly subscription plan (${SUBSCRIPTION_TIERS.length} tiers).`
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
