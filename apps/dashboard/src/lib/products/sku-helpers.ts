export interface ProductVariantDraft {
  id: string;
  name: string;
  sku: string;
  priceNaira: number;
  stock: number;
}

export interface CustomFieldDraft {
  id: string;
  name: string;
  value: string;
}

export interface VendorCategoryNode {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  description?: string;
  createdAt?: string;
}

export const PRESET_CATEGORIES: string[] = [];

export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
];

export const BOOKING_TIER_OPTIONS = [
  { id: "ALL", label: "All Subscription Tiers" },
  { id: "starter", label: "Solo Brand / Starter" },
  { id: "reseller", label: "Dropshipper / Reseller" },
  { id: "growth", label: "Growth Vendor" },
  { id: "pro", label: "Pro / Concierge" },
] as const;

export const PRESET_COLORS: Array<{ label: string; hex: string }> = [
  { label: "Black", hex: "#18181B" },
  { label: "White", hex: "#F9FAFB" },
  { label: "Navy", hex: "#1E3A8A" },
  { label: "Red", hex: "#DC2626" },
  { label: "Gold", hex: "#D4AF37" },
  { label: "Emerald", hex: "#059669" },
  { label: "Brown", hex: "#7C523E" },
  { label: "Beige", hex: "#E5D8C5" },
  { label: "Pink", hex: "#EC4899" },
  { label: "Grey", hex: "#6B7280" },
  { label: "Burgundy", hex: "#5B2333" },
  { label: "Blue", hex: "#2563EB" },
];

export const PRESET_SIZES = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "38",
  "39",
  "40",
  "41",
  "42",
  "43",
  "44",
  "45",
];

export function buildHierarchicalCategories<
  T extends { id: string; name: string; slug?: string; parentId: string | null },
>(categories: T[], searchQuery = ""): Array<{ cat: T; depth: number }> {
  const q = searchQuery.trim().toLowerCase();
  const out: Array<{ cat: T; depth: number }> = [];
  const byParent = new Map<string | null, T[]>();

  for (const c of categories) {
    const key =
      c.parentId && categories.some((p) => p.id === c.parentId)
        ? c.parentId
        : null;
    const list = byParent.get(key) ?? [];
    list.push(c);
    byParent.set(key, list);
  }

  const visit = (parent: string | null, depth: number) => {
    const children = (byParent.get(parent) ?? []).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    for (const child of children) {
      if (
        !q ||
        child.name.toLowerCase().includes(q) ||
        (child.slug || "").toLowerCase().includes(q)
      ) {
        out.push({ cat: child, depth });
      }
      visit(child.id, depth + 1);
    }
  };

  visit(null, 0);
  return out;
}

export function resolveStructuredSkuPrefix(
  name: string,
  category?: string,
): string {
  const n = (name || "").toUpperCase();
  const c = (category || "").toUpperCase();
  const combined = `${n} ${c}`;

  if (/\b(BAG|TOTE|HANDBAG|PURSE|BACKPACK|CLUTCH|WALLET|POUCH)\b/.test(n))
    return "BAG";
  if (
    /\b(HEEL|SHOE|BOOT|SNEAKER|SLIDE|SANDAL|LOAFER|MULE|SLIPPER|FOOTWEAR)\b/.test(
      n,
    )
  )
    return "SHOE";
  if (/\b(FLASK|BOTTLE|TUMBLER|MUG|THERMOS)\b/.test(n)) return "FLASK";
  if (/\b(WIG|FRONTAL|CLOSURE|BRAID|BUNDLE|HAIR EXTENSION)\b/.test(combined))
    return "HAIR";
  if (
    /\b(PERFUME|OUD|SCENT|FRAGRANCE|COLOGNE|DIFFUSER|BODY MIST)\b/.test(
      combined,
    )
  )
    return "SCNT";
  if (
    /\b(WATCH|NECKLACE|BRACELET|EARRING|RING|JEWELRY|SUNGLASS|EYEGLASS|CHAIN)\b/.test(
      combined,
    )
  )
    return "JEWL";
  if (
    /\b(PHONE|IPHONE|SAMSUNG|LAPTOP|MACBOOK|EARBUD|AIRPOD|POWERBANK|CHARGER|TABLET|GADGET)\b/.test(
      combined,
    )
  )
    return "TECH";
  if (
    /\b(TV|FRIDGE|FREEZER|FAN|IRON|SPEAKER|INVERTER|GENERATOR|APPLIANCE|MICROWAVE)\b/.test(
      combined,
    )
  )
    return "ELEC";
  if (
    /\b(POT|PAN|BLENDER|KETTLE|PLATE|CUTLERY|KITCHEN|COOKWARE|UTENSIL)\b/.test(
      combined,
    )
  )
    return "KITCH";
  if (
    /\b(FOOD|LUNCH|CAKE|SNACK|RICE|MEAL|CHOPS|PASTRY|HONEY|SPICE|GROCER|CATERING)\b/.test(
      combined,
    )
  )
    return "FOOD";
  if (
    /\b(COSMETIC|CREAM|LOTION|SERUM|SOAP|BUTTER|MAKEUP|BEAUTY|SKINCARE|GLOW|CLEANSER)\b/.test(
      combined,
    )
  )
    return "GLOW";
  if (
    /\b(DRESS|SHIRT|GOWN|HOODIE|TOP|PANTS|TROUSER|SUIT|JACKET|WEAR|CLOTH|ABAYA|ANKARA|KAFTAN|SKIRT|JEAN|APPAREL)\b/.test(
      combined,
    )
  )
    return "WEAR";
  if (
    /\b(BED|SHEET|DUVET|PILLOW|CURTAIN|RUG|LAMP|CHAIR|TABLE|DECOR|FURNITURE)\b/.test(
      combined,
    )
  )
    return "HOME";
  if (
    /\b(VITAMIN|SUPPLEMENT|GYM|TEA|HERB|FITNESS|WELLNESS|HEALTH)\b/.test(
      combined,
    )
  )
    return "HLTH";
  if (/\b(BABY|KID|TOY|DIAPER|STROLLER|INFANT)\b/.test(combined)) return "KIDS";
  if (/\b(BOOK|JOURNAL|PLANNER|PEN|STATIONERY|CRAFT)\b/.test(combined))
    return "BOOK";
  if (/\b(CAR|AUTO|TIRE|BATTERY|TOOL|HELMET)\b/.test(combined)) return "AUTO";

  if (/SHOES|BAGS|FOOTWEAR/.test(c)) return "SHOE";
  if (/FASHION|APPAREL/.test(c)) return "WEAR";
  if (/BEAUTY|SKINCARE|COSMETIC/.test(c)) return "GLOW";

  const catToken = c.replace(/[^A-Z0-9]/g, "").slice(0, 4);
  if (
    catToken.length >= 3 &&
    catToken !== "GENE" &&
    catToken !== "CUST" &&
    catToken !== "OTHE"
  ) {
    return catToken;
  }

  const firstWord =
    n
      .trim()
      .split(/\s+/)[0]
      ?.replace(/[^A-Z0-9]/g, "") ?? "";
  if (firstWord.length >= 3) {
    return firstWord.slice(0, 4);
  }
  return "ITEM";
}

