import type {
  CartLine,
  CartSummary,
  CartValidationIssue,
  CartValidationResponse,
  CheckoutRequest,
  CheckoutResponse,
  CompatibleInsertSummary,
  CoverFilterParams,
  CoverProduct,
  DemoOrder,
  DemoOrderItem,
  DemoSubscription,
  InsertVariant,
  SeasonalCollection,
  SeasonSlug,
  StylistAppliedFilters,
  StylistMatchReason,
  StylistSearchRequest,
  StylistSearchResponse,
  SubscriptionActionRequest,
  SubscriptionPlan,
  ValidatedCartLine,
} from "@/lib/contracts";
import { generateId } from "./format";

export const FIXTURE_INSERTS: InsertVariant[] = [
  {
    id: "ins-18-square",
    productId: "prod-insert-core",
    sku: "CP-INS-18SQ",
    name: '18" × 18" Classic Square Insert',
    slug: "18x18-classic-square-insert",
    sizeLabel: '18" × 18"',
    widthInches: 18,
    heightInches: 18,
    shape: "square",
    fillMaterial: "Hypoallergenic Down-Alternative Microfiber in 100% Organic Cotton Shell",
    priceCents: 3400,
    stockQuantity: 42,
    availability: "in_stock",
    isActive: true,
    description:
      "Tailored with double-stitched piping and resilient cloud-loft fill that holds its shape season after season. Ideal for accent chairs and compact sofas.",
    imageUrl: "/images/insert-square.png",
    careInstructions:
      "Machine wash cold on gentle cycle. Tumble dry low with wool dryer balls until thoroughly dry.",
  },
  {
    id: "ins-20-square",
    productId: "prod-insert-core",
    sku: "CP-INS-20SQ",
    name: '20" × 20" Generous Square Insert',
    slug: "20x20-generous-square-insert",
    sizeLabel: '20" × 20"',
    widthInches: 20,
    heightInches: 20,
    shape: "square",
    fillMaterial: "Responsibly Sourced 90/10 Feather-Down Blend in Downproof Organic Cotton",
    priceCents: 4400,
    stockQuantity: 36,
    availability: "in_stock",
    isActive: true,
    description:
      "Our signature designer-proportioned square insert with plush weight and effortless karate-chop drape for deep sofas and sectionals.",
    imageUrl: "/images/insert-square-20.png",
    careInstructions:
      "Fluff regularly and air outdoors seasonally. Professional dry clean recommended.",
  },
  {
    id: "ins-14x22-lumbar",
    productId: "prod-insert-core",
    sku: "CP-INS-1422LB",
    name: '14" × 22" Tailored Lumbar Insert',
    slug: "14x22-tailored-lumbar-insert",
    sizeLabel: '14" × 22" Lumbar',
    widthInches: 22,
    heightInches: 14,
    shape: "lumbar",
    fillMaterial: "Supportive Down-Alternative & Feather-Touch Blend in Organic Cotton Shell",
    priceCents: 3800,
    stockQuantity: 28,
    availability: "in_stock",
    isActive: true,
    description:
      "Engineered for lower-back support and visual layering in front of square pillows or solo across a linen bench or reading chair.",
    imageUrl: "/images/insert-lumbar.png",
    careInstructions:
      "Machine wash cold on gentle cycle. Tumble dry low with wool dryer balls.",
  },
];

function summarizeCompatibleInserts(
  insertIds: string[]
): CompatibleInsertSummary[] {
  return FIXTURE_INSERTS.filter((ins) => insertIds.includes(ins.id)).map(
    ({ id, sku, name, sizeLabel, widthInches, heightInches, shape }) => ({
      id,
      sku,
      name,
      sizeLabel,
      widthInches,
      heightInches,
      shape,
    })
  );
}

