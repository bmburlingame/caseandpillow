import type {
  CoverProduct,
  InsertVariant,
  SeasonalCollection,
  SeasonSlug,
  StylistAppliedFilters,
  StylistMatchReason,
  StylistSearchRequest,
  StylistSearchResponse,
} from "@/lib/contracts";
import {
  listCovers,
  listInserts,
  listSeasonalCollections,
} from "@/lib/db/catalog";

export interface StylistCatalogSnapshot {
  covers: CoverProduct[];
  inserts: InsertVariant[];
  seasons: SeasonalCollection[];
}

const VALID_SEASONS = new Set<SeasonSlug>(["spring", "summer", "fall", "winter"]);
const LLM_TIMEOUT_MS = 8000;

const STOPWORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "below",
  "budget",
  "by",
  "can",
  "cover",
  "covers",
  "cushion",
  "cushions",
  "decor",
  "find",
  "fits",
  "for",
  "from",
  "give",
  "good",
  "have",
  "home",
  "i",
  "ideas",
  "in",
  "inch",
  "inches",
  "insert",
  "inserts",
  "into",
  "is",
  "it",
  "less",
  "like",
  "living",
  "long",
  "look",
  "looking",
  "looks",
  "lumbar",
  "make",
  "match",
  "max",
  "me",
  "my",
  "need",
  "of",
  "on",
  "only",
  "or",
  "our",
  "pillow",
  "pillows",
  "please",
  "rectangular",
  "rectangle",
  "room",
  "search",
  "set",
  "show",
  "size",
  "sizes",
  "sofa",
  "some",
  "something",
  "spring",
  "square",
  "stock",
  "style",
  "styles",
  "styling",
  "summer",
  "than",
  "that",
  "the",
  "theme",
  "themed",
  "things",
  "this",
  "throw",
  "to",
  "under",
  "vibe",
  "vibes",
  "want",
  "winter",
  "fall",
  "autumn",
  "with",
  "would",
  "14",
  "18",
  "20",
  "22",
  "14x22",
  "18x18",
  "20x20",
]);

interface ThemeProfile {
  id: string;
  vibeTitle: string;
  summary: string;
  triggers: string[];
  seasons: SeasonSlug[];
  slugWeights: Record<string, { weight: number; reason: string }>;
  materialHints: string[];
  colorHints: string[];
  refinements: string[];
}