export function buildStructuredSku(
  name: string,
  category?: string,
  existingProducts: Array<{ skuCode: string }> = [],
): string {
  const prefix = resolveStructuredSkuPrefix(name, category);
  const existingUpper = new Set(
    existingProducts.map((p) => p.skuCode.toUpperCase()),
  );

  let maxIndex = 0;
  const prefixRegex = new RegExp(`^${prefix}-(\\d+)$`, "i");
  for (const prod of existingProducts) {
    const m = prod.skuCode.trim().match(prefixRegex);
    if (m?.[1]) {
      const num = parseInt(m[1], 10);
      if (Number.isFinite(num) && num > maxIndex) {
        maxIndex = num;
      }
    }
  }

  let index = maxIndex + 1;
  let candidate = `${prefix}-${String(index).padStart(2, "0")}`;
  while (existingUpper.has(candidate)) {
    index++;
    candidate = `${prefix}-${String(index).padStart(2, "0")}`;
  }
  return candidate;
}

export function buildStructuredVariantSku(
  parentSku: string,
  variantName: string,
  index: number,
  usedSkus: Set<string> = new Set(),
): string {
  const cleanParent = parentSku.trim().toUpperCase();
  const raw = (variantName || "").toUpperCase();

  const colorMap: Array<[RegExp, string]> = [
    [/\bBLACK\b/, "BLK"],
    [/\bGOLD\b/, "GLD"],
    [/\bSILVER\b/, "SLV"],
    [/\bWHITE\b/, "WHT"],
    [/\bGREEN\b/, "GRN"],
    [/\bBLUE\b/, "BLU"],
    [/\bPINK\b/, "PNK"],
    [/\bBROWN\b/, "BRN"],
    [/\bPURPLE\b/, "PRP"],
    [/\bYELLOW\b/, "YLW"],
    [/\bORANGE\b/, "ORG"],
    [/\bRED\b/, "RED"],
    [/\bTAN\b/, "TAN"],
    [/\bNAVY\b/, "NVY"],
    [/\bNUDE\b/, "NUD"],
  ];

  const sizeMatch = raw.match(
    /\b(\d{1,4}(?:ML|L|KG|G|IN|CM)?|XXXL|XXL|XL|XS|SM|MD|LG)\b/,
  );
  let colorCode = "";
  for (const [regex, abbr] of colorMap) {
    if (regex.test(raw)) {
      colorCode = abbr;
      break;
    }
  }

  let suffix = "";
  if (sizeMatch && colorCode) {
    suffix = `${sizeMatch[1]}${colorCode}`;
  } else if (sizeMatch) {
    const rest = raw
      .replace(sizeMatch[0], "")
      .replace(/\b(SIZE|COLOR|COLOUR|VOLUME|LENGTH)\b/g, "")
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 3);
    suffix = `${sizeMatch[1]}${rest}`;
  } else if (colorCode) {
    suffix = colorCode;
  } else {
    suffix =
      raw
        .replace(/\b(SIZE|COLOR|COLOUR|VARIANT)\b/g, "")
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 6) || `V${index + 1}`;
  }

  let candidate = `${cleanParent}-${suffix}`;
  let counter = 2;
  while (usedSkus.has(candidate)) {
    candidate = `${cleanParent}-${suffix}${counter}`;
    counter++;
  }
  usedSkus.add(candidate);
  return candidate;
}