export const FIXTURE_COVERS: CoverProduct[] = [
  // SPRING (3 covers)
  {
    id: "cov-meadow-washed-linen",
    slug: "meadow-washed-linen",
    name: "Meadow Washed Linen Cover",
    subtitle: "Garment-washed Belgian flax with relaxed matte drape",
    description:
      "Woven from long-staple Belgian flax and stonewashed for an invitingly soft hand from day one. Designed to layer effortlessly with warm ivory and natural oak interiors.",
    season: "spring",
    material: "Belgian Washed Linen",
    closureType: "Concealed antique brass YKK zipper along bottom seam",
    careInstructions:
      "Machine wash cold with mild detergent. Line dry or tumble dry low; warm iron if crisp finish is desired.",
    roomImageUrl: "/images/covers/meadow-washed-linen.png",
    fabricImageUrl: "/images/fabrics/linen-sage.png",
    isActive: true,
    isFeatured: true,
    variants: [
      {
        id: "var-meadow-sage",
        productId: "cov-meadow-washed-linen",
        sku: "CP-COV-MWL-SAG",
        name: "Meadow Washed Linen — Sage Olive",
        colorName: "Sage Olive",
        colorHex: "#7D8A6B",
        material: "Belgian Washed Linen",
        priceCents: 5200,
        stockQuantity: 18,
        availability: "in_stock",
        isActive: true,
        imageUrl: "/images/covers/meadow-washed-linen.png",
        fabricCloseUpUrl: "/images/fabrics/linen-sage.png",
        compatibleInsertVariantIds: ["ins-18-square", "ins-20-square"],
      },
      {
        id: "var-meadow-oat",
        productId: "cov-meadow-washed-linen",
        sku: "CP-COV-MWL-FLX",
        name: "Meadow Washed Linen — Unbleached Flax",
        colorName: "Unbleached Flax",
        colorHex: "#D8CEBC",
        material: "Belgian Washed Linen",
        priceCents: 5200,
        stockQuantity: 0,
        availability: "out_of_stock",
        isActive: true,
        imageUrl: "/images/covers/oatmeal-slub-cotton.png",
        fabricCloseUpUrl: "/images/fabrics/cotton-oatmeal.png",
        compatibleInsertVariantIds: ["ins-18-square", "ins-20-square"],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts([
      "ins-18-square",
      "ins-20-square",
    ]),
    minPriceCents: 5200,
    maxPriceCents: 5200,
    availability: "in_stock",
  },
  {
    id: "cov-oatmeal-slub-cotton",
    slug: "oatmeal-slub-cotton",
    name: "Oatmeal Slub Cotton Cover",
    subtitle: "Organic spun cotton with subtle artisanal weave",
    description:
      "Heavyweight organic slub cotton woven with irregular yarns that catch afternoon sunlight. Our most versatile neutral foundation across every square and lumbar insert size.",
    season: "spring",
    material: "Organic Slub Cotton",
    closureType: "Hidden tonal zipper with inner French seams",
    careInstructions:
      "Machine wash cold on gentle cycle. Lay flat or tumble dry low.",
    roomImageUrl: "/images/covers/oatmeal-slub-cotton.png",
    fabricImageUrl: "/images/fabrics/cotton-oatmeal.png",
    isActive: true,
    isFeatured: true,
    variants: [
      {
        id: "var-oatmeal-warm",
        productId: "cov-oatmeal-slub-cotton",
        sku: "CP-COV-OSC-OAT",
        name: "Oatmeal Slub Cotton — Warm Oatmeal",
        colorName: "Warm Oatmeal",
        colorHex: "#DDD3C2",
        material: "Organic Slub Cotton",
        priceCents: 4600,
        stockQuantity: 24,
        availability: "in_stock",
        isActive: true,
        imageUrl: "/images/covers/oatmeal-slub-cotton.png",
        fabricCloseUpUrl: "/images/fabrics/cotton-oatmeal.png",
        compatibleInsertVariantIds: [
          "ins-18-square",
          "ins-20-square",
          "ins-14x22-lumbar",
        ],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts([
      "ins-18-square",
      "ins-20-square",
      "ins-14x22-lumbar",
    ]),
    minPriceCents: 4600,
    maxPriceCents: 4600,
    availability: "in_stock",
  },
  {
    id: "cov-blush-clay-gauze",
    slug: "blush-clay-gauze",
    name: "Blush Clay Gauze Cover",
    subtitle: "Airy four-ply double-weave cotton gauze with flange edge",
    description:
      "Tailored specifically for our 18\" × 18\" Classic Square insert, this cloud-soft double-weave gauze brings gentle terracotta-rose warmth and a relaxed half-inch stitched flange.",
    season: "spring",
    material: "Double-Weave Cotton Gauze",
    closureType: "Overlapping back envelope closure with concealed corozo buttons",
    careInstructions:
      "Machine wash cold in mesh bag. Tumble dry low; do not iron to preserve natural gauze crinkle.",
    roomImageUrl: "/images/covers/blush-clay-gauze.png",
    fabricImageUrl: "/images/fabrics/gauze-clay.png",
    isActive: true,
    isFeatured: false,
    variants: [
      {
        id: "var-blush-clay",
        productId: "cov-blush-clay-gauze",
        sku: "CP-COV-BCG-CLY",
        name: "Blush Clay Gauze — Soft Clay",
        colorName: "Soft Clay",
        colorHex: "#C98C78",
        material: "Double-Weave Cotton Gauze",
        priceCents: 4800,
        stockQuantity: 14,
        availability: "in_stock",
        isActive: true,
        imageUrl: "/images/covers/blush-clay-gauze.png",
        fabricCloseUpUrl: "/images/fabrics/gauze-clay.png",
        compatibleInsertVariantIds: ["ins-18-square"],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts(["ins-18-square"]),
    minPriceCents: 4800,
    maxPriceCents: 4800,
    availability: "in_stock",
  },

  // SUMMER (3 covers)
  {
    id: "cov-coastal-stripe-linen",
    slug: "coastal-stripe-linen",
    name: "Coastal Stripe Linen Cover",
    subtitle: "Yarn-dyed chambray and warm ivory ticking stripe",
    description:
      "Crisp yarn-dyed linen woven rather than printed so the chambray stripes retain their depth wash after wash. Tailored for both 18\" × 18\" square and 14\" × 22\" lumbar inserts.",
    season: "summer",
    material: "Yarn-Dyed Linen",
    closureType: "Concealed ivory invisible zipper",
    careInstructions: "Machine wash cold gentle. Line dry in shade; steam lightly.",
    roomImageUrl: "/images/covers/coastal-stripe-linen.png",
    fabricImageUrl: "/images/fabrics/linen-chambray.png",
    isActive: true,
    isFeatured: true,
    variants: [
      {
        id: "var-coastal-chambray",
        productId: "cov-coastal-stripe-linen",
        sku: "CP-COV-CSL-CHM",
        name: "Coastal Stripe Linen — Ivory & Chambray",
        colorName: "Ivory & Chambray",
        colorHex: "#8FA3B3",
        material: "Yarn-Dyed Linen",
        priceCents: 5400,
        stockQuantity: 16,
        availability: "in_stock",
        isActive: true,
        imageUrl: "/images/covers/coastal-stripe-linen.png",
        fabricCloseUpUrl: "/images/fabrics/linen-chambray.png",
        compatibleInsertVariantIds: ["ins-18-square", "ins-14x22-lumbar"],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts([
      "ins-18-square",
      "ins-14x22-lumbar",
    ]),
    minPriceCents: 5400,
    maxPriceCents: 5400,
    availability: "in_stock",
  },
  {
    id: "cov-sunbaked-terracotta-linen",
    slug: "sunbaked-terracotta-linen",
    name: "Sunbaked Terracotta Linen Cover",
    subtitle: "Heavyweight 280gsm flax in sunlit earth pigment",
    description:
      "Loomed at a substantial upholstery weight and garment-dyed in sun-warmed terracotta. Anchors ivory sofas with effortless Mediterranean warmth.",
    season: "summer",
    material: "Heavyweight Linen",
    closureType: "Concealed antique brass zipper with reinforced corner seams",
    careInstructions:
      "Machine wash cold separately on gentle cycle. Line dry.",
    roomImageUrl: "/images/covers/sunbaked-terracotta-linen.png",
    fabricImageUrl: "/images/fabrics/linen-terracotta.png",
    isActive: true,
    isFeatured: true,
    variants: [
      {
        id: "var-sunbaked-terra",
        productId: "cov-sunbaked-terracotta-linen",
        sku: "CP-COV-STL-TER",
        name: "Sunbaked Terracotta Linen — Sunbaked Terracotta",
        colorName: "Sunbaked Terracotta",
        colorHex: "#B66345",
        material: "Heavyweight Linen",
        priceCents: 5800,
        stockQuantity: 19,
        availability: "in_stock",
        isActive: true,
        imageUrl: "/images/covers/sunbaked-terracotta-linen.png",
        fabricCloseUpUrl: "/images/fabrics/linen-terracotta.png",
        compatibleInsertVariantIds: ["ins-18-square", "ins-20-square"],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts([
      "ins-18-square",
      "ins-20-square",
    ]),
    minPriceCents: 5800,
    maxPriceCents: 5800,
    availability: "in_stock",
  },
  {
    id: "cov-ivory-matelasse-weave",
    slug: "ivory-matelasse-weave",
    name: "Ivory Matelassé Weave Cover",
    subtitle: "Architectural Portuguese cotton matelassé for 20\" × 20\"",
    description:
      "Woven on Jacquard looms in northern Portugal for a dimensional diamond-and-bar motif without synthetic batting. Cut generously for our 20\" × 20\" square insert.",
    season: "summer",
    material: "Textured Cotton Matelassé",
    closureType: "Concealed tonal bottom zipper",
    careInstructions: "Machine wash cold gentle. Lay flat to dry.",
    roomImageUrl: "/images/covers/ivory-matelasse-weave.png",
    fabricImageUrl: "/images/fabrics/matelasse-ivory.png",
    isActive: true,
    isFeatured: false,
    variants: [
      {
        id: "var-ivory-matelasse",
        productId: "cov-ivory-matelasse-weave",
        sku: "CP-COV-IMW-IVR",
        name: "Ivory Matelassé Weave — Warm Ivory",
        colorName: "Warm Ivory",
        colorHex: "#F2ECE1",
        material: "Textured Cotton Matelassé",
        priceCents: 5600,
        stockQuantity: 11,
        availability: "in_stock",
        isActive: true,
        imageUrl: "/images/covers/ivory-matelasse-weave.png",
        fabricCloseUpUrl: "/images/fabrics/matelasse-ivory.png",
        compatibleInsertVariantIds: ["ins-20-square"],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts(["ins-20-square"]),
    minPriceCents: 5600,
    maxPriceCents: 5600,
    availability: "in_stock",
  },

  // FALL (3 covers)
  {
    id: "cov-olive-herringbone-wool",
    slug: "olive-herringbone-wool",
    name: "Olive Herringbone Wool Cover",
    subtitle: "Brushed merino-blend chevron weave for 20\" × 20\"",
    description:
      "Tailored from a softly brushed wool-cotton herringbone in muted olive. Exclusively proportioned for 20\" × 20\" inserts to showcase the generous architectural chevron scale.",
    season: "fall",
    material: "Brushed Wool Blend",
    closureType: "Concealed dark bronze zipper with cotton twill backing",
    careInstructions: "Spot clean or dry clean only.",
    roomImageUrl: "/images/covers/olive-herringbone-wool.png",
    fabricImageUrl: "/images/fabrics/wool-olive.png",
    isActive: true,
    isFeatured: true,
    variants: [
      {
        id: "var-olive-herringbone",
        productId: "cov-olive-herringbone-wool",
        sku: "CP-COV-OHW-OLV",
        name: "Olive Herringbone Wool — Muted Olive",
        colorName: "Muted Olive",
        colorHex: "#5E674C",
        material: "Brushed Wool Blend",
        priceCents: 6800,
        stockQuantity: 9,
        availability: "in_stock",
        isActive: true,
        imageUrl: "/images/covers/olive-herringbone-wool.png",
        fabricCloseUpUrl: "/images/fabrics/wool-olive.png",
        compatibleInsertVariantIds: ["ins-20-square"],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts(["ins-20-square"]),
    minPriceCents: 6800,
    maxPriceCents: 6800,
    availability: "in_stock",
  },
  {
    id: "cov-spiced-ochre-velvet",
    slug: "spiced-ochre-velvet",
    name: "Spiced Ochre Velvet Cover",
    subtitle: "Matte-luster Italian cotton velvet with corded piping",
    description:
      "Richly dyed matte cotton velvet that drinks in late-afternoon light without glare. Finished with self-fabric corded piping for structured corners.",
    season: "fall",
    material: "Matte Cotton Velvet",
    closureType: "Concealed tonal YKK zipper along lower seam",
    careInstructions: "Dry clean only; brush gently with a soft garment brush.",
    roomImageUrl: "/images/covers/spiced-ochre-velvet.png",
    fabricImageUrl: "/images/fabrics/velvet-ochre.png",
    isActive: true,
    isFeatured: false,
    variants: [
      {
        id: "var-spiced-ochre",
        productId: "cov-spiced-ochre-velvet",
        sku: "CP-COV-SOV-OCH",
        name: "Spiced Ochre Velvet — Spiced Ochre",
        colorName: "Spiced Ochre",
        colorHex: "#B8833E",
        material: "Matte Cotton Velvet",
        priceCents: 6400,
        stockQuantity: 4,
        availability: "low_stock",
        isActive: true,
        imageUrl: "/images/covers/spiced-ochre-velvet.png",
        fabricCloseUpUrl: "/images/fabrics/velvet-ochre.png",
        compatibleInsertVariantIds: ["ins-18-square", "ins-20-square"],
      },
      {
        id: "var-spiced-amber",
        productId: "cov-spiced-ochre-velvet",
        sku: "CP-COV-SOV-AMB",
        name: "Spiced Ochre Velvet — Burnished Amber",
        colorName: "Burnished Amber",
        colorHex: "#8F5A2B",
        material: "Matte Cotton Velvet",
        priceCents: 6400,
        stockQuantity: 0,
        availability: "out_of_stock",
        isActive: true,
        imageUrl: "/images/covers/spiced-ochre-velvet.png",
        fabricCloseUpUrl: "/images/fabrics/velvet-ochre.png",
        compatibleInsertVariantIds: ["ins-18-square", "ins-20-square"],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts([
      "ins-18-square",
      "ins-20-square",
    ]),
    minPriceCents: 6400,
    maxPriceCents: 6400,
    availability: "low_stock",
  },
  {
    id: "cov-canyon-boucle-lumbar",
    slug: "canyon-boucle-lumbar",
    name: "Canyon Bouclé Lumbar Cover",
    subtitle: "Dimensional rust-terracotta looped bouclé for 14\" × 22\"",
    description:
      "Tactile, richly looped upholstery bouclé tailored exclusively for our 14\" × 22\" lumbar insert. Brings sculptural depth to the center of any sofa arrangement.",
    season: "fall",
    material: "Looped Bouclé",
    closureType: "Concealed bronze zipper with linen-blend reverse",
    careInstructions: "Spot clean with cold water or dry clean.",
    roomImageUrl: "/images/covers/canyon-boucle-lumbar.png",
    fabricImageUrl: "/images/fabrics/boucle-rust.png",
    isActive: true,
    isFeatured: true,
    variants: [
      {
        id: "var-canyon-rust",
        productId: "cov-canyon-boucle-lumbar",
        sku: "CP-COV-CBL-RST",
        name: "Canyon Bouclé Lumbar — Rust Terracotta",
        colorName: "Rust Terracotta",
        colorHex: "#9F5137",
        material: "Looped Bouclé",
        priceCents: 6200,
        stockQuantity: 15,
        availability: "in_stock",
        isActive: true,
        imageUrl: "/images/covers/canyon-boucle-lumbar.png",
        fabricCloseUpUrl: "/images/fabrics/boucle-rust.png",
        compatibleInsertVariantIds: ["ins-14x22-lumbar"],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts(["ins-14x22-lumbar"]),
    minPriceCents: 6200,
    maxPriceCents: 6200,
    availability: "in_stock",
  },

  // WINTER (3 covers)
  {
    id: "cov-alpine-ivory-boucle",
    slug: "alpine-ivory-boucle",
    name: "Alpine Ivory Bouclé Cover",
    subtitle: "Heavyweight winter-white wool-cotton bouclé",
    description:
      "Plush, snow-soft bouclé woven with chunky nubby loops for instant cold-weather tactility. Pairs effortlessly with velvet, corduroy, and pale travertine.",
    season: "winter",
    material: "Heavyweight Bouclé",
    closureType: "Concealed invisible zipper along bottom seam",
    careInstructions: "Dry clean recommended; spot clean gently with mild soap.",
    roomImageUrl: "/images/covers/alpine-ivory-boucle.png",
    fabricImageUrl: "/images/fabrics/boucle-ivory.png",
    isActive: true,
    isFeatured: true,
    variants: [
      {
        id: "var-alpine-ivory",
        productId: "cov-alpine-ivory-boucle",
        sku: "CP-COV-AIB-IVR",
        name: "Alpine Ivory Bouclé — Winter Ivory",
        colorName: "Winter Ivory",
        colorHex: "#ECE6DA",
        material: "Heavyweight Bouclé",
        priceCents: 6600,
        stockQuantity: 21,
        availability: "in_stock",
        isActive: true,
        imageUrl: "/images/covers/alpine-ivory-boucle.png",
        fabricCloseUpUrl: "/images/fabrics/boucle-ivory.png",
        compatibleInsertVariantIds: ["ins-18-square", "ins-20-square"],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts([
      "ins-18-square",
      "ins-20-square",
    ]),
    minPriceCents: 6600,
    maxPriceCents: 6600,
    availability: "in_stock",
  },
  {
    id: "cov-forest-moss-velvet",
    slug: "forest-moss-velvet",
    name: "Forest Moss Velvet Cover",
    subtitle: "Plush deep-pile cotton velvet in woodland green",
    description:
      "Dense 420gsm cotton velvet tailored with clean knife-edge piping. Deep moss undertones ground light upholstery through the winter months.",
    season: "winter",
    material: "Plush Cotton Velvet",
    closureType: "Concealed matte-black zipper along lower edge",
    careInstructions: "Dry clean only; steam from reverse side to refresh pile.",
    roomImageUrl: "/images/covers/forest-moss-velvet.png",
    fabricImageUrl: "/images/fabrics/velvet-moss.png",
    isActive: true,
    isFeatured: false,
    variants: [
      {
        id: "var-forest-moss",
        productId: "cov-forest-moss-velvet",
        sku: "CP-COV-FMV-MOS",
        name: "Forest Moss Velvet — Deep Moss",
        colorName: "Deep Moss",
        colorHex: "#3E4D3B",
        material: "Plush Cotton Velvet",
        priceCents: 6400,
        stockQuantity: 12,
        availability: "in_stock",
        isActive: true,
        imageUrl: "/images/covers/forest-moss-velvet.png",
        fabricCloseUpUrl: "/images/fabrics/velvet-moss.png",
        compatibleInsertVariantIds: ["ins-20-square", "ins-14x22-lumbar"],
      },
      {
        id: "var-forest-pine",
        productId: "cov-forest-moss-velvet",
        sku: "CP-COV-FMV-PIN",
        name: "Forest Moss Velvet — Pine Shadow",
        colorName: "Pine Shadow",
        colorHex: "#2C382B",
        material: "Plush Cotton Velvet",
        priceCents: 6400,
        stockQuantity: 0,
        availability: "out_of_stock",
        isActive: true,
        imageUrl: "/images/covers/forest-moss-velvet.png",
        fabricCloseUpUrl: "/images/fabrics/velvet-moss.png",
        compatibleInsertVariantIds: ["ins-20-square", "ins-14x22-lumbar"],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts([
      "ins-20-square",
      "ins-14x22-lumbar",
    ]),
    minPriceCents: 6400,
    maxPriceCents: 6400,
    availability: "in_stock",
  },
  {
    id: "cov-espresso-ribbed-corduroy",
    slug: "espresso-ribbed-corduroy",
    name: "Espresso Ribbed Corduroy Cover",
    subtitle: "Wide-wale brushed cotton corduroy in warm dark roast",
    description:
      "Architectural 6-wale cotton corduroy with velvety vertical ribs that add tailored rhythm to winter sofa layering. Fits 18\" × 18\" square and 14\" × 22\" lumbar inserts.",
    season: "winter",
    material: "Wide-Wale Corduroy",
    closureType: "Concealed espresso zipper along bottom seam",
    careInstructions: "Machine wash cold inside out on gentle cycle. Line dry.",
    roomImageUrl: "/images/covers/espresso-ribbed-corduroy.png",
    fabricImageUrl: "/images/fabrics/corduroy-espresso.png",
    isActive: true,
    isFeatured: false,
    variants: [
      {
        id: "var-espresso-corduroy",
        productId: "cov-espresso-ribbed-corduroy",
        sku: "CP-COV-ERC-ESP",
        name: "Espresso Ribbed Corduroy — Warm Espresso",
        colorName: "Warm Espresso",
        colorHex: "#4E3E35",
        material: "Wide-Wale Corduroy",
        priceCents: 5800,
        stockQuantity: 17,
        availability: "in_stock",
        isActive: true,
        imageUrl: "/images/covers/espresso-ribbed-corduroy.png",
        fabricCloseUpUrl: "/images/fabrics/corduroy-espresso.png",
        compatibleInsertVariantIds: ["ins-18-square", "ins-14x22-lumbar"],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts([
      "ins-18-square",
      "ins-14x22-lumbar",
    ]),
    minPriceCents: 5800,
    maxPriceCents: 5800,
    availability: "in_stock",
  },
];

export const FIXTURE_SEASONS: SeasonalCollection[] = [
  {
    id: "season-spring",
    slug: "spring",
    name: "Spring Atelier",
    headline: "Airy flax, spun oatmeal, and sun-washed clay",
    description:
      "Lighten the room after winter with breathable Belgian linen, open-weave cotton gauze, and botanical sage tones.",
    shipmentWindowLabel: "Ships March 10 – 18",
    heroImageUrl: "/images/season-spring.png",
    paletteHexes: ["#7D8A6B", "#DDD3C2", "#C98C78", "#F7F4EE"],
    featuredCovers: FIXTURE_COVERS.filter((c) => c.season === "spring"),
  },
  {
    id: "season-summer",
    slug: "summer",
    name: "Summer Sunlit",
    headline: "Coastal chambray, terracotta earth, and crisp matelassé",
    description:
      "Breezy yarn-dyed stripes and heavyweight linen woven to stay cool and sculptural through bright summer afternoons.",
    shipmentWindowLabel: "Ships June 8 – 16",
    heroImageUrl: "/images/season-summer.png",
    paletteHexes: ["#8FA3B3", "#B66345", "#F2ECE1", "#E3DACB"],
    featuredCovers: FIXTURE_COVERS.filter((c) => c.season === "summer"),
  },
  {
    id: "season-fall",
    slug: "fall",
    name: "Fall Hearth",
    headline: "Herringbone wool, spiced ochre velvet, and rust bouclé",
    description:
      "Transition into crisp evenings with richly brushed wools, warm amber velvet pile, and dimensional terracotta loops.",
    shipmentWindowLabel: "Ships September 9 – 17",
    heroImageUrl: "/images/season-fall.png",
    paletteHexes: ["#5E674C", "#B8833E", "#9F5137", "#EFEAE0"],
    featuredCovers: FIXTURE_COVERS.filter((c) => c.season === "fall"),
  },
  {
    id: "season-winter",
    slug: "winter",
    name: "Winter Sanctuary",
    headline: "Chunky ivory bouclé, deep moss velvet, and espresso corduroy",
    description:
      "Wrap the living room in tactile warmth with plush velvet, wide-wale ribs, and heavyweight snow-ivory bouclé.",
    shipmentWindowLabel: "Ships December 6 – 14",
    heroImageUrl: "/images/season-winter.png",
    paletteHexes: ["#ECE6DA", "#3E4D3B", "#4E3E35", "#25221E"],
    featuredCovers: FIXTURE_COVERS.filter((c) => c.season === "winter"),
  },
];

export const FIXTURE_SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: "plan-quarterly-cover-club",
    slug: "quarterly-cover-club",
    name: "Quarterly Cover Club",
    description:
      "Four curated seasonal cover drops per year tailored to your exact insert size. Keep your heirloom inserts; swap covers in two minutes as the light changes.",
    billingIntervalMonths: 3,
    isActive: true,
    firstShipmentWindow: "March 10 – 18 (Spring Atelier Drop)",
    nextBillingDateIso: "2027-03-01T00:00:00.000Z",
    allowedCoversPerShipment: [1, 2, 4],
    tiers: [
      // 18x18
      {
        insertVariantId: "ins-18-square",
        insertSizeLabel: '18" × 18"',
        coversPerShipment: 1,
        priceCentsPerQuarter: 4600,
        savingsPercent: 12,
      },
      {
        insertVariantId: "ins-18-square",
        insertSizeLabel: '18" × 18"',
        coversPerShipment: 2,
        priceCentsPerQuarter: 8600,
        savingsPercent: 17,
      },
      {
        insertVariantId: "ins-18-square",
        insertSizeLabel: '18" × 18"',
        coversPerShipment: 4,
        priceCentsPerQuarter: 16200,
        savingsPercent: 22,
      },
      // 20x20
      {
        insertVariantId: "ins-20-square",
        insertSizeLabel: '20" × 20"',
        coversPerShipment: 1,
        priceCentsPerQuarter: 5200,
        savingsPercent: 12,
      },
      {
        insertVariantId: "ins-20-square",
        insertSizeLabel: '20" × 20"',
        coversPerShipment: 2,
        priceCentsPerQuarter: 9800,
        savingsPercent: 17,
      },
      {
        insertVariantId: "ins-20-square",
        insertSizeLabel: '20" × 20"',
        coversPerShipment: 4,
        priceCentsPerQuarter: 18400,
        savingsPercent: 22,
      },
      // 14x22 Lumbar
      {
        insertVariantId: "ins-14x22-lumbar",
        insertSizeLabel: '14" × 22" Lumbar',
        coversPerShipment: 1,
        priceCentsPerQuarter: 4900,
        savingsPercent: 12,
      },
      {
        insertVariantId: "ins-14x22-lumbar",
        insertSizeLabel: '14" × 22" Lumbar',
        coversPerShipment: 2,
        priceCentsPerQuarter: 9200,
        savingsPercent: 17,
      },
      {
        insertVariantId: "ins-14x22-lumbar",
        insertSizeLabel: '14" × 22" Lumbar',
        coversPerShipment: 4,
        priceCentsPerQuarter: 17400,
        savingsPercent: 22,
      },
    ],
    seasonalPreviews: FIXTURE_SEASONS,
  },
];

// Local demo state storage keys for fixture mode
const FIXTURE_ORDERS_KEY = "caseandpillow_fixture_orders_v1";
const FIXTURE_SUBS_KEY = "caseandpillow_fixture_subs_v1";

const DEFAULT_FIXTURE_SUBSCRIPTIONS: DemoSubscription[] = [
  {
    id: "sub-demo-001",
    subscriptionNumber: "CP-SUB-2026-0104",
    planId: "plan-quarterly-cover-club",
    planName: "Quarterly Cover Club",
    customerEmail: "claire.atelier@example.com",
    customerName: "Claire Mercer",
    insertVariantId: "ins-20-square",
    insertSizeLabel: '20" × 20"',
    coversPerShipment: 2,
    priceCentsPerQuarter: 9800,
    status: "active",
    nextShipmentWindow: "March 10 – 18 (Spring Atelier Drop)",
    nextBillingDate: "2027-03-01T00:00:00.000Z",
    skippedShipmentCount: 0,
    lastActionNote: null,
    createdAt: "2026-11-18T14:30:00.000Z",
    updatedAt: "2026-11-18T14:30:00.000Z",
  },
];

const SHIPMENT_WINDOWS_CYCLE = [
  "March 10 – 18 (Spring Atelier Drop)",
  "June 8 – 16 (Summer Sunlit Drop)",
  "September 9 – 17 (Fall Hearth Drop)",
  "December 6 – 14 (Winter Sanctuary Drop)",
];

function readFixtureOrders(): DemoOrder[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(FIXTURE_ORDERS_KEY);
    return raw ? (JSON.parse(raw) as DemoOrder[]) : [];
  } catch {
    return [];
  }
}

function writeFixtureOrders(orders: DemoOrder[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FIXTURE_ORDERS_KEY, JSON.stringify(orders));
  } catch {
    // ignore
  }
}

function readFixtureSubscriptions(): DemoSubscription[] {
  if (typeof window === "undefined") return [...DEFAULT_FIXTURE_SUBSCRIPTIONS];
  try {
    const raw = window.localStorage.getItem(FIXTURE_SUBS_KEY);
    if (!raw) {
      window.localStorage.setItem(
        FIXTURE_SUBS_KEY,
        JSON.stringify(DEFAULT_FIXTURE_SUBSCRIPTIONS)
      );
      return [...DEFAULT_FIXTURE_SUBSCRIPTIONS];
    }
    return JSON.parse(raw) as DemoSubscription[];
  } catch {
    return [...DEFAULT_FIXTURE_SUBSCRIPTIONS];
  }
}

function writeFixtureSubscriptions(subs: DemoSubscription[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FIXTURE_SUBS_KEY, JSON.stringify(subs));
  } catch {
    // ignore
  }
}

export function fixtureFilterCovers(filters: CoverFilterParams): CoverProduct[] {
  return FIXTURE_COVERS.filter((cover) => {
    if (!cover.isActive) return false;
    if (filters.season && cover.season !== filters.season) return false;
    if (
      filters.material &&
      cover.material.toLowerCase() !== filters.material.toLowerCase()
    ) {
      return false;
    }
    if (filters.insertVariantId) {
      const fits = cover.variants.some((v) =>
        v.compatibleInsertVariantIds.includes(filters.insertVariantId!)
      );
      if (!fits) return false;
    }
    if (filters.color) {
      const colorLower = filters.color.toLowerCase();
      const matchesColor = cover.variants.some((v) =>
        v.colorName.toLowerCase().includes(colorLower)
      );
      if (!matchesColor) return false;
    }
    if (filters.includeOutOfStock === false) {
      const hasStock = cover.variants.some(
        (v) => v.isActive && v.stockQuantity > 0
      );
      if (!hasStock) return false;
    }
    return true;
  });
}

export function fixtureValidateCart(lines: CartLine[]): CartValidationResponse {
  const validatedLines: ValidatedCartLine[] = [];
  const issues: CartValidationIssue[] = [];

  let oneTimeSubtotalCents = 0;
  let subscriptionDueTodayCents = 0;
  let recurringQuarterlyCents = 0;
  let itemCount = 0;

  for (const line of lines) {
    if (line.quantity < 1 || !Number.isInteger(line.quantity)) {
      issues.push({
        lineId: line.id,
        code: "INVALID_QUANTITY",
        message: "Quantity must be at least 1.",
      });
    }

    if (line.type === "insert") {
      const insert = FIXTURE_INSERTS.find((i) => i.id === line.variantId);
      if (!insert || !insert.isActive) {
        issues.push({
          lineId: line.id,
          code: "UNAVAILABLE_VARIANT",
          message: "This insert is no longer available.",
        });
        validatedLines.push({
          ...line,
          title: "Unavailable Insert",
          subtitle: "One-time purchase",
          imageUrl: "/images/insert-square.png",
          unitPriceCents: 0,
          lineTotalCents: 0,
          isRecurring: false,
          availability: "out_of_stock",
          availableStock: 0,
        });
        continue;
      }

      if (insert.stockQuantity <= 0 || insert.availability === "out_of_stock") {
        issues.push({
          lineId: line.id,
          code: "OUT_OF_STOCK",
          message: `${insert.name} is currently sold out.`,
        });
      } else if (line.quantity > insert.stockQuantity) {
        issues.push({
          lineId: line.id,
          code: "INSUFFICIENT_STOCK",
          message: `Only ${insert.stockQuantity} left in stock for ${insert.name}.`,
        });
      }

      const lineTotalCents = insert.priceCents * Math.max(0, line.quantity);
      oneTimeSubtotalCents += lineTotalCents;
      itemCount += Math.max(0, line.quantity);

      validatedLines.push({
        ...line,
        title: insert.name,
        subtitle: `One-time insert • ${insert.sizeLabel}`,
        imageUrl: insert.imageUrl,
        unitPriceCents: insert.priceCents,
        lineTotalCents,
        isRecurring: false,
        availability: insert.availability,
        availableStock: insert.stockQuantity,
        sizeLabel: insert.sizeLabel,
      });
    } else if (line.type === "cover") {
      let matchedProduct: CoverProduct | undefined;
      let matchedVariant: CoverProduct["variants"][number] | undefined;

      for (const product of FIXTURE_COVERS) {
        const found = product.variants.find((v) => v.id === line.variantId);
        if (found) {
          matchedProduct = product;
          matchedVariant = found;
          break;
        }
      }

      if (!matchedProduct || !matchedVariant || !matchedVariant.isActive) {
        issues.push({
          lineId: line.id,
          code: "UNAVAILABLE_VARIANT",
          message: "This cover variant is no longer available.",
        });
        validatedLines.push({
          ...line,
          title: "Unavailable Cover",
          subtitle: "Cover only",
          imageUrl: "/images/covers/meadow-washed-linen.png",
          unitPriceCents: 0,
          lineTotalCents: 0,
          isRecurring: false,
          availability: "out_of_stock",
          availableStock: 0,
        });
        continue;
      }

      if (
        matchedVariant.stockQuantity <= 0 ||
        matchedVariant.availability === "out_of_stock"
      ) {
        issues.push({
          lineId: line.id,
          code: "OUT_OF_STOCK",
          message: `${matchedProduct.name} (${matchedVariant.colorName}) is currently sold out.`,
        });
      } else if (line.quantity > matchedVariant.stockQuantity) {
        issues.push({
          lineId: line.id,
          code: "INSUFFICIENT_STOCK",
          message: `Only ${matchedVariant.stockQuantity} left for ${matchedProduct.name} (${matchedVariant.colorName}).`,
        });
      }

      let pairedSizeLabel: string | undefined;
      if (line.pairedInsertVariantId) {
        const pairedInsert = FIXTURE_INSERTS.find(
          (i) => i.id === line.pairedInsertVariantId
        );
        pairedSizeLabel = pairedInsert?.sizeLabel;
        if (
          !matchedVariant.compatibleInsertVariantIds.includes(
            line.pairedInsertVariantId
          )
        ) {
          issues.push({
            lineId: line.id,
            code: "INCOMPATIBLE_FIT",
            message: `${matchedProduct.name} (${matchedVariant.colorName}) does not fit the ${
              pairedSizeLabel ?? "selected"
            } insert.`,
          });
        }
      }

      const lineTotalCents =
        matchedVariant.priceCents * Math.max(0, line.quantity);
      oneTimeSubtotalCents += lineTotalCents;
      itemCount += Math.max(0, line.quantity);

      validatedLines.push({
        ...line,
        title: matchedProduct.name,
        subtitle: pairedSizeLabel
          ? `Cover only • ${matchedVariant.colorName} • Paired with ${pairedSizeLabel}`
          : `Cover only • ${matchedVariant.colorName} • ${matchedVariant.material}`,
        imageUrl: matchedVariant.imageUrl,
        unitPriceCents: matchedVariant.priceCents,
        lineTotalCents,
        isRecurring: false,
        availability: matchedVariant.availability,
        availableStock: matchedVariant.stockQuantity,
        sizeLabel: pairedSizeLabel,
        colorName: matchedVariant.colorName,
        material: matchedVariant.material,
        productSlug: matchedProduct.slug,
      });
    } else if (line.type === "subscription") {
      const plan = FIXTURE_SUBSCRIPTION_PLANS.find((p) => p.id === line.planId);
      const tier = plan?.tiers.find(
        (t) =>
          t.insertVariantId === line.insertVariantId &&
          t.coversPerShipment === line.coversPerShipment
      );

      if (!plan || !tier || !plan.isActive) {
        issues.push({
          lineId: line.id,
          code: "INVALID_SUBSCRIPTION_CONFIG",
          message: "Selected subscription configuration is no longer available.",
        });
        validatedLines.push({
          ...line,
          title: "Quarterly Cover Club",
          subtitle: "Invalid configuration",
          imageUrl: "/images/season-spring.png",
          unitPriceCents: 0,
          lineTotalCents: 0,
          isRecurring: true,
          billingIntervalMonths: 3,
          availability: "out_of_stock",
        });
        continue;
      }

      const lineTotalCents =
        tier.priceCentsPerQuarter * Math.max(0, line.quantity);
      subscriptionDueTodayCents += lineTotalCents;
      recurringQuarterlyCents += lineTotalCents;
      itemCount += Math.max(0, line.quantity);

      validatedLines.push({
        ...line,
        title: plan.name,
        subtitle: `${tier.coversPerShipment} seasonal ${
          tier.coversPerShipment === 1 ? "cover" : "covers"
        } / quarter • Fits ${tier.insertSizeLabel}`,
        imageUrl: "/images/season-spring.png",
        unitPriceCents: tier.priceCentsPerQuarter,
        lineTotalCents,
        isRecurring: true,
        billingIntervalMonths: 3,
        availability: "in_stock",
        sizeLabel: tier.insertSizeLabel,
      });
    }
  }

  const summary: CartSummary = {
    oneTimeSubtotalCents,
    subscriptionDueTodayCents,
    dueTodayCents: oneTimeSubtotalCents + subscriptionDueTodayCents,
    recurringQuarterlyCents,
    itemCount,
  };

  return {
    valid: issues.length === 0,
    lines: validatedLines,
    issues,
    summary,
  };
}

export function fixtureCheckout(request: CheckoutRequest): CheckoutResponse {
  const existingOrders = readFixtureOrders();
  const duplicate = existingOrders.find(
    (o) => o.idempotencyKey === request.idempotencyKey
  );
  if (duplicate) {
    return { order: duplicate, deduplicated: true };
  }

  const validation = fixtureValidateCart(request.lines);
  if (!validation.valid || validation.lines.length === 0) {
    throw new Error(
      validation.issues[0]?.message ??
        "Your cart has items that need attention before demo checkout."
    );
  }

  const nowIso = new Date().toISOString();
  const orderNum = `CP-DEMO-${Math.floor(100000 + Math.random() * 900000)}`;
  const createdSubs: DemoSubscription[] = [];
  const items: DemoOrderItem[] = [];

  for (const line of validation.lines) {
    if (line.type === "subscription") {
      const plan = FIXTURE_SUBSCRIPTION_PLANS.find((p) => p.id === line.planId)!;
      const tier = plan.tiers.find(
        (t) =>
          t.insertVariantId === line.insertVariantId &&
          t.coversPerShipment === line.coversPerShipment
      )!;

      for (let i = 0; i < line.quantity; i += 1) {
        const subId = generateId("sub");
        const subNumber = `CP-SUB-2026-${Math.floor(1000 + Math.random() * 9000)}`;
        const sub: DemoSubscription = {
          id: subId,
          subscriptionNumber: subNumber,
          planId: plan.id,
          planName: plan.name,
          customerEmail: request.customer.email,
          customerName: request.customer.fullName,
          insertVariantId: tier.insertVariantId,
          insertSizeLabel: tier.insertSizeLabel,
          coversPerShipment: tier.coversPerShipment,
          priceCentsPerQuarter: tier.priceCentsPerQuarter,
          status: "active",
          nextShipmentWindow: plan.firstShipmentWindow,
          nextBillingDate: plan.nextBillingDateIso,
          skippedShipmentCount: 0,
          lastActionNote: null,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        createdSubs.push(sub);

        items.push({
          id: generateId("item"),
          lineType: "subscription",
          title: line.title,
          subtitle: `${line.subtitle} • ${subNumber}`,
          quantity: 1,
          unitPriceCents: line.unitPriceCents,
          lineTotalCents: line.unitPriceCents,
          isRecurring: true,
          variantId: null,
          subscriptionId: subId,
        });
      }
    } else {
      items.push({
        id: generateId("item"),
        lineType: line.type,
        title: line.title,
        subtitle: line.subtitle,
        quantity: line.quantity,
        unitPriceCents: line.unitPriceCents,
        lineTotalCents: line.lineTotalCents,
        isRecurring: false,
        variantId: line.variantId,
        subscriptionId: null,
      });
    }
  }

  const order: DemoOrder = {
    id: generateId("ord"),
    orderNumber: orderNum,
    idempotencyKey: request.idempotencyKey,
    status: "confirmed",
    isDemo: true,
    paymentProvider: "demo_gateway",
    customerEmail: request.customer.email,
    customerName: request.customer.fullName,
    shippingAddress: {
      addressLine1: request.customer.addressLine1,
      addressLine2: request.customer.addressLine2,
      city: request.customer.city,
      state: request.customer.state,
      postalCode: request.customer.postalCode,
    },
    oneTimeSubtotalCents: validation.summary.oneTimeSubtotalCents,
    subscriptionDueTodayCents: validation.summary.subscriptionDueTodayCents,
    dueTodayCents: validation.summary.dueTodayCents,
    recurringQuarterlyCents: validation.summary.recurringQuarterlyCents,
    items,
    subscriptions: createdSubs,
    createdAt: nowIso,
  };

  writeFixtureOrders([order, ...existingOrders]);
  if (createdSubs.length > 0) {
    const existingSubs = readFixtureSubscriptions();
    writeFixtureSubscriptions([...createdSubs, ...existingSubs]);
  }

  return { order, deduplicated: false };
}

export function fixtureGetOrder(orderNumber: string): DemoOrder | null {
  const orders = readFixtureOrders();
  return orders.find((o) => o.orderNumber === orderNumber) ?? null;
}

export function fixtureListSubscriptions(query?: {
  email?: string;
  subscriptionNumber?: string;
}): DemoSubscription[] {
  const all = readFixtureSubscriptions();
  if (!query) return all;
  return all.filter((sub) => {
    if (
      query.email &&
      !sub.customerEmail.toLowerCase().includes(query.email.trim().toLowerCase())
    ) {
      return false;
    }
    if (
      query.subscriptionNumber &&
      !sub.subscriptionNumber
        .toLowerCase()
        .includes(query.subscriptionNumber.trim().toLowerCase())
    ) {
      return false;
    }
    return true;
  });
}

export function fixturePatchSubscription(
  id: string,
  payload: SubscriptionActionRequest
): DemoSubscription {
  const subs = readFixtureSubscriptions();
  const idx = subs.findIndex((s) => s.id === id);
  if (idx === -1) {
    throw new Error("Subscription not found.");
  }
  const current = subs[idx];
  const nowIso = new Date().toISOString();
  const updated: DemoSubscription = { ...current, updatedAt: nowIso };

  if (payload.action === "skip") {
    const nextSkipped = current.skippedShipmentCount + 1;
    const currentWinIdx = SHIPMENT_WINDOWS_CYCLE.indexOf(
      current.nextShipmentWindow
    );
    const nextWinIdx =
      currentWinIdx >= 0
        ? (currentWinIdx + 1) % SHIPMENT_WINDOWS_CYCLE.length
        : 1;
    const nextDate = new Date(current.nextBillingDate);
    if (!Number.isNaN(nextDate.getTime())) {
      nextDate.setMonth(nextDate.getMonth() + 3);
      updated.nextBillingDate = nextDate.toISOString();
    }
    updated.skippedShipmentCount = nextSkipped;
    updated.nextShipmentWindow = SHIPMENT_WINDOWS_CYCLE[nextWinIdx];
    updated.lastActionNote =
      payload.note ??
      `Skipped upcoming drop; rescheduled to ${updated.nextShipmentWindow}.`;
  } else if (payload.action === "pause") {
    updated.status = "paused";
    updated.lastActionNote =
      payload.note ?? "Subscription paused by member (demo).";
  } else if (payload.action === "resume") {
    updated.status = "active";
    updated.lastActionNote =
      payload.note ?? "Subscription resumed by member (demo).";
  } else if (payload.action === "cancel") {
    updated.status = "canceled";
    updated.lastActionNote =
      payload.note ?? "Subscription canceled by member (demo).";
  }

  const nextAll = [...subs];
  nextAll[idx] = updated;
  writeFixtureSubscriptions(nextAll);
  return updated;
}

export function fixtureStylistSearch(
  request: StylistSearchRequest
): StylistSearchResponse {
  const query = request.query.trim();
  const q = query.toLowerCase().replace(/×/g, "x");
  const appliedFilters: StylistAppliedFilters = {};

  const insertIds: string[] = [];
  if (/\b18\b|18x18/.test(q)) insertIds.push("ins-18-square");
  if (/\b20\b|20x20/.test(q)) insertIds.push("ins-20-square");
  if (/lumbar|14x22|rectangular|long/.test(q)) insertIds.push("ins-14x22-lumbar");
  if (
    insertIds.length === 0 &&
    request.currentInsertVariantId &&
    FIXTURE_INSERTS.some((i) => i.id === request.currentInsertVariantId)
  ) {
    insertIds.push(request.currentInsertVariantId);
  }
  if (insertIds.length > 0) appliedFilters.insertVariantIds = insertIds;

  const priceMatch = q.match(/(?:under|below|less than|max)\s*\$?\s*(\d{1,3})/);
  const maxPriceCents = priceMatch?.[1]
    ? Number.parseInt(priceMatch[1], 10) * 100
    : /budget|affordable/.test(q)
    ? 5500
    : undefined;
  if (maxPriceCents !== undefined) appliedFilters.maxPriceCents = maxPriceCents;

  const isChristmas = /christmas|xmas|holiday|festive|yuletide|noel/.test(q);
  const isSummer = /summer|beach|coastal|airy|bright|sunlit|mediterranean/.test(q);
  const isSpring = /spring|garden|botanical|pastel|fresh|easter/.test(q);
  const isFall = /fall|autumn|thanksgiving|harvest|earthy|spice/.test(q);
  const isWinter = /winter|hygge|snow|cabin|lodge|fireside|cozy/.test(q);
  const isMinimal = /minimal|neutral|calm|japandi|cream|white|ivory|beige/.test(q);

  const presetOrder: Record<string, { score: number; reason: string }> = {};
  let vibeTitle = "Curated Stylist Edit";
  let summary = `Filtered the collection down to covers aligned with "${query}".`;
  let suggestedRefinements = [
    "Christmas theme",
    "Summer vibes",
    "Cozy fall cabin",
    "Minimalist neutrals",
  ];

  if (isChristmas) {
    vibeTitle = "Festive Holiday Edit";
    summary =
      "Curated for a Christmas theme: deep evergreen moss velvet, snowy winter ivory bouclé, warm hearth terracotta-red accents, and golden ochre velvet.";
    appliedFilters.seasons = ["winter", "fall"];
    Object.assign(presetOrder, {
      "forest-moss-velvet": {
        score: 98,
        reason: "Deep woodland evergreen velvet brings timeless holiday richness.",
      },
      "alpine-ivory-boucle": {
        score: 94,
        reason: "Snow-white chunky winter bouclé evokes frosted holiday mornings.",
      },
      "sunbaked-terracotta-linen": {
        score: 90,
        reason: "Warm hearth terracotta offers an editorial take on holiday red.",
      },
      "canyon-boucle-lumbar": {
        score: 88,
        reason: "Rust-terracotta looped bouclé adds sculptural festive warmth.",
      },
      "spiced-ochre-velvet": {
        score: 84,
        reason: "Matte golden-ochre velvet catches warm candlelight and tree glow.",
      },
    });
    suggestedRefinements = [
      'Christmas theme 20" × 20"',
      "Festive plush velvet & bouclé",
      "Cozy winter cabin",
      "Minimalist neutrals",
    ];
  } else if (isSummer) {
    vibeTitle = "Sunlit Summer Edit";
    summary =
      "Curated for summer vibes: breezy chambray stripes, sun-warmed terracotta linen, crisp ivory matelassé, and breathable organic cotton.";
    appliedFilters.seasons = ["summer"];
    Object.assign(presetOrder, {
      "coastal-stripe-linen": {
        score: 98,
        reason: "Yarn-dyed chambray stripes bring breezy coastal polish.",
      },
      "sunbaked-terracotta-linen": {
        score: 94,
        reason: "Sun-warmed terracotta flax channels effortless Mediterranean warmth.",
      },
      "ivory-matelasse-weave": {
        score: 90,
        reason: "Crisp architectural cotton matelassé keeps bright rooms cool.",
      },
      "oatmeal-slub-cotton": {
        score: 84,
        reason: "Breathable organic slub cotton layers as a sunlit neutral base.",
      },
    });
  } else if (isSpring) {
    vibeTitle = "Fresh Spring Atelier Edit";
    summary =
      "Curated for spring: botanical sage Belgian linen, airy blush-clay cotton gauze, and warm organic oatmeal cotton.";
    appliedFilters.seasons = ["spring"];
    Object.assign(presetOrder, {
      "meadow-washed-linen": {
        score: 98,
        reason: "Stonewashed sage-olive Belgian flax brings fresh botanical calm.",
      },
      "blush-clay-gauze": {
        score: 94,
        reason: "Airy double-weave cotton gauze adds delicate spring clay warmth.",
      },
      "oatmeal-slub-cotton": {
        score: 90,
        reason: "Light organic slub cotton brightens rooms after winter.",
      },
    });
  } else if (isFall) {
    vibeTitle = "Warm Fall Hearth Edit";
    summary =
      "Curated for autumn warmth: brushed olive herringbone wool, matte spiced-ochre velvet, rust bouclé, and espresso corduroy.";
    appliedFilters.seasons = ["fall"];
    Object.assign(presetOrder, {
      "olive-herringbone-wool": {
        score: 98,
        reason: "Brushed wool-blend chevron adds tailored autumn warmth.",
      },
      "spiced-ochre-velvet": {
        score: 95,
        reason: "Warm amber-ochre cotton velvet glows in golden autumn light.",
      },
      "canyon-boucle-lumbar": {
        score: 92,
        reason: "Rust-terracotta looped bouclé delivers sculptural harvest texture.",
      },
      "espresso-ribbed-corduroy": {
        score: 86,
        reason: "Wide-wale espresso corduroy grounds earthy fall palettes.",
      },
    });
  } else if (isWinter) {
    vibeTitle = "Winter Sanctuary Edit";
    summary =
      "Curated for cozy winter comfort: chunky ivory bouclé, deep moss velvet, wide-wale espresso corduroy, and brushed wool.";
    appliedFilters.seasons = ["winter"];
    Object.assign(presetOrder, {
      "alpine-ivory-boucle": {
        score: 98,
        reason: "Chunky snow-ivory bouclé wraps the room in tactile warmth.",
      },
      "forest-moss-velvet": {
        score: 94,
        reason: "Plush 420gsm deep-moss velvet grounds winter seating.",
      },
      "espresso-ribbed-corduroy": {
        score: 90,
        reason: "Wide-wale espresso corduroy adds fireside cabin rhythm.",
      },
      "olive-herringbone-wool": {
        score: 85,
        reason: "Brushed merino-blend wool brings tailored cold-weather softness.",
      },
    });
  } else if (isMinimal) {
    vibeTitle = "Calm Minimalist Neutral Edit";
    summary =
      "Curated for calm minimalist rooms: organic warm oatmeal cotton, crisp ivory matelassé, and winter-ivory bouclé.";
    appliedFilters.seasons = ["spring", "summer", "winter"] as SeasonSlug[];
    Object.assign(presetOrder, {
      "oatmeal-slub-cotton": {
        score: 98,
        reason: "Artisanal warm oatmeal cotton creates a serene neutral foundation.",
      },
      "ivory-matelasse-weave": {
        score: 94,
        reason: "Architectural ivory matelassé adds subtle tone-on-tone texture.",
      },
      "alpine-ivory-boucle": {
        score: 90,
        reason: "Chunky winter-ivory bouclé brings tactile Japandi calm.",
      },
    });
  }

  const eligible = FIXTURE_COVERS.filter((cover) => {
    if (!cover.isActive) return false;
    if (
      insertIds.length > 0 &&
      !cover.variants.some((v) =>
        v.compatibleInsertVariantIds.some((id) => insertIds.includes(id))
      )
    ) {
      return false;
    }
    if (
      maxPriceCents !== undefined &&
      !cover.variants.some((v) => v.priceCents <= maxPriceCents)
    ) {
      return false;
    }
    return true;
  });

  const hasPreset = Object.keys(presetOrder).length > 0;
  let matchedCovers: CoverProduct[] = [];
  let matchReasons: StylistMatchReason[] = [];

  if (hasPreset) {
    matchedCovers = eligible
      .filter((c) => Boolean(presetOrder[c.slug]))
      .sort((a, b) => presetOrder[b.slug].score - presetOrder[a.slug].score);
    matchReasons = matchedCovers.map((c) => ({
      coverSlug: c.slug,
      reason: presetOrder[c.slug].reason,
      score: presetOrder[c.slug].score,
    }));
  } else {
    const terms = q
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 3);
    const hits = eligible.filter((c) => {
      const hay = `${c.name} ${c.subtitle} ${c.description} ${c.material} ${c.season} ${c.variants
        .map((v) => v.colorName)
        .join(" ")}`.toLowerCase();
      return terms.length === 0 || terms.some((t) => hay.includes(t));
    });
    matchedCovers = hits.slice(0, 6);
    matchReasons = matchedCovers.map((c, idx) => ({
      coverSlug: c.slug,
      reason: c.subtitle,
      score: Math.max(70, 95 - idx * 4),
    }));
  }

  return {
    query,
    mode: "semantic",
    summary:
      matchedCovers.length > 0
        ? summary
        : `No exact covers matched "${query}". Try broadening your theme or insert size below.`,
    vibeTitle: matchedCovers.length > 0 ? vibeTitle : "No Exact Match Found",
    matchedCoverSlugs: matchedCovers.map((c) => c.slug),
    matchReasons,
    appliedFilters,
    suggestedRefinements,
    covers: matchedCovers,
  };
}

