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

const INS_18 = ["ins-gd18", "ins-dl18"] as const;

export const FIXTURE_INSERTS: InsertVariant[] = [
  {
    id: "ins-gd18",
    productId: "prod-insert-feather",
    sku: "GD18",
    name: '18" × 18" Feather 95/5 Insert',
    slug: "18x18-feather-95-5",
    sizeLabel: '18" × 18"',
    widthInches: 18,
    heightInches: 18,
    shape: "square",
    fillMaterial: "95% Feather / 5% Down",
    priceCents: 3200,
    stockQuantity: 10,
    availability: "in_stock",
    isActive: true,
    description:
      "Single 18\" feather insert from Borden Textile GD18 2PK 95/5 (wholesale ~$9.15). Soft loft for ~17.7\" covers.",
    imageUrl: "/images/inserts/feather-18.png",
    careInstructions:
      "Fluff regularly. Spot clean or professional launder; tumble dry low with dryer balls.",
  },
  {
    id: "ins-dl18",
    productId: "prod-insert-down-alt",
    sku: "DL18",
    name: '18" × 18" Down-Alternative Insert',
    slug: "18x18-down-alternative",
    sizeLabel: '18" × 18"',
    widthInches: 18,
    heightInches: 18,
    shape: "square",
    fillMaterial: "Hypoallergenic Down Alternative",
    priceCents: 2800,
    stockQuantity: 10,
    availability: "in_stock",
    isActive: true,
    description:
      "Single 18\" down-alternative insert from Borden Textile DL18 2PK (wholesale ~$7.80). Crisp everyday loft.",
    imageUrl: "/images/inserts/down-alt-18.png",
    careInstructions:
      "Machine wash cold on gentle cycle. Tumble dry low with wool dryer balls.",
  },
  {
    id: "ins-24-square",
    productId: "prod-insert-24",
    sku: "INS-24X24",
    name: '24" × 24" Square Insert',
    slug: "24x24-square-placeholder",
    sizeLabel: '24" × 24"',
    widthInches: 24,
    heightInches: 24,
    shape: "square",
    fillMaterial: "Down Alternative (when restocked)",
    priceCents: 4200,
    stockQuantity: 0,
    availability: "out_of_stock",
    isActive: true,
    description:
      "Placeholder 24\" insert for VHC 24×24 covers. Not stocked in the first Faire buy.",
    imageUrl: "/images/inserts/square-24-oos.png",
    careInstructions: "Care instructions provided when restocked.",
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

function availabilityFromStock(stock: number): CoverProduct["availability"] {
  if (stock <= 0) return "out_of_stock";
  if (stock <= 3) return "low_stock";
  return "in_stock";
}

const BASKET = [
  { key: "OffWhite", hex: "#F4F0E8", file: "basketweave-offwhite", stock: 3 },
  { key: "Khaki", hex: "#C9B896", file: "basketweave-khaki", stock: 3 },
  { key: "Gray", hex: "#B8B6B1", file: "basketweave-gray", stock: 3 },
  { key: "Yellow", hex: "#E8D27A", file: "basketweave-yellow", stock: 3 },
  { key: "Green", hex: "#A8B892", file: "basketweave-green", stock: 3 },
  { key: "Brown", hex: "#9C7B5C", file: "basketweave-brown", stock: 3 },
] as const;

export const FIXTURE_COVERS: CoverProduct[] = [
  {
    id: "cov-minimalist-basketweave",
    slug: "minimalist-basketweave",
    name: "Minimalist Basketweave Cover",
    subtitle: "Quilted grid / basketweave — MKS America size M (~17.7\")",
    description:
      "Modern decorative pillow cover with a quilted basketweave grid. Finished ~17.7\" (size M); fits 18\" inserts only. Retail $42.",
    season: "fall",
    material: "Basketweave Polyester Blend",
    closureType: "Concealed Zipper",
    careInstructions: "Spot clean or gentle machine wash cold; hang dry.",
    roomImageUrl: "/images/covers/basketweave-khaki.png",
    fabricImageUrl: "/images/fabrics/basketweave-khaki.png",
    isActive: true,
    isFeatured: true,
    variants: BASKET.map((c) => ({
      id: `var-basket-${c.key.toLowerCase()}`,
      productId: "cov-minimalist-basketweave",
      sku: `MZY02230-${c.key}-M`,
      name: `Minimalist Basketweave — ${c.key}`,
      colorName: c.key,
      colorHex: c.hex,
      material: "Basketweave Polyester Blend",
      priceCents: 4200,
      stockQuantity: c.stock,
      availability: availabilityFromStock(c.stock),
      isActive: true,
      imageUrl: `/images/covers/${c.file}.png`,
      fabricCloseUpUrl: `/images/fabrics/${c.file}.png`,
      compatibleInsertVariantIds: [...INS_18],
    })),
    compatibleInserts: summarizeCompatibleInserts([...INS_18]),
    minPriceCents: 4200,
    maxPriceCents: 4200,
    availability: "low_stock",
  },
  {
    id: "cov-plush-daisy",
    slug: "plush-daisy",
    name: "Daisy Plush Cover",
    subtitle: "Tufted daisy motif plush — ~17.72\"",
    description:
      "Soft plush cover with raised daisy centers. Fits 18\" inserts only. Retail $44.",
    season: "spring",
    material: "Plush Polyester",
    closureType: "Concealed Zipper",
    careInstructions: "Spot clean; gentle cold wash if needed; air dry.",
    roomImageUrl: "/images/covers/plush-daisy.png",
    fabricImageUrl: "/images/fabrics/plush-cream.png",
    isActive: true,
    isFeatured: true,
    variants: [
      {
        id: "var-plush-daisy",
        productId: "cov-plush-daisy",
        sku: "MZY02226-Daisy-M",
        name: "Daisy Plush — White / Yellow",
        colorName: "White Daisy",
        colorHex: "#F7F4EE",
        material: "Plush Polyester",
        priceCents: 4400,
        stockQuantity: 3,
        availability: "low_stock",
        isActive: true,
        imageUrl: "/images/covers/plush-daisy.png",
        fabricCloseUpUrl: "/images/fabrics/plush-cream.png",
        compatibleInsertVariantIds: [...INS_18],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts([...INS_18]),
    minPriceCents: 4400,
    maxPriceCents: 4400,
    availability: "low_stock",
  },
  {
    id: "cov-plush-palm",
    slug: "plush-palm",
    name: "Palm Tuft Plush Cover",
    subtitle: "Green palm / tuft plush — ~17.72\"",
    description:
      "Plush cover with palm-leaf tuft motif. Fits 18\" inserts only. Retail $44.",
    season: "summer",
    material: "Plush Polyester",
    closureType: "Concealed Zipper",
    careInstructions: "Spot clean; gentle cold wash if needed; air dry.",
    roomImageUrl: "/images/covers/plush-palm.png",
    fabricImageUrl: "/images/fabrics/plush-cream.png",
    isActive: true,
    isFeatured: true,
    variants: [
      {
        id: "var-plush-palm",
        productId: "cov-plush-palm",
        sku: "MZY02226-Palm-M",
        name: "Palm Tuft Plush — Green",
        colorName: "Palm Green",
        colorHex: "#4F7A4A",
        material: "Plush Polyester",
        priceCents: 4400,
        stockQuantity: 3,
        availability: "low_stock",
        isActive: true,
        imageUrl: "/images/covers/plush-palm.png",
        fabricCloseUpUrl: "/images/fabrics/plush-cream.png",
        compatibleInsertVariantIds: [...INS_18],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts([...INS_18]),
    minPriceCents: 4400,
    maxPriceCents: 4400,
    availability: "low_stock",
  },
  {
    id: "cov-plush-rabbit",
    slug: "plush-rabbit-flower-bow",
    name: "Rabbit Flower Bow Plush Cover",
    subtitle: "MZY02226 rabbit floral plush — ~17.72\"",
    description:
      "Rabbit Flower Bow Pattern plush (MZY02226-A_Rabbit-M). Fits 18\" inserts only. Retail $44.",
    season: "winter",
    material: "Plush Polyester",
    closureType: "Concealed Zipper",
    careInstructions: "Spot clean; gentle cold wash if needed; air dry.",
    roomImageUrl: "/images/covers/plush-rabbit.png",
    fabricImageUrl: "/images/fabrics/plush-cream.png",
    isActive: true,
    isFeatured: true,
    variants: [
      {
        id: "var-plush-rabbit",
        productId: "cov-plush-rabbit",
        sku: "MZY02226-A_Rabbit-M",
        name: "Rabbit Flower Bow — Blush",
        colorName: "Rabbit Blush",
        colorHex: "#C9897A",
        material: "Plush Polyester",
        priceCents: 4400,
        stockQuantity: 3,
        availability: "low_stock",
        isActive: true,
        imageUrl: "/images/covers/plush-rabbit.png",
        fabricCloseUpUrl: "/images/fabrics/plush-cream.png",
        compatibleInsertVariantIds: [...INS_18],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts([...INS_18]),
    minPriceCents: 4400,
    maxPriceCents: 4400,
    availability: "low_stock",
  },
  {
    id: "cov-embroidered-floral",
    slug: "embroidered-floral-towel",
    name: "Embroidered Floral Cover",
    subtitle: "Modern minimalist towel embroidery — MZY02225",
    description:
      "Towel-embroidered floral pillow cover. Fits 18\" inserts only. Retail $46.",
    season: "spring",
    material: "Embroidered Cotton Blend",
    closureType: "Concealed Zipper",
    careInstructions:
      "Gentle cold wash inside out; hang dry; do not iron embroidery.",
    roomImageUrl: "/images/covers/embroidered-floral-02.png",
    fabricImageUrl: "/images/fabrics/embroidered-sage.png",
    isActive: true,
    isFeatured: true,
    variants: [
      {
        id: "var-floral-02",
        productId: "cov-embroidered-floral",
        sku: "MZY02225-Color_02-M",
        name: "Embroidered Floral — Color 02 Sage Bloom",
        colorName: "Sage Bloom",
        colorHex: "#6F8F6A",
        material: "Embroidered Cotton Blend",
        priceCents: 4600,
        stockQuantity: 3,
        availability: "low_stock",
        isActive: true,
        imageUrl: "/images/covers/embroidered-floral-02.png",
        fabricCloseUpUrl: "/images/fabrics/embroidered-sage.png",
        compatibleInsertVariantIds: [...INS_18],
      },
      {
        id: "var-floral-03",
        productId: "cov-embroidered-floral",
        sku: "MZY02225-Color_03-M",
        name: "Embroidered Floral — Color 03 Blush Petal",
        colorName: "Blush Petal",
        colorHex: "#C47A6A",
        material: "Embroidered Cotton Blend",
        priceCents: 4600,
        stockQuantity: 3,
        availability: "low_stock",
        isActive: true,
        imageUrl: "/images/covers/embroidered-floral-03.png",
        fabricCloseUpUrl: "/images/fabrics/embroidered-sage.png",
        compatibleInsertVariantIds: [...INS_18],
      },
      {
        id: "var-floral-04",
        productId: "cov-embroidered-floral",
        sku: "MZY02225-Color_04-M",
        name: "Embroidered Floral — Color 04 Navy Stem",
        colorName: "Navy Stem",
        colorHex: "#4A5E7A",
        material: "Embroidered Cotton Blend",
        priceCents: 4600,
        stockQuantity: 3,
        availability: "low_stock",
        isActive: true,
        imageUrl: "/images/covers/embroidered-floral-04.png",
        fabricCloseUpUrl: "/images/fabrics/embroidered-sage.png",
        compatibleInsertVariantIds: [...INS_18],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts([...INS_18]),
    minPriceCents: 4600,
    maxPriceCents: 4600,
    availability: "low_stock",
  },
  {
    id: "cov-vhc-waffle",
    slug: "vhc-waffle-weave-24",
    name: "VHC Waffle Weave Cover Set",
    subtitle: "Natural waffle weave 24×24 — does not fit 18\" inserts",
    description:
      "VHC Brands Waffle Weave Natural Pillow Cover Set/2 (SKU 85100). 24×24 only. Out of stock.",
    season: "fall",
    material: "Waffle Weave Cotton",
    closureType: "Concealed Zipper",
    careInstructions: "Machine wash cold gentle; tumble dry low.",
    roomImageUrl: "/images/covers/vhc-waffle-24.png",
    fabricImageUrl: "/images/fabrics/waffle-natural.png",
    isActive: true,
    isFeatured: false,
    variants: [
      {
        id: "var-vhc-85100",
        productId: "cov-vhc-waffle",
        sku: "85100",
        name: "VHC Waffle Weave — Natural 24×24",
        colorName: "Natural",
        colorHex: "#E8DFD0",
        material: "Waffle Weave Cotton",
        priceCents: 4800,
        stockQuantity: 0,
        availability: "out_of_stock",
        isActive: true,
        imageUrl: "/images/covers/vhc-waffle-24.png",
        fabricCloseUpUrl: "/images/fabrics/waffle-natural.png",
        compatibleInsertVariantIds: ["ins-24-square"],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts(["ins-24-square"]),
    minPriceCents: 4800,
    maxPriceCents: 4800,
    availability: "out_of_stock",
  },
  {
    id: "cov-claire",
    slug: "claire-stripe-linen",
    name: "Claire Pillow Cover",
    subtitle: "Cotton & Crate striped linen — 18×18",
    description:
      "Claire striped linen (PC-LAY-D08-18x18). Fits 18\" inserts. Retail $48. Out of stock.",
    season: "summer",
    material: "Striped Linen",
    closureType: "Concealed Zipper",
    careInstructions: "Dry clean or gentle cold wash; line dry.",
    roomImageUrl: "/images/covers/claire-stripe.png",
    fabricImageUrl: "/images/fabrics/stripe-linen.png",
    isActive: true,
    isFeatured: false,
    variants: [
      {
        id: "var-claire",
        productId: "cov-claire",
        sku: "PC-LAY-D08-18x18",
        name: "Claire — Striped Linen 18×18",
        colorName: "Claire Stripe",
        colorHex: "#7A8FA3",
        material: "Striped Linen",
        priceCents: 4800,
        stockQuantity: 0,
        availability: "out_of_stock",
        isActive: true,
        imageUrl: "/images/covers/claire-stripe.png",
        fabricCloseUpUrl: "/images/fabrics/stripe-linen.png",
        compatibleInsertVariantIds: [...INS_18],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts([...INS_18]),
    minPriceCents: 4800,
    maxPriceCents: 4800,
    availability: "out_of_stock",
  },
  {
    id: "cov-amelia",
    slug: "amelia-stripe-linen",
    name: "Amelia Pillow Cover",
    subtitle: "Cotton & Crate striped linen — 18×18",
    description:
      "Amelia striped linen (PC-LAY-D06-18X18). Fits 18\" inserts. Retail $48. Out of stock.",
    season: "summer",
    material: "Striped Linen",
    closureType: "Concealed Zipper",
    careInstructions: "Dry clean or gentle cold wash; line dry.",
    roomImageUrl: "/images/covers/amelia-stripe.png",
    fabricImageUrl: "/images/fabrics/stripe-linen.png",
    isActive: true,
    isFeatured: false,
    variants: [
      {
        id: "var-amelia",
        productId: "cov-amelia",
        sku: "PC-LAY-D06-18X18",
        name: "Amelia — Striped Linen 18×18",
        colorName: "Amelia Stripe",
        colorHex: "#A67C5D",
        material: "Striped Linen",
        priceCents: 4800,
        stockQuantity: 0,
        availability: "out_of_stock",
        isActive: true,
        imageUrl: "/images/covers/amelia-stripe.png",
        fabricCloseUpUrl: "/images/fabrics/stripe-linen.png",
        compatibleInsertVariantIds: [...INS_18],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts([...INS_18]),
    minPriceCents: 4800,
    maxPriceCents: 4800,
    availability: "out_of_stock",
  },
  {
    id: "cov-type1",
    slug: "tufted-geometric-type1",
    name: "Tufted Geometric Cover",
    subtitle: "Boho diamond tuft + tassels — TYPE1",
    description:
      "Tufted geometric TYPE1 (CWMM7705). Assumed 18\" fit. Out of stock.",
    season: "fall",
    material: "Tufted Cotton Blend",
    closureType: "Concealed Zipper / Tassel Trim",
    careInstructions: "Spot clean preferred; gentle cold wash; air dry.",
    roomImageUrl: "/images/covers/tufted-type1.png",
    fabricImageUrl: "/images/fabrics/tufted-boho.png",
    isActive: true,
    isFeatured: false,
    variants: [
      {
        id: "var-type1",
        productId: "cov-type1",
        sku: "CWMM7705-TYPE1-Single-pillowcase",
        name: "Tufted Geometric TYPE1",
        colorName: "Natural Tuft",
        colorHex: "#EFE6DA",
        material: "Tufted Cotton Blend",
        priceCents: 4600,
        stockQuantity: 0,
        availability: "out_of_stock",
        isActive: true,
        imageUrl: "/images/covers/tufted-type1.png",
        fabricCloseUpUrl: "/images/fabrics/tufted-boho.png",
        compatibleInsertVariantIds: [...INS_18],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts([...INS_18]),
    minPriceCents: 4600,
    maxPriceCents: 4600,
    availability: "out_of_stock",
  },
  {
    id: "cov-delmar",
    slug: "delmar-wave-tuft",
    name: "Delmar Wave Tuft Cover",
    subtitle: "Modern eclectic wavy tuft — 18×18",
    description:
      "Delmar Decor wave tuft cover (TPC3-BRN). Fits 18\" inserts. Out of stock.",
    season: "fall",
    material: "Tufted Polyester Blend",
    closureType: "Concealed Zipper",
    careInstructions: "Spot clean; gentle cold wash; air dry.",
    roomImageUrl: "/images/covers/delmar-wave.png",
    fabricImageUrl: "/images/fabrics/tufted-boho.png",
    isActive: true,
    isFeatured: false,
    variants: [
      {
        id: "var-delmar",
        productId: "cov-delmar",
        sku: "TPC3-BRN",
        name: "Delmar Wave Tuft — Brown",
        colorName: "Brown",
        colorHex: "#6B5344",
        material: "Tufted Polyester Blend",
        priceCents: 4400,
        stockQuantity: 0,
        availability: "out_of_stock",
        isActive: true,
        imageUrl: "/images/covers/delmar-wave.png",
        fabricCloseUpUrl: "/images/fabrics/tufted-boho.png",
        compatibleInsertVariantIds: [...INS_18],
      },
    ],
    compatibleInserts: summarizeCompatibleInserts([...INS_18]),
    minPriceCents: 4400,
    maxPriceCents: 4400,
    availability: "out_of_stock",
  },
];

export const FIXTURE_SEASONS: SeasonalCollection[] = [
  {
    id: "season-spring",
    slug: "spring",
    name: "Spring Atelier",
    headline: "Embroidered florals & daisy plush",
    description:
      "Fresh botanical embroidery and soft daisy plush covers sized for 18\" inserts.",
    shipmentWindowLabel: "Ships March 10 – 18",
    heroImageUrl: "/images/season-spring.png",
    paletteHexes: ["#6F8F6A", "#E8B84A", "#F7F4EE", "#C47A6A"],
    featuredCovers: FIXTURE_COVERS.filter((c) => c.season === "spring"),
  },
  {
    id: "season-summer",
    slug: "summer",
    name: "Summer Sunlit",
    headline: "Palm tuft & sunlit basketweave",
    description:
      "Palm-motif plush and bright woven colorways for breezy, sunlit rooms.",
    shipmentWindowLabel: "Ships June 8 – 16",
    heroImageUrl: "/images/season-summer.png",
    paletteHexes: ["#4F7A4A", "#E8D27A", "#A8B892", "#F2ECE1"],
    featuredCovers: FIXTURE_COVERS.filter((c) => c.season === "summer"),
  },
  {
    id: "season-fall",
    slug: "fall",
    name: "Fall Hearth",
    headline: "Khaki, brown & woven neutrals",
    description:
      "Warm basketweave grids and textured linen favorites for hearthside layering.",
    shipmentWindowLabel: "Ships September 9 – 17",
    heroImageUrl: "/images/season-fall.png",
    paletteHexes: ["#C9B896", "#9C7B5C", "#8B6F4E", "#EFEAE0"],
    featuredCovers: FIXTURE_COVERS.filter((c) => c.season === "fall"),
  },
  {
    id: "season-winter",
    slug: "winter",
    name: "Winter Sanctuary",
    headline: "Off-white, gray & rabbit plush",
    description:
      "Quiet OffWhite and Gray basketweave with rabbit-flower plush for soft winter seating.",
    shipmentWindowLabel: "Ships December 6 – 14",
    heroImageUrl: "/images/season-winter.png",
    paletteHexes: ["#F4F0E8", "#B8B6B1", "#C9897A", "#25221E"],
    featuredCovers: FIXTURE_COVERS.filter((c) => c.season === "winter"),
  },
];

export const FIXTURE_SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: "plan-quarterly-cover-club",
    slug: "quarterly-cover-club",
    name: "Quarterly Cover Club",
    description:
      "Four curated seasonal cover drops per year tailored to your 18\" insert. Keep your inserts; swap covers as the light changes.",
    billingIntervalMonths: 3,
    isActive: true,
    firstShipmentWindow: "March 10 – 18 (Spring Atelier Drop)",
    nextBillingDateIso: "2027-03-01T00:00:00.000Z",
    allowedCoversPerShipment: [1, 2, 4],
    tiers: [
      {
        insertVariantId: "ins-gd18",
        insertSizeLabel: '18" × 18" Feather',
        coversPerShipment: 1,
        priceCentsPerQuarter: 3900,
        savingsPercent: 12,
      },
      {
        insertVariantId: "ins-gd18",
        insertSizeLabel: '18" × 18" Feather',
        coversPerShipment: 2,
        priceCentsPerQuarter: 7400,
        savingsPercent: 16,
      },
      {
        insertVariantId: "ins-gd18",
        insertSizeLabel: '18" × 18" Feather',
        coversPerShipment: 4,
        priceCentsPerQuarter: 13800,
        savingsPercent: 22,
      },
      {
        insertVariantId: "ins-dl18",
        insertSizeLabel: '18" × 18" Down-Alt',
        coversPerShipment: 1,
        priceCentsPerQuarter: 3600,
        savingsPercent: 12,
      },
      {
        insertVariantId: "ins-dl18",
        insertSizeLabel: '18" × 18" Down-Alt',
        coversPerShipment: 2,
        priceCentsPerQuarter: 6800,
        savingsPercent: 16,
      },
      {
        insertVariantId: "ins-dl18",
        insertSizeLabel: '18" × 18" Down-Alt',
        coversPerShipment: 4,
        priceCentsPerQuarter: 12800,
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
    insertVariantId: "ins-gd18",
    insertSizeLabel: '18" × 18"',
    coversPerShipment: 2,
    priceCentsPerQuarter: 7400,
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
          imageUrl: "/images/covers/basketweave-khaki.png",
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
  if (/\b18\b|18x18/.test(q)) {
    insertIds.push("ins-gd18", "ins-dl18");
  }
  if (/\b24\b|24x24/.test(q)) insertIds.push("ins-24-square");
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
    ? 4500
    : undefined;
  if (maxPriceCents !== undefined) appliedFilters.maxPriceCents = maxPriceCents;

  const isFloral = /floral|flower|embroider|daisy|botanical|spring/.test(q);
  const isSummer = /summer|beach|coastal|palm|bright|sunlit/.test(q);
  const isFall = /fall|autumn|khaki|brown|hearth|earth/.test(q);
  const isWinter = /winter|cozy|rabbit|gray|grey|cabin/.test(q);
  const isMinimal = /minimal|neutral|calm|basketweave|cream|white|ivory|beige|offwhite|off white/.test(q);
  const isPlush = /plush|soft|tuft|rabbit|daisy|palm/.test(q);
  const isChristmas = /christmas|xmas|holiday|festive/.test(q);

  const presetOrder: Record<string, { score: number; reason: string }> = {};
  let vibeTitle = "Curated Stylist Edit";
  let summary = `Filtered the collection down to covers aligned with "${query}".`;
  const suggestedRefinements = [
    "Minimalist neutrals",
    "Floral embroidery",
    "Plush motifs",
    '18" × 18" covers',
  ];

  if (isChristmas || isWinter) {
    vibeTitle = "Winter Soft Edit";
    summary =
      "Curated for cozy winter rooms: OffWhite and Gray basketweave with rabbit-flower plush.";
    appliedFilters.seasons = ["winter", "fall"];
    Object.assign(presetOrder, {
      "minimalist-basketweave": {
        score: 96,
        reason: "OffWhite and Gray basketweave grids calm winter seating.",
      },
      "plush-rabbit-flower-bow": {
        score: 92,
        reason: "Rabbit flower bow plush adds soft seasonal character.",
      },
      "embroidered-floral-towel": {
        score: 84,
        reason: "Sage and blush embroidery layers botanical warmth indoors.",
      },
    });
  } else if (isSummer) {
    vibeTitle = "Sunlit Summer Edit";
    summary =
      "Curated for summer vibes: palm tuft plush and bright yellow/green basketweave.";
    appliedFilters.seasons = ["summer"];
    Object.assign(presetOrder, {
      "plush-palm": {
        score: 98,
        reason: "Palm tuft plush brings breezy green texture.",
      },
      "minimalist-basketweave": {
        score: 90,
        reason: "Yellow and Green basketweave colorways catch summer light.",
      },
      "claire-stripe-linen": {
        score: 78,
        reason: "Claire striped linen (waitlist) adds coastal polish.",
      },
    });
  } else if (isFloral || isPlush) {
    vibeTitle = "Floral & Plush Edit";
    summary =
      "Curated botanical and plush motifs: embroidered florals, daisy, palm, and rabbit bow.";
    appliedFilters.seasons = ["spring", "summer", "winter"] as SeasonSlug[];
    Object.assign(presetOrder, {
      "embroidered-floral-towel": {
        score: 98,
        reason: "Towel-embroidered florals lead a botanical sofa story.",
      },
      "plush-daisy": {
        score: 94,
        reason: "Raised daisy plush centers feel fresh and playful.",
      },
      "plush-palm": {
        score: 90,
        reason: "Palm tuft plush adds leafy summer texture.",
      },
      "plush-rabbit-flower-bow": {
        score: 86,
        reason: "Rabbit flower bow plush softens the arrangement.",
      },
    });
  } else if (isFall) {
    vibeTitle = "Warm Fall Hearth Edit";
    summary =
      "Curated for autumn warmth: khaki and brown basketweave with textured tuft waitlist styles.";
    appliedFilters.seasons = ["fall"];
    Object.assign(presetOrder, {
      "minimalist-basketweave": {
        score: 98,
        reason: "Khaki and Brown basketweave grids ground fall seating.",
      },
      "delmar-wave-tuft": {
        score: 82,
        reason: "Delmar wave tuft (waitlist) adds eclectic hearth texture.",
      },
      "tufted-geometric-type1": {
        score: 78,
        reason: "Boho tufted geometric (waitlist) pairs with woven neutrals.",
      },
    });
  } else if (isMinimal) {
    vibeTitle = "Calm Minimalist Neutral Edit";
    summary =
      "Curated for calm rooms: OffWhite, Khaki, and Gray basketweave grids with soft ivory plush accents.";
    appliedFilters.seasons = ["fall", "winter", "spring"] as SeasonSlug[];
    Object.assign(presetOrder, {
      "minimalist-basketweave": {
        score: 98,
        reason: "Quilted basketweave neutrals create a quiet modern base.",
      },
      "plush-daisy": {
        score: 86,
        reason: "Soft daisy plush adds gentle texture without loud pattern.",
      },
      "embroidered-floral-towel": {
        score: 80,
        reason: "Sage embroidery stays tonal against neutral sofas.",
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
        : `No exact covers matched "${query}". Try broadening your theme or stick with 18" inserts.`,
    vibeTitle: matchedCovers.length > 0 ? vibeTitle : "No Exact Match Found",
    matchedCoverSlugs: matchedCovers.map((c) => c.slug),
    matchReasons,
    appliedFilters,
    suggestedRefinements,
    covers: matchedCovers,
  };
}