const THEME_PROFILES: ThemeProfile[] = [
  {
    id: "christmas",
    vibeTitle: "Festive Holiday Edit",
    summary:
      "Curated for a Christmas theme: deep evergreen moss velvet, snow-soft winter ivory bouclé, warm hearth terracotta-red accents, and golden candlelight sheen.",
    triggers: [
      "christmas",
      "xmas",
      "holiday",
      "holidays",
      "festive",
      "yuletide",
      "noel",
      "santa",
      "holly",
      "mistletoe",
      "evergreen",
      "reindeer",
      "gingerbread",
      "december",
      "tree",
    ],
    seasons: ["winter", "fall"],
    slugWeights: {
      "forest-moss-velvet": {
        weight: 64,
        reason:
          "Deep woodland evergreen velvet brings timeless holiday richness.",
      },
      "alpine-ivory-boucle": {
        weight: 58,
        reason:
          "Snow-white chunky winter bouclé evokes frosted holiday mornings.",
      },
      "sunbaked-terracotta-linen": {
        weight: 52,
        reason:
          "Warm hearth terracotta delivers a refined editorial take on holiday red.",
      },
      "canyon-boucle-lumbar": {
        weight: 50,
        reason:
          "Rust-terracotta looped bouclé anchors the sofa with festive warmth.",
      },
      "spiced-ochre-velvet": {
        weight: 44,
        reason:
          "Matte golden-ochre velvet catches tree lights and warm candlelight.",
      },
      "espresso-ribbed-corduroy": {
        weight: 34,
        reason:
          "Dark-roast ribbed corduroy adds fireside cocoa-cabin depth.",
      },
    },
    materialHints: ["velvet", "boucle", "corduroy"],
    colorHints: ["moss", "ivory", "terracotta", "rust", "ochre"],
    refinements: [
      'Christmas theme 20" × 20"',
      "Festive plush velvet & bouclé",
      "Cozy winter cabin",
      "Warm neutrals instead",
    ],
  },
  {
    id: "summer",
    vibeTitle: "Sunlit Summer Edit",
    summary:
      "Curated for summer vibes: breezy chambray ticking stripes, sun-warmed Mediterranean terracotta linen, crisp Portuguese matelassé, and airy organic cotton.",
    triggers: [
      "summer",
      "beach",
      "coastal",
      "seaside",
      "nautical",
      "ocean",
      "vacation",
      "tropical",
      "mediterranean",
      "sunlit",
      "sunny",
      "breezy",
      "bright",
      "airy",
      "poolside",
      "lakehouse",
      "lake house",
      "hamptons",
    ],
    seasons: ["summer"],
    slugWeights: {
      "coastal-stripe-linen": {
        weight: 64,
        reason:
          "Yarn-dyed chambray and ivory ticking stripes bring breezy coastal polish.",
      },
      "sunbaked-terracotta-linen": {
        weight: 56,
        reason:
          "Sun-warmed terracotta flax channels effortless Mediterranean warmth.",
      },
      "ivory-matelasse-weave": {
        weight: 52,
        reason:
          "Crisp architectural cotton matelassé keeps bright rooms cool and airy.",
      },
      "oatmeal-slub-cotton": {
        weight: 44,
        reason:
          "Breathable organic slub cotton layers cleanly as a sunlit neutral base.",
      },
      "blush-clay-gauze": {
        weight: 34,
        reason:
          "Airy four-ply cotton gauze adds soft sun-washed warmth.",
      },
    },
    materialHints: ["linen", "cotton", "matelasse", "gauze"],
    colorHints: ["chambray", "ivory", "terracotta", "oatmeal"],
    refinements: [
      "Coastal chambray & ivory",
      "Breathable summer linen",
      'Summer vibes 14" × 22" lumbar',
      "Spring botanical refresh",
    ],
  },
  {
    id: "spring",
    vibeTitle: "Fresh Spring Atelier Edit",
    summary:
      "Curated for a fresh spring mood: botanical sage Belgian linen, cloud-soft blush-clay cotton gauze, and sunlit organic oatmeal weaves.",
    triggers: [
      "spring",
      "garden",
      "botanical",
      "pastel",
      "easter",
      "floral",
      "fresh",
      "meadow",
      "bloom",
      "renewal",
      "refresh",
    ],
    seasons: ["spring"],
    slugWeights: {
      "meadow-washed-linen": {
        weight: 64,
        reason:
          "Stonewashed sage-olive Belgian flax brings fresh botanical calm.",
      },
      "blush-clay-gauze": {
        weight: 58,
        reason:
          "Airy double-weave cotton gauze adds delicate spring rose-clay warmth.",
      },
      "oatmeal-slub-cotton": {
        weight: 54,
        reason:
          "Light organic slub cotton brightens winter sofas with sunlit ease.",
      },
      "ivory-matelasse-weave": {
        weight: 36,
        reason:
          "Crisp warm-ivory cotton texture pairs effortlessly with sage and clay.",
      },
    },
    materialHints: ["linen", "cotton", "gauze"],
    colorHints: ["sage", "oatmeal", "clay", "blush"],
    refinements: [
      'Spring covers 18" × 18"',
      "Breathable Belgian linen",
      "Minimalist neutrals",
      "Summer vibes",
    ],
  },
  {
    id: "fall",
    vibeTitle: "Warm Fall Hearth Edit",
    summary:
      "Curated for autumn warmth: brushed olive herringbone wool, matte spiced-ochre velvet, sculptural rust-terracotta bouclé, and dark-roast corduroy.",
    triggers: [
      "fall",
      "autumn",
      "thanksgiving",
      "harvest",
      "pumpkin",
      "spice",
      "spiced",
      "foliage",
      "october",
      "november",
      "crisp",
      "hearth",
    ],
    seasons: ["fall"],
    slugWeights: {
      "olive-herringbone-wool": {
        weight: 62,
        reason:
          "Brushed wool-blend chevron adds tailored autumn warmth and heritage.",
      },
      "spiced-ochre-velvet": {
        weight: 60,
        reason:
          "Warm amber-ochre cotton velvet glows in late-afternoon autumn light.",
      },
      "canyon-boucle-lumbar": {
        weight: 56,
        reason:
          "Rust-terracotta looped bouclé delivers sculptural harvest texture.",
      },
      "espresso-ribbed-corduroy": {
        weight: 44,
        reason:
          "Wide-wale espresso corduroy grounds earthy fall sofa pairings.",
      },
      "sunbaked-terracotta-linen": {
        weight: 38,
        reason:
          "Sunbaked terracotta flax bridges late summer into autumn palettes.",
      },
    },
    materialHints: ["wool", "velvet", "boucle", "corduroy"],
    colorHints: ["olive", "ochre", "rust", "terracotta", "espresso"],
    refinements: [
      'Cozy fall 20" × 20"',
      "Fall velvet & wool",
      'Fall 14" × 22" lumbar',
      "Christmas theme",
    ],
  },
  {
    id: "winter",
    vibeTitle: "Winter Sanctuary Edit",
    summary:
      "Curated for cozy winter comfort: snow-soft chunky ivory bouclé, deep woodland moss velvet, wide-wale espresso corduroy, and brushed herringbone wool.",
    triggers: [
      "winter",
      "hygge",
      "snow",
      "snowy",
      "lodge",
      "cabin",
      "fireside",
      "fireplace",
      "chalet",
      "alpine",
      "cold",
      "snug",
      "cozy",
      "cosy",
      "comfy",
    ],
    seasons: ["winter"],
    slugWeights: {
      "alpine-ivory-boucle": {
        weight: 62,
        reason:
          "Chunky snow-ivory bouclé wraps the room in tactile winter warmth.",
      },
      "forest-moss-velvet": {
        weight: 58,
        reason:
          "Plush 420gsm deep-moss velvet grounds winter living spaces.",
      },
      "espresso-ribbed-corduroy": {
        weight: 54,
        reason:
          "Wide-wale espresso corduroy brings fireside cabin rhythm and warmth.",
      },
      "olive-herringbone-wool": {
        weight: 46,
        reason:
          "Brushed merino-blend wool adds tailored cold-weather softness.",
      },
      "canyon-boucle-lumbar": {
        weight: 38,
        reason:
          "Dimensional looped rust bouclé warms neutral winter seating.",
      },
    },
    materialHints: ["boucle", "velvet", "corduroy", "wool"],
    colorHints: ["ivory", "moss", "espresso", "olive"],
    refinements: [
      'Cozy winter 20" × 20"',
      "Christmas theme",
      "Plush velvet & bouclé",
      'Cozy 14" × 22" lumbar',
    ],
  },
  {
    id: "minimalist",
    vibeTitle: "Calm Minimalist Neutral Edit",
    summary:
      "Curated for serene minimalist interiors: tonal warm ivory matelassé, organic oatmeal slub cotton, chunky winter-ivory bouclé, and relaxed washed flax.",
    triggers: [
      "minimalist",
      "minimal",
      "neutral",
      "neutrals",
      "calm",
      "japandi",
      "scandi",
      "scandinavian",
      "organic",
      "quiet luxury",
      "monochrome",
      "spa",
      "serene",
      "modern",
      "clean",
      "simple",
      "timeless",
    ],
    seasons: ["spring", "summer", "winter"],
    slugWeights: {
      "oatmeal-slub-cotton": {
        weight: 64,
        reason:
          "Artisanal warm oatmeal cotton creates an effortless neutral foundation.",
      },
      "ivory-matelasse-weave": {
        weight: 60,
        reason:
          "Architectural ivory matelassé adds subtle texture without visual noise.",
      },
      "alpine-ivory-boucle": {
        weight: 56,
        reason:
          "Chunky winter-ivory bouclé brings tactile Japandi calm.",
      },
      "meadow-washed-linen": {
        weight: 38,
        reason:
          "Garment-washed Belgian flax softens clean-lined modern sofas.",
      },
    },
    materialHints: ["cotton", "matelasse", "boucle", "linen"],
    colorHints: ["ivory", "oatmeal", "flax"],
    refinements: [
      'Minimalist neutrals 20" × 20"',
      "Textured ivory bouclé & matelassé",
      "Breathable linen & cotton",
      "Add warm terracotta accent",
    ],
  },
  {
    id: "moody",
    vibeTitle: "Rich Moody Lounge Edit",
    summary:
      "Curated for moody, atmospheric rooms: deep woodland moss velvet, dark-roast espresso corduroy, burnished ochre velvet, and muted olive wool.",
    triggers: [
      "moody",
      "dramatic",
      "dark",
      "rich",
      "jewel",
      "lounge",
      "library",
      "bold",
      "luxe",
      "luxury",
      "elegant",
      "sophisticated",
      "den",
      "evening",
    ],
    seasons: ["winter", "fall"],
    slugWeights: {
      "forest-moss-velvet": {
        weight: 64,
        reason:
          "Deep-pile woodland moss velvet delivers dramatic jewel-toned depth.",
      },
      "espresso-ribbed-corduroy": {
        weight: 58,
        reason:
          "Dark espresso wide-wale corduroy anchors intimate evening seating.",
      },
      "spiced-ochre-velvet": {
        weight: 52,
        reason:
          "Matte spiced-ochre velvet adds warm golden contrast in low light.",
      },
      "olive-herringbone-wool": {
        weight: 46,
        reason:
          "Muted olive herringbone wool brings tailored library structure.",
      },
    },
    materialHints: ["velvet", "corduroy", "wool"],
    colorHints: ["moss", "espresso", "ochre", "olive"],
    refinements: [
      "Plush velvet covers",
      'Moody lounge 20" × 20"',
      "Add ivory bouclé contrast",
      'Moody 14" × 22" lumbar',
    ],
  },
  {
    id: "earthy",
    vibeTitle: "Sun-Warmed Earth & Terracotta Edit",
    summary:
      "Curated for warm earthy interiors: sunbaked terracotta linen, sculptural rust canyon bouclé, soft blush-clay gauze, and golden spiced ochre velvet.",
    triggers: [
      "earthy",
      "earth",
      "desert",
      "boho",
      "bohemian",
      "southwest",
      "southwestern",
      "canyon",
      "adobe",
      "warm tones",
      "warm palette",
      "warm",
    ],
    seasons: ["fall", "summer"],
    slugWeights: {
      "sunbaked-terracotta-linen": {
        weight: 62,
        reason:
          "Heavyweight sunbaked terracotta flax leads a warm desert palette.",
      },
      "canyon-boucle-lumbar": {
        weight: 58,
        reason:
          "Rust-terracotta looped bouclé adds sculptural canyon dimension.",
      },
      "blush-clay-gauze": {
        weight: 50,
        reason:
          "Soft terracotta-rose gauze lightens warm earthy pairings.",
      },
      "spiced-ochre-velvet": {
        weight: 46,
        reason:
          "Golden spiced-ochre velvet complements natural clay and warm oak.",
      },
      "oatmeal-slub-cotton": {
        weight: 34,
        reason:
          "Warm oatmeal cotton balances rich terracotta and rust tones.",
      },
    },
    materialHints: ["linen", "boucle", "gauze", "velvet"],
    colorHints: ["terracotta", "rust", "clay", "ochre"],
    refinements: [
      'Earthy 14" × 22" lumbar',
      "Breathable terracotta linen",
      "Add neutral oatmeal base",
      "Under $60 earthy picks",
    ],
  },
];

