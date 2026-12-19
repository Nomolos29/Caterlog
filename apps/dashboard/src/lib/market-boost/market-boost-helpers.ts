import type {
  MarketBoostListing,
  ProductItem,
  ResellerMirror,
  SupplierProfile,
  WholesaleDiscountRule,
} from "@/lib/types";

export const NIGERIAN_STATES = [
  "Abia",
  "Adamawa",
  "Akwa Ibom",
  "Anambra",
  "Bauchi",
  "Bayelsa",
  "Benue",
  "Borno",
  "Cross River",
  "Delta",
  "Ebonyi",
  "Edo",
  "Ekiti",
  "Enugu",
  "FCT - Abuja",
  "Gombe",
  "Imo",
  "Jigawa",
  "Kaduna",
  "Kano",
  "Katsina",
  "Kebbi",
  "Kogi",
  "Kwara",
  "Lagos",
  "Nasarawa",
  "Niger",
  "Ogun",
  "Ondo",
  "Osun",
  "Oyo",
  "Plateau",
  "Rivers",
  "Sokoto",
  "Taraba",
  "Yobe",
  "Zamfara",
];

export type MarketBoostTab = "visibility" | "setup";

export type ShippingScope = "LOCAL_STATE" | "SELECTED_STATES" | "NATIONWIDE";

export interface MarketBoostViewProps {
  initialTab?: "visibility" | "setup" | "subscription";
  vendorName?: string;
  listing?: MarketBoostListing | null;
  products?: ProductItem[];
  suppliers?: SupplierProfile[];
  resellerMirrors?: ResellerMirror[];
  onSaveListing?: (
    input: Omit<Partial<MarketBoostListing>, "startingPriceNaira"> & {
      startingPriceNaira?: number | string;
    },
  ) => Promise<void>;
}

export interface CategorizedProductGroup {
  category: string;
  items: ProductItem[];
  minPriceNaira: number;
}

export function groupProductsByCategory(
  products: ProductItem[],
): CategorizedProductGroup[] {
  const groups = new Map<string, ProductItem[]>();
  for (const p of products) {
    const cat = (p.category || "General").trim() || "General";
    const list = groups.get(cat) ?? [];
    list.push(p);
    groups.set(cat, list);
  }
  return Array.from(groups.entries()).map(([catName, items]) => ({
    category: catName,
    items,
    minPriceNaira: Math.min(...items.map((i) => i.basePriceNaira || 0)),
  }));
}

export function computeEffectiveWholesalePrice(
  product: ProductItem,
  targetReseller: string,
  wholesaleDiscountRules: WholesaleDiscountRule[],
) {
  const base = product.basePriceNaira || 0;
  const catLower = (product.category || "General").trim().toLowerCase();
  const skuUpper = product.skuCode.toUpperCase();
  let bestDiscount = 0;
  let appliedRule: string | null = null;

  for (const rule of wholesaleDiscountRules) {
    if (!rule.isActive) continue;
    if (rule.resellerScope === "SPECIFIC_RESELLERS") {
      if (targetReseller === "ALL_RESELLERS") continue;
      const targets = (rule.targetResellers ?? []).map((r) => r.toLowerCase());
      if (!targets.includes(targetReseller.toLowerCase())) continue;
    }
    const matchesScope =
      rule.scope === "ENTIRE_MIRROR_CATALOG" ||
      (rule.scope === "CATEGORY" &&
        (rule.targetCategories ?? []).some(
          (c) => c.toLowerCase() === catLower,
        )) ||
      (rule.scope === "SPECIFIC_PRODUCTS" &&
        (rule.targetProductSkus ?? []).some(
          (s) => s.toUpperCase() === skuUpper,
        ));
    if (!matchesScope) continue;

    const disc =
      rule.discountType === "PERCENTAGE"
        ? Math.round((base * Math.min(100, rule.value)) / 100)
        : Math.min(base, Math.round(rule.value));
    if (disc > bestDiscount) {
      bestDiscount = disc;
      appliedRule = rule.name;
    }
  }

  return {
    baseNaira: base,
    discountNaira: bestDiscount,
    netNaira: Math.max(0, base - bestDiscount),
    appliedRule,
  };
}

export function getVisibilityBadgeInfo({
  shippingScope,
  vendorState,
  coveredStates,
  coveredLgas,
  targetSpecificLgas,
}: {
  shippingScope: ShippingScope;
  vendorState: string;
  coveredStates: string[];
  coveredLgas: string[];
  targetSpecificLgas: boolean;
}) {
  if (shippingScope === "LOCAL_STATE") {
    const lgaDetail =
      targetSpecificLgas && coveredLgas.length > 0
        ? ` (${coveredLgas.length} LGAs)`
        : " (All LGAs)";
    return {
      label: `📍 ${vendorState}${lgaDetail} Only`,
      color: "bg-amber-50 text-amber-800 border-amber-200",
      tooltip:
        targetSpecificLgas && coveredLgas.length > 0
          ? `Only resellers in ${coveredLgas.slice(0, 3).join(", ")}${coveredLgas.length > 3 ? "..." : ""} can mirror your catalog.`
          : `Only resellers in your base state (${vendorState}) can mirror your catalog.`,
    };
  }
  if (shippingScope === "SELECTED_STATES") {
    const lgaDetail =
      targetSpecificLgas && coveredLgas.length > 0
        ? ` + ${coveredLgas.length} targeted LGAs`
        : "";
    return {
      label: `🗺️ ${coveredStates.length} States Covered`,
      color: "bg-blue-50 text-blue-800 border-blue-200",
      tooltip: `Visible to resellers in: ${coveredStates.slice(0, 4).join(", ")}${coveredStates.length > 4 ? ` +${coveredStates.length - 4} more` : ""}${lgaDetail}`,
    };
  }
  return {
    label: "🌐 Nationwide Coverage",
    color: "bg-emerald-50 text-emerald-800 border-emerald-200",
    tooltip: "Visible to all resellers across Nigeria.",
  };
}