interface ColorGroup {
  label: string;
  queryTerms: string[];
  catalogTerms: string[];
}

const COLOR_GROUPS: ColorGroup[] = [
  {
    label: "Green / Sage / Moss",
    queryTerms: [
      "green",
      "sage",
      "olive",
      "emerald",
      "pine",
      "moss",
      "forest",
      "woodland",
      "evergreen",
      "hunter",
      "leaf",
    ],
    catalogTerms: ["sage", "olive", "moss", "pine", "forest", "meadow"],
  },
  {
    label: "Terracotta / Rust / Red",
    queryTerms: [
      "red",
      "rust",
      "terracotta",
      "terra cotta",
      "clay",
      "canyon",
      "crimson",
      "burgundy",
      "scarlet",
      "brick",
      "berry",
      "burnt orange",
      "orange",
    ],
    catalogTerms: ["terracotta", "rust", "clay", "canyon"],
  },
  {
    label: "Blue / Chambray",
    queryTerms: [
      "blue",
      "chambray",
      "navy",
      "denim",
      "sky",
      "stripe",
      "striped",
      "stripes",
      "coastal blue",
    ],
    catalogTerms: ["chambray", "stripe", "coastal"],
  },
  {
    label: "Gold / Ochre / Mustard",
    queryTerms: [
      "yellow",
      "gold",
      "golden",
      "ochre",
      "mustard",
      "amber",
      "honey",
      "saffron",
    ],
    catalogTerms: ["ochre", "amber"],
  },
  {
    label: "Brown / Espresso",
    queryTerms: [
      "brown",
      "chocolate",
      "espresso",
      "cocoa",
      "walnut",
      "chestnut",
      "mocha",
      "roast",
      "dark brown",
    ],
    catalogTerms: ["espresso", "roast"],
  },
  {
    label: "Blush / Pink",
    queryTerms: ["pink", "blush", "rose", "petal", "coral", "mauve"],
    catalogTerms: ["blush", "clay", "rose"],
  },
  {
    label: "Ivory / Cream / Oatmeal",
    queryTerms: [
      "white",
      "cream",
      "ivory",
      "oatmeal",
      "flax",
      "beige",
      "ecru",
      "off-white",
      "off white",
      "sand",
      "alabaster",
      "snow",
    ],
    catalogTerms: ["ivory", "oatmeal", "flax"],
  },
];

interface MaterialGroup {
  label: string;
  queryTerms: string[];
  catalogTerms: string[];
}

const MATERIAL_GROUPS: MaterialGroup[] = [
  {
    label: "Linen",
    queryTerms: ["linen", "flax"],
    catalogTerms: ["linen", "flax"],
  },
  {
    label: "Cotton",
    queryTerms: ["cotton", "slub"],
    catalogTerms: ["cotton", "slub"],
  },
  {
    label: "Velvet",
    queryTerms: ["velvet", "plush", "pile"],
    catalogTerms: ["velvet"],
  },
  {
    label: "Wool",
    queryTerms: ["wool", "merino", "herringbone", "chevron", "tweed"],
    catalogTerms: ["wool", "herringbone", "merino"],
  },
  {
    label: "Bouclé",
    queryTerms: [
      "boucle",
      "bouclé",
      "chunky",
      "nubby",
      "looped",
      "sherpa",
      "teddy",
      "fuzzy",
    ],
    catalogTerms: ["bouclé", "boucle"],
  },
  {
    label: "Corduroy",
    queryTerms: ["corduroy", "ribbed", "wale"],
    catalogTerms: ["corduroy", "ribbed"],
  },
  {
    label: "Cotton Gauze",
    queryTerms: ["gauze", "crinkle", "flange"],
    catalogTerms: ["gauze"],
  },
  {
    label: "Cotton Matelassé",
    queryTerms: ["matelasse", "matelassé", "jacquard", "quilted", "diamond"],
    catalogTerms: ["matelassé", "matelasse", "jacquard"],
  },
];

const IMPOSSIBLE_FABRIC_TERMS = [
  "silk",
  "satin",
  "leather",
  "faux fur",
  "fur",
  "sequin",
  "sequins",
  "vinyl",
  "plastic",
  "nylon",
  "neon",
  "purple",
  "violet",
  "magenta",
  "hot pink",
  "lime green",
];

interface ParsedConstraints {
  normalized: string;
  tokens: string[];
  explicitInsertIds: string[];
  effectiveInsertIds: string[];
  maxPriceCents?: number;
  inStockOnly: boolean;
  washableIntent: boolean;
  cozyTextureIntent: boolean;
  lightweightTextureIntent: boolean;
  explicitSeasons: SeasonSlug[];
  matchedThemes: ThemeProfile[];
  matchedColors: ColorGroup[];
  matchedMaterials: MaterialGroup[];
  unsupportedTerms: string[];
}

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[\u2018\u2019\u201C\u201D]/g, "'")
    .replace(/×/g, "x")
    .replace(/\s+/g, " ")
    .trim();
}

function hasPhrase(haystack: string, phrase: string): boolean {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:$|[^a-z0-9])`, "i");
  return re.test(haystack);
}

function extractMaxPriceCents(normalized: string): number | undefined {
  const patterns = [
    /(?:under|below|less than|max|maximum|up to|<=|at most)\s*\$?\s*(\d{1,3}(?:\.\d{1,2})?)/i,
    /\$?\s*(\d{1,3}(?:\.\d{1,2})?)\s*(?:or less|and under|max|budget)/i,
  ];
  for (const pattern of patterns) {
    const match = normalized.match(pattern);
    if (match?.[1]) {
      const dollars = Number.parseFloat(match[1]);
      if (Number.isFinite(dollars) && dollars > 0 && dollars <= 1000) {
        return Math.round(dollars * 100);
      }
    }
  }
  if (hasPhrase(normalized, "under fifty")) return 5000;
  if (hasPhrase(normalized, "under sixty")) return 6000;
  if (
    hasPhrase(normalized, "budget") ||
    hasPhrase(normalized, "affordable") ||
    hasPhrase(normalized, "inexpensive") ||
    hasPhrase(normalized, "cheap")
  ) {
    return 5500;
  }
  return undefined;
}

function extractInsertIds(
  normalized: string,
  inserts: InsertVariant[]
): string[] {
  const matched = new Set<string>();

  const asks18 =
    /\b18\s*(?:["']?\s*(?:x|by)\s*18["']?|inch|in\b)/i.test(normalized) ||
    hasPhrase(normalized, "classic square") ||
    /(?:^|\s)18["']?(?:\s|$)/.test(normalized);
  const asks20 =
    /\b20\s*(?:["']?\s*(?:x|by)\s*20["']?|inch|in\b)/i.test(normalized) ||
    hasPhrase(normalized, "generous square") ||
    hasPhrase(normalized, "large square") ||
    /(?:^|\s)20["']?(?:\s|$)/.test(normalized);
  const asksLumbar =
    hasPhrase(normalized, "lumbar") ||
    hasPhrase(normalized, "rectangular") ||
    hasPhrase(normalized, "rectangle") ||
    hasPhrase(normalized, "bolster") ||
    hasPhrase(normalized, "long") ||
    /\b14\s*["']?\s*(?:x|by)\s*22\b/i.test(normalized) ||
    /\b22\s*["']?\s*(?:x|by)\s*14\b/i.test(normalized);
  const asksSquareOnly =
    !asks18 && !asks20 && hasPhrase(normalized, "square");

  for (const ins of inserts) {
    if (asks18 && ins.widthInches === 18 && ins.heightInches === 18) {
      matched.add(ins.id);
    }
    if (asks20 && ins.widthInches === 20 && ins.heightInches === 20) {
      matched.add(ins.id);
    }
    if (asksLumbar && ins.shape === "lumbar") {
      matched.add(ins.id);
    }
    if (asksSquareOnly && ins.shape === "square") {
      matched.add(ins.id);
    }
  }

  return Array.from(matched);
}

function parseQueryConstraints(
  request: StylistSearchRequest,
  inserts: InsertVariant[]
): ParsedConstraints {
  const normalized = normalizeText(request.query);
  const tokens = normalized
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOPWORDS.has(t));

  const explicitInsertIds = extractInsertIds(normalized, inserts);
  const validCurrentInsert =
    request.currentInsertVariantId &&
    inserts.some((ins) => ins.id === request.currentInsertVariantId)
      ? request.currentInsertVariantId
      : undefined;

  const effectiveInsertIds =
    explicitInsertIds.length > 0
      ? explicitInsertIds
      : validCurrentInsert
      ? [validCurrentInsert]
      : [];

  const maxPriceCents = extractMaxPriceCents(normalized);
  const inStockOnly =
    hasPhrase(normalized, "in stock") ||
    hasPhrase(normalized, "available now") ||
    hasPhrase(normalized, "ready to ship");

  const washableIntent =
    hasPhrase(normalized, "washable") ||
    hasPhrase(normalized, "machine wash") ||
    hasPhrase(normalized, "easy care") ||
    hasPhrase(normalized, "kid friendly") ||
    hasPhrase(normalized, "pet friendly");

  const cozyTextureIntent = [
    "cozy",
    "cosy",
    "plush",
    "soft",
    "chunky",
    "heavy",
    "heavyweight",
    "tactile",
    "warm",
    "snug",
    "textured",
  ].some((w) => hasPhrase(normalized, w));

  const lightweightTextureIntent = [
    "lightweight",
    "breathable",
    "crisp",
    "cool",
    "airy",
    "breezy",
    "light",
    "thin",
  ].some((w) => hasPhrase(normalized, w));

  const explicitSeasons: SeasonSlug[] = [];
  for (const s of ["spring", "summer", "fall", "winter"] as SeasonSlug[]) {
    if (hasPhrase(normalized, s) || (s === "fall" && hasPhrase(normalized, "autumn"))) {
      explicitSeasons.push(s);
    }
  }

  const matchedThemes = THEME_PROFILES.filter((profile) =>
    profile.triggers.some((t) => hasPhrase(normalized, t))
  );

  const matchedColors = COLOR_GROUPS.filter((group) =>
    group.queryTerms.some((term) => hasPhrase(normalized, term))
  );

  const matchedMaterials = MATERIAL_GROUPS.filter((group) =>
    group.queryTerms.some((term) => hasPhrase(normalized, term))
  );

  const unsupportedTerms = IMPOSSIBLE_FABRIC_TERMS.filter((term) =>
    hasPhrase(normalized, term)
  );

  return {
    normalized,
    tokens,
    explicitInsertIds,
    effectiveInsertIds,
    maxPriceCents,
    inStockOnly,
    washableIntent,
    cozyTextureIntent,
    lightweightTextureIntent,
    explicitSeasons,
    matchedThemes,
    matchedColors,
    matchedMaterials,
    unsupportedTerms,
  };
}

function coverFitsAnyInsert(cover: CoverProduct, insertIds: string[]): boolean {
  if (insertIds.length === 0) return true;
  return cover.variants.some((v) =>
    v.compatibleInsertVariantIds.some((id) => insertIds.includes(id))
  );
}

function coverMatchesPrice(cover: CoverProduct, maxPriceCents?: number): boolean {
  if (maxPriceCents === undefined) return true;
  return cover.variants.some((v) => v.priceCents <= maxPriceCents);
}

function formatPriceDollars(cents: number): string {
  const dollars = cents / 100;
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`;
}

function buildDynamicReason(
  cover: CoverProduct,
  parsed: ParsedConstraints,
  insertsById: Map<string, InsertVariant>,
  themeReason?: string
): string {
  const parts: string[] = [];

  if (themeReason) {
    parts.push(themeReason);
  } else {
    const colorNames = cover.variants.map((v) => v.colorName).join(" & ");
    if (parsed.matchedMaterials.length > 0 && parsed.matchedColors.length > 0) {
      parts.push(
        `${cover.material} in ${colorNames} matches your texture and palette cue.`
      );
    } else if (parsed.matchedMaterials.length > 0) {
      parts.push(
        `Crafted in ${cover.material.toLowerCase()} with ${cover.subtitle.toLowerCase()}.`
      );
    } else if (parsed.matchedColors.length > 0) {
      parts.push(
        `${colorNames} colorway delivers the palette tone you asked for.`
      );
    } else if (parsed.washableIntent) {
      parts.push(
        `Easy-care ${cover.material.toLowerCase()} — machine washable for everyday living.`
      );
    } else if (parsed.effectiveInsertIds.length > 0) {
      const labels = parsed.effectiveInsertIds
        .map((id) => insertsById.get(id)?.sizeLabel)
        .filter(Boolean)
        .join(" / ");
      parts.push(
        `Fit-verified for ${labels || "your insert size"} in ${cover.material.toLowerCase()}.`
      );
    } else if (parsed.maxPriceCents !== undefined) {
      parts.push(
        `${cover.material} at ${formatPriceDollars(cover.minPriceCents)} — well within your budget.`
      );
    } else {
      parts.push(cover.subtitle + ".");
    }
  }

  if (
    parsed.explicitInsertIds.length > 0 &&
    themeReason &&
    !/\blumbar\b|\b20\b|\b18\b|\b14\b/i.test(themeReason)
  ) {
    const labels = parsed.explicitInsertIds
      .map((id) => insertsById.get(id)?.sizeLabel)
      .filter(Boolean)
      .join(" / ");
    if (labels) {
      parts.push(`Fits ${labels}.`);
    }
  }

  return parts.join(" ");
}

export function runSemanticStylist(
  request: StylistSearchRequest,
  catalog: StylistCatalogSnapshot
): StylistSearchResponse {
  const query = request.query.trim();
  const activeCovers = catalog.covers.filter((c) => c.isActive);
  const insertsById = new Map(catalog.inserts.map((i) => [i.id, i]));
  const parsed = parseQueryConstraints(request, catalog.inserts);

  const appliedFilters: StylistAppliedFilters = {};
  if (parsed.effectiveInsertIds.length > 0) {
    appliedFilters.insertVariantIds = parsed.effectiveInsertIds;
  }
  if (parsed.maxPriceCents !== undefined) {
    appliedFilters.maxPriceCents = parsed.maxPriceCents;
  }
  if (parsed.matchedColors.length > 0) {
    appliedFilters.colors = parsed.matchedColors.map((c) => c.label);
  }
  if (parsed.matchedMaterials.length > 0) {
    appliedFilters.materials = parsed.matchedMaterials.map((m) => m.label);
  }

  const inferredSeasons = new Set<SeasonSlug>(parsed.explicitSeasons);
  if (inferredSeasons.size === 0 && parsed.matchedThemes.length > 0) {
    for (const s of parsed.matchedThemes[0].seasons) {
      inferredSeasons.add(s);
    }
  }
  if (inferredSeasons.size > 0) {
    appliedFilters.seasons = Array.from(inferredSeasons);
  }

  // Step 1: Hard constraints (explicit fit rules, budget cap, stock)
  let candidates = activeCovers.filter((cover) => {
    if (!coverFitsAnyInsert(cover, parsed.effectiveInsertIds)) return false;
    if (!coverMatchesPrice(cover, parsed.maxPriceCents)) return false;
    if (parsed.inStockOnly && cover.availability === "out_of_stock") return false;
    return true;
  });

  // If the user explicitly asked for materials/colors we simply do not carry (e.g., "neon purple silk")
  // and didn't match any real theme/color/material/season/size, return an honest 0-match response.
  const hasRealSemanticSignal =
    parsed.matchedThemes.length > 0 ||
    parsed.matchedColors.length > 0 ||
    parsed.matchedMaterials.length > 0 ||
    parsed.explicitSeasons.length > 0 ||
    parsed.washableIntent ||
    parsed.cozyTextureIntent ||
    parsed.lightweightTextureIntent;

  const hasHardConstraint =
    parsed.explicitInsertIds.length > 0 ||
    parsed.maxPriceCents !== undefined ||
    parsed.inStockOnly;

  if (parsed.unsupportedTerms.length > 0 && !hasRealSemanticSignal) {
    candidates = [];
  }

  // Step 2: Score every surviving candidate
  const scored: Array<{
    cover: CoverProduct;
    score: number;
    themeReason?: string;
    matchedMaterial: boolean;
    matchedColor: boolean;
  }> = [];

  for (const cover of candidates) {
    const searchableText = normalizeText(
      [
        cover.name,
        cover.subtitle,
        cover.description,
        cover.material,
        cover.season,
        cover.careInstructions,
        ...cover.variants.map((v) => `${v.colorName} ${v.material}`),
      ].join(" ")
    );

    let score = 0;
    let bestThemeWeight = 0;
    let bestThemeReason: string | undefined;

    for (const theme of parsed.matchedThemes) {
      const entry = theme.slugWeights[cover.slug];
      if (entry) {
        score += entry.weight;
        if (entry.weight > bestThemeWeight) {
          bestThemeWeight = entry.weight;
          bestThemeReason = entry.reason;
        }
      } else {
        // Dynamic fallback for future DB products not listed in static slugWeights:
        // require a color hint match (or both season + material match for seasonal themes)
        const hasColorHit = theme.colorHints.some((c) =>
          searchableText.includes(c)
        );
        const hasMaterialHit = theme.materialHints.some((m) =>
          searchableText.includes(m)
        );
        if (hasColorHit && hasMaterialHit) {
          score += 24;
        } else if (hasColorHit && theme.seasons.includes(cover.season)) {
          score += 22;
        } else if (
          theme.id !== "minimalist" &&
          theme.seasons.includes(cover.season) &&
          hasMaterialHit
        ) {
          score += 18;
        }
      }
    }

    // Explicit season match
    if (parsed.explicitSeasons.includes(cover.season)) {
      score += 26;
    }

    // Color group matches
    let matchedColor = false;
    for (const colorGroup of parsed.matchedColors) {
      const hit = colorGroup.catalogTerms.some((term) =>
        searchableText.includes(term)
      );
      if (hit) {
        score += 36;
        matchedColor = true;
      }
    }

    // Material group matches
    let matchedMaterial = false;
    for (const matGroup of parsed.matchedMaterials) {
      const hit = matGroup.catalogTerms.some((term) =>
        searchableText.includes(term)
      );
      if (hit) {
        score += 38;
        matchedMaterial = true;
      }
    }

    // Tactile & care intents
    if (parsed.washableIntent) {
      if (searchableText.includes("machine wash")) {
        score += 30;
      } else {
        score -= 10;
      }
    }

    if (parsed.cozyTextureIntent && parsed.matchedThemes.length === 0) {
      if (
        ["velvet", "bouclé", "boucle", "wool", "corduroy"].some((m) =>
          searchableText.includes(m)
        )
      ) {
        score += 28;
      }
    }

    if (parsed.lightweightTextureIntent && parsed.matchedThemes.length === 0) {
      if (
        ["linen", "cotton", "gauze", "matelassé", "matelasse"].some((m) =>
          searchableText.includes(m)
        )
      ) {
        score += 28;
      }
    }

    // Direct token hits (catches exact product names, SKUs, custom DB additions; skip numeric tokens like "50")
    for (const token of parsed.tokens) {
      if (token.length < 3 || /^\d+$/.test(token)) continue;
      if (searchableText.includes(token)) {
        score += 14;
      }
    }

    // Gentle availability preference (don't hide low-stock items, just rank in-stock slightly higher on ties)
    if (score > 0 && cover.availability === "in_stock") {
      score += 2;
    }

    scored.push({
      cover,
      score,
      themeReason: bestThemeReason,
      matchedMaterial,
      matchedColor,
    });
  }

  // If the user explicitly named a fabric AND a color (e.g. "lumbar terracotta" or "green velvet"),
  // prefer covers matching those specific constraints strongly.
  let filteredScored = scored;
  if (
    parsed.matchedColors.length > 0 &&
    parsed.matchedThemes.length === 0
  ) {
    const colorMatches = filteredScored.filter((item) => item.matchedColor);
    if (colorMatches.length > 0) {
      filteredScored = colorMatches;
    }
  }
  if (
    parsed.matchedMaterials.length > 0 &&
    parsed.matchedThemes.length === 0
  ) {
    const matMatches = filteredScored.filter((item) => item.matchedMaterial);
    if (matMatches.length > 0) {
      filteredScored = matMatches;
    }
  }

  filteredScored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.cover.isFeatured !== b.cover.isFeatured) {
      return a.cover.isFeatured ? -1 : 1;
    }
    return a.cover.minPriceCents - b.cover.minPriceCents;
  });

  // Step 3: Decide curated subset
  let selected: typeof filteredScored = [];
  const topScore = filteredScored[0]?.score ?? 0;

  if (topScore >= 18) {
    // Keep only meaningfully relevant covers — never dump all 12 covers for a specific vibe!
    const threshold = Math.max(18, Math.floor(topScore * 0.45));
    selected = filteredScored.filter((item) => item.score >= threshold);

    // Cap curated thematic results cleanly so the storefront feels genuinely filtered
    const maxResults =
      parsed.matchedThemes.length > 0 &&
      parsed.explicitInsertIds.length === 0 &&
      parsed.maxPriceCents === undefined
        ? 5
        : 6;
    if (selected.length > maxResults) {
      selected = selected.slice(0, maxResults);
    }
  } else if (
    hasHardConstraint &&
    filteredScored.length > 0 &&
    parsed.unsupportedTerms.length === 0
  ) {
    // Pure hard-constraint query like "14x22 lumbar covers" or "under $50"
    selected = filteredScored.map((item, idx) => ({
      ...item,
      score: Math.max(60, 92 - idx * 5),
    }));
  } else if (topScore > 0) {
    selected = filteredScored.filter((item) => item.score >= topScore * 0.6).slice(0, 5);
  }

  // Step 4: Normalize scores to 0-100 and compose editorial summary + refinements
  const primaryTheme = parsed.matchedThemes[0];
  const insertLabels = parsed.effectiveInsertIds
    .map((id) => insertsById.get(id)?.sizeLabel)
    .filter((label): label is string => Boolean(label));

  if (selected.length === 0) {
    const reasonParts: string[] = [];
    if (parsed.maxPriceCents !== undefined) {
      reasonParts.push(`under ${formatPriceDollars(parsed.maxPriceCents)}`);
    }
    if (insertLabels.length > 0) {
      reasonParts.push(`fitting ${insertLabels.join(" or ")}`);
    }
    if (parsed.unsupportedTerms.length > 0) {
      reasonParts.push(`matching "${parsed.unsupportedTerms.join(", ")}"`);
    }

    const detail =
      reasonParts.length > 0
        ? `We don't have a cover ${reasonParts.join(" and ")} in our current natural-fiber collection.`
        : `We couldn't find an exact match for "${query}" in our current seasonal natural-fiber collection.`;

    return {
      query,
      mode: "semantic",
      vibeTitle: "No Exact Match Found",
      summary: `${detail} Try relaxing one constraint or explore one of the curated edits below.`,
      matchedCoverSlugs: [],
      matchReasons: [],
      appliedFilters,
      suggestedRefinements: [
        "Under $55 natural fiber covers",
        "Christmas theme",
        "Summer vibes",
        "Minimalist neutrals",
      ],
      covers: [],
    };
  }

  const maxRawScore = Math.max(...selected.map((s) => s.score), 1);
  const matchReasons: StylistMatchReason[] = selected.map((item) => ({
    coverSlug: item.cover.slug,
    reason: buildDynamicReason(
      item.cover,
      parsed,
      insertsById,
      item.themeReason
    ),
    score: Math.min(99, Math.max(62, Math.round((item.score / maxRawScore) * 98))),
  }));

  let vibeTitle: string;
  let summary: string;
  let suggestedRefinements: string[];

  if (primaryTheme) {
    vibeTitle = primaryTheme.vibeTitle;
    const qualifiers: string[] = [];
    if (insertLabels.length > 0) {
      qualifiers.push(`fit-verified for ${insertLabels.join(" & ")}`);
    }
    if (parsed.maxPriceCents !== undefined) {
      qualifiers.push(`priced under ${formatPriceDollars(parsed.maxPriceCents)}`);
    }
    summary =
      qualifiers.length > 0
        ? `${primaryTheme.summary} Filtered to styles ${qualifiers.join(" and ")}.`
        : primaryTheme.summary;
    suggestedRefinements = primaryTheme.refinements;
  } else if (parsed.matchedMaterials.length > 0 || parsed.matchedColors.length > 0) {
    const parts = [
      ...parsed.matchedColors.map((c) => c.label.split(" / ")[0]),
      ...parsed.matchedMaterials.map((m) => m.label),
    ];
    vibeTitle = `${parts.join(" & ")} Edit`;
    const highlightNames = selected
      .slice(0, 3)
      .map((s) => s.cover.name.replace(/ Cover$/i, ""))
      .join(", ");
    const sizeSuffix =
      insertLabels.length > 0 ? ` for ${insertLabels.join(" & ")} inserts` : "";
    const priceSuffix =
      parsed.maxPriceCents !== undefined
        ? ` under ${formatPriceDollars(parsed.maxPriceCents)}`
        : "";
    summary = `Filtered our natural-fiber catalog${sizeSuffix}${priceSuffix} to highlight ${highlightNames}.`;
    suggestedRefinements = [
      'Only 20" × 20" sizes',
      "Cozy winter textures",
      "Breathable summer linen",
      "Minimalist neutrals",
    ];
  } else if (insertLabels.length > 0) {
    vibeTitle = `${insertLabels.join(" & ")} Fit-Verified Edit`;
    summary = `Showing ${selected.length} seasonal cover ${
      selected.length === 1 ? "style" : "styles"
    } explicitly fit-verified for ${insertLabels.join(" & ")} inserts${
      parsed.maxPriceCents !== undefined
        ? ` under ${formatPriceDollars(parsed.maxPriceCents)}`
        : ""
    }.`;
    suggestedRefinements = [
      `Christmas theme ${insertLabels[0]}`,
      `Summer vibes ${insertLabels[0]}`,
      `Cozy winter ${insertLabels[0]}`,
      "Minimalist neutrals",
    ];
  } else if (parsed.maxPriceCents !== undefined) {
    vibeTitle = `Under ${formatPriceDollars(parsed.maxPriceCents)} Natural Fiber Edit`;
    summary = `Curated ${selected.length} natural-fiber cover ${
      selected.length === 1 ? "style" : "styles"
    } priced at or below ${formatPriceDollars(parsed.maxPriceCents)}.`;
    suggestedRefinements = [
      "Breathable linen & cotton",
      '18" × 18" covers',
      "Spring botanical refresh",
      "Summer vibes",
    ];
  } else {
    vibeTitle = "Curated Stylist Edit";
    const highlightNames = selected
      .slice(0, 3)
      .map((s) => s.cover.name.replace(/ Cover$/i, ""))
      .join(", ");
    summary = `Selected ${selected.length} cover ${
      selected.length === 1 ? "style" : "styles"
    } aligned with "${query}", led by ${highlightNames}.`;
    suggestedRefinements = [
      "Christmas theme",
      "Summer vibes",
      "Cozy fall cabin",
      "Minimalist neutrals",
    ];
  }

  return {
    query,
    mode: "semantic",
    summary,
    vibeTitle,
    matchedCoverSlugs: selected.map((s) => s.cover.slug),
    matchReasons,
    appliedFilters,
    suggestedRefinements: suggestedRefinements.slice(0, 4),
    covers: selected.map((s) => s.cover),
  };
}

interface RawLlmResponse {
  vibeTitle?: unknown;
  summary?: unknown;
  matches?: unknown;
  appliedFilters?: unknown;
  suggestedRefinements?: unknown;
}

function buildCompactCatalogContext(catalog: StylistCatalogSnapshot) {
  return {
    inserts: catalog.inserts
      .filter((i) => i.isActive)
      .map((i) => ({
        id: i.id,
        sizeLabel: i.sizeLabel,
        shape: i.shape,
        dimensions: `${i.widthInches}x${i.heightInches}`,
      })),
    seasons: catalog.seasons.map((s) => ({
      slug: s.slug,
      name: s.name,
      headline: s.headline,
    })),
    covers: catalog.covers
      .filter((c) => c.isActive)
      .map((c) => ({
        slug: c.slug,
        name: c.name,
        subtitle: c.subtitle,
        season: c.season,
        material: c.material,
        colors: c.variants.map((v) => v.colorName),
        minPriceCents: c.minPriceCents,
        maxPriceCents: c.maxPriceCents,
        availability: c.availability,
        compatibleInsertIds: c.compatibleInserts.map((ins) => ins.id),
        compatibleInsertSizes: c.compatibleInserts.map((ins) => ins.sizeLabel),
      })),
  };
}

function buildLlmSystemPrompt(): string {
  return [
    "You are the warm editorial interior stylist for Case & Pillow, a natural-fiber throw pillow cover storefront.",
    "Given a shopper's search prompt and the live product catalog JSON, filter the catalog down to ONLY the most relevant covers (typically 2 to 5 covers, ordered by relevance).",
    "Never invent or hallucinate cover slugs. Every coverSlug MUST come verbatim from catalog.covers[].slug.",
    "Strictly respect explicit insert size requests (18x18, 20x20, 14x22 lumbar) using compatibleInsertIds, and price caps using minPriceCents.",
    "For holiday/vibe queries like 'Christmas theme' or 'summer vibes', translate the mood into fitting textures and editorial palettes from the catalog.",
    "Return ONLY valid JSON with keys:",
    "{",
    '  "vibeTitle": "Short 2-5 word editorial title",',
    '  "summary": "Concise 1-2 sentence warm stylist explanation",',
    '  "matches": [{ "coverSlug": "exact-slug", "reason": "Brief 6-14 word styling note", "score": 95 }],',
    '  "appliedFilters": { "seasons": [], "insertVariantIds": [], "materials": [], "colors": [], "maxPriceCents": null },',
    '  "suggestedRefinements": ["2 to 4 short clickable follow-up prompts"]',
    "}",
  ].join("\n");
}

function extractJsonObject(text: string): RawLlmResponse | null {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() ?? trimmed;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as RawLlmResponse;
  } catch {
    return null;
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function callOpenAiStylist(
  request: StylistSearchRequest,
  catalog: StylistCatalogSnapshot
): Promise<RawLlmResponse | null> {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) return null;

  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
  const userMessage = JSON.stringify({
    query: request.query.trim(),
    currentInsertVariantId: request.currentInsertVariantId || null,
    catalog: buildCompactCatalogContext(catalog),
  });

  const res = await fetchWithTimeout(
    "https://api.openai.com/v1/chat/completions",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: buildLlmSystemPrompt() },
          { role: "user", content: userMessage },
        ],
      }),
    },
    LLM_TIMEOUT_MS
  );

  if (!res.ok) return null;
  const payload = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content;
  if (!content) return null;
  return extractJsonObject(content);
}

async function callAnthropicStylist(
  request: StylistSearchRequest,
  catalog: StylistCatalogSnapshot
): Promise<RawLlmResponse | null> {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) return null;

  const model =
    process.env.ANTHROPIC_MODEL?.trim() || "claude-3-5-haiku-latest";
  const userMessage = JSON.stringify({
    query: request.query.trim(),
    currentInsertVariantId: request.currentInsertVariantId || null,
    catalog: buildCompactCatalogContext(catalog),
  });

  const res = await fetchWithTimeout(
    "https://api.anthropic.com/v1/messages",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model,
        max_tokens: 900,
        temperature: 0.3,
        system: buildLlmSystemPrompt(),
        messages: [{ role: "user", content: userMessage }],
      }),
    },
    LLM_TIMEOUT_MS
  );

  if (!res.ok) return null;
  const payload = (await res.json()) as {
    content?: Array<{ type?: string; text?: string }>;
  };
  const textBlock = payload.content?.find((c) => c.type === "text")?.text;
  if (!textBlock) return null;
  return extractJsonObject(textBlock);
}

function hydrateValidatedLlmResponse(
  raw: RawLlmResponse,
  request: StylistSearchRequest,
  catalog: StylistCatalogSnapshot
): StylistSearchResponse | null {
  const coversBySlug = new Map(
    catalog.covers.filter((c) => c.isActive).map((c) => [c.slug, c])
  );
  const validInsertIds = new Set(
    catalog.inserts.filter((i) => i.isActive).map((i) => i.id)
  );
  const parsed = parseQueryConstraints(request, catalog.inserts);

  const rawMatches = Array.isArray(raw.matches) ? raw.matches : [];
  const seen = new Set<string>();
  const validatedReasons: StylistMatchReason[] = [];
  const hydratedCovers: CoverProduct[] = [];

  for (const item of rawMatches) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const slug = typeof rec.coverSlug === "string" ? rec.coverSlug.trim() : "";
    if (!slug || seen.has(slug)) continue;
    const cover = coversBySlug.get(slug);
    if (!cover) continue;

    // Enforce explicit fit rules & price cap so LLM can never violate hard constraints
    if (!coverFitsAnyInsert(cover, parsed.effectiveInsertIds)) continue;
    if (!coverMatchesPrice(cover, parsed.maxPriceCents)) continue;
    if (parsed.inStockOnly && cover.availability === "out_of_stock") continue;

    seen.add(slug);
    const reason =
      typeof rec.reason === "string" && rec.reason.trim().length > 0
        ? rec.reason.trim().slice(0, 180)
        : cover.subtitle;
    const rawScore = typeof rec.score === "number" ? rec.score : 85;
    const score = Math.min(100, Math.max(1, Math.round(rawScore)));

    validatedReasons.push({ coverSlug: slug, reason, score });
    hydratedCovers.push(cover);
  }

  const vibeTitle =
    typeof raw.vibeTitle === "string" && raw.vibeTitle.trim().length > 0
      ? raw.vibeTitle.trim().slice(0, 80)
      : "";
  const summary =
    typeof raw.summary === "string" && raw.summary.trim().length > 0
      ? raw.summary.trim().slice(0, 320)
      : "";

  if (!vibeTitle || !summary) return null;

  // If LLM returned 0 valid covers for a query that shouldn't be empty, reject and let semantic engine decide
  if (hydratedCovers.length === 0 && rawMatches.length > 0) {
    return null;
  }

  const appliedFilters: StylistAppliedFilters = {};
  if (raw.appliedFilters && typeof raw.appliedFilters === "object") {
    const af = raw.appliedFilters as Record<string, unknown>;
    if (Array.isArray(af.seasons)) {
      const seasons = af.seasons.filter(
        (s): s is SeasonSlug =>
          typeof s === "string" && VALID_SEASONS.has(s as SeasonSlug)
      );
      if (seasons.length > 0) appliedFilters.seasons = seasons;
    }
    if (Array.isArray(af.insertVariantIds)) {
      const ids = af.insertVariantIds.filter(
        (id): id is string => typeof id === "string" && validInsertIds.has(id)
      );
      if (ids.length > 0) appliedFilters.insertVariantIds = ids;
    }
    if (Array.isArray(af.materials)) {
      const mats = af.materials
        .filter((m): m is string => typeof m === "string" && m.trim().length > 0)
        .map((m) => m.trim())
        .slice(0, 4);
      if (mats.length > 0) appliedFilters.materials = mats;
    }
    if (Array.isArray(af.colors)) {
      const cols = af.colors
        .filter((c): c is string => typeof c === "string" && c.trim().length > 0)
        .map((c) => c.trim())
        .slice(0, 4);
      if (cols.length > 0) appliedFilters.colors = cols;
    }
    if (
      typeof af.maxPriceCents === "number" &&
      Number.isFinite(af.maxPriceCents) &&
      af.maxPriceCents > 0
    ) {
      appliedFilters.maxPriceCents = Math.round(af.maxPriceCents);
    }
  }

  if (parsed.effectiveInsertIds.length > 0 && !appliedFilters.insertVariantIds) {
    appliedFilters.insertVariantIds = parsed.effectiveInsertIds;
  }
  if (parsed.maxPriceCents !== undefined && !appliedFilters.maxPriceCents) {
    appliedFilters.maxPriceCents = parsed.maxPriceCents;
  }

  const suggestedRefinements = Array.isArray(raw.suggestedRefinements)
    ? raw.suggestedRefinements
        .filter((r): r is string => typeof r === "string" && r.trim().length > 0)
        .map((r) => r.trim().slice(0, 60))
        .slice(0, 4)
    : [];

  return {
    query: request.query.trim(),
    mode: "llm",
    summary,
    vibeTitle,
    matchedCoverSlugs: hydratedCovers.map((c) => c.slug),
    matchReasons: validatedReasons,
    appliedFilters,
    suggestedRefinements:
      suggestedRefinements.length >= 2
        ? suggestedRefinements
        : [
            "Christmas theme",
            "Summer vibes",
            "Minimalist neutrals",
            '14" × 22" lumbar covers',
          ],
    covers: hydratedCovers,
  };
}

export async function runStylistSearch(
  request: StylistSearchRequest,
  catalogOverride?: StylistCatalogSnapshot
): Promise<StylistSearchResponse> {
  const catalog: StylistCatalogSnapshot =
    catalogOverride ??
    (await (async () => {
      const [covers, inserts, seasons] = await Promise.all([
        listCovers({ includeOutOfStock: true }),
        listInserts(),
        listSeasonalCollections(),
      ]);
      return { covers, inserts, seasons };
    })());

  // Attempt optional live LLM path first when an API key is configured
  const hasOpenAi = Boolean(process.env.OPENAI_API_KEY?.trim());
  const hasAnthropic = Boolean(process.env.ANTHROPIC_API_KEY?.trim());

  if (hasOpenAi || hasAnthropic) {
    try {
      const raw = hasOpenAi
        ? await callOpenAiStylist(request, catalog)
        : await callAnthropicStylist(request, catalog);
      if (raw) {
        const validated = hydrateValidatedLlmResponse(raw, request, catalog);
        if (validated) {
          return validated;
        }
      }
    } catch (error) {
      console.warn(
        "[stylist-agent] External LLM call failed; falling back to built-in semantic stylist:",
        error instanceof Error ? error.message : String(error)
      );
    }
  }

  return runSemanticStylist(request, catalog);
}
