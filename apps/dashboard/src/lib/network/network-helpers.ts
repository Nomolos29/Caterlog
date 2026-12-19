import { isTerritoryDeliverable } from "@caterlog/shared";
import type {
  PlatformRole,
  ResellerMirror,
  SupplierProfile as DbSupplierProfile,
  VendorState,
} from "@/lib/types";

export type NetworkTabId =
  | "my-suppliers"
  | "find-suppliers"
  | "supplier-catalog"
  | "my-resellers";

export type DirectoryShippingFilter = "NATIONWIDE" | "MY_STATE" | "ALL";
export type BookingStep = "DETAILS" | "PAYMENT";
export type BookingPayMethod = "WALLET_BALANCE" | "CARD" | "BANK_TRANSFER";

export interface NetworkViewProps {
  initialTab?: NetworkTabId;
  workspaceRole?: PlatformRole;
  suppliers?: DbSupplierProfile[];
  resellerMirrors?: ResellerMirror[];
  availableBalanceNaira?: number;
  onStateChange?: (nextState: VendorState) => void;
  onMirrorSupplier?: (
    supplierIdOrSlug: string,
    productSkus?: string[],
  ) => Promise<void>;
  onMirrorProducts?: (selectedSkus?: string[]) => void;
  onOpenTour?: () => void;
}

export interface NetworkSupplierProduct {
  id: string;
  sku: string;
  name: string;
  category: string;
  wholesaleCost: number;
  suggestedRetail: number;
  stock: number;
  imageUrl: string;
  moq: number;
  isBookable?: boolean;
  bookingDepositPercent?: number;
  bookingLeadTimeDays?: number;
  bookingAllowedTiers?: string;
}

export interface NetworkSupplierProfile {
  id: string;
  name: string;
  slug: string;
  verified: boolean;
  cacNumber: string;
  category: string;
  location: string;
  state: string;
  shippingScope: "LOCAL_STATE" | "SELECTED_STATES" | "NATIONWIDE";
  allowInterstate: boolean;
  coveredStates: string[];
  coveredLgas?: string[];
  warehouseAddress: string;
  phone: string;
  whatsapp: string;
  rating: number;
  totalFulfilled: number;
  subAccountCode: string;
  leadTime: string;
  cutoffTime: string;
  wholesaleTerms: {
    moqDropship: number;
    moqWholesale: number;
    settlementTerms: string;
    returnWindow: string;
    suggestedMargin: string;
    inventorySync: string;
  };
  products: NetworkSupplierProduct[];
}

export interface MirrorModalState {
  type: "success" | "error" | "warning";
  title: string;
  message: string;
  pendingMirroredSkus?: string[];
}

export interface BookingTarget {
  supplier: NetworkSupplierProfile;
  product: NetworkSupplierProduct;
}

export interface PendingResellerInvite {
  email: string;
  sentAt: string;
}

export function mapDbSuppliersToProfiles(
  dbSuppliers: DbSupplierProfile[],
): NetworkSupplierProfile[] {
  if (!dbSuppliers || dbSuppliers.length === 0) return [];
  return dbSuppliers.map((sup) => ({
    id: sup.id,
    name: sup.name,
    slug: sup.slug,
    verified: sup.verified,
    cacNumber: sup.cacNumber || "RC-1928401",
    category: sup.category,
    location: sup.location,
    state: sup.state || "Lagos",
    shippingScope: sup.shippingScope || "LOCAL_STATE",
    allowInterstate: sup.allowInterstate ?? false,
    coveredStates:
      sup.coveredStates && sup.coveredStates.length > 0
        ? sup.coveredStates
        : [sup.state || "Lagos"],
    warehouseAddress: sup.warehouseAddress || sup.location,
    phone: sup.phone,
    whatsapp: sup.whatsapp,
    rating: sup.rating || 4.9,
    totalFulfilled: sup.totalFulfilled || 100,
    subAccountCode: sup.subAccountCode || "MFY_SUB_01",
    leadTime: sup.leadTime || "Same day dispatch",
    cutoffTime: sup.cutoffTime || "2:00 PM WAT",
    wholesaleTerms: {
      moqDropship: 1,
      moqWholesale: 4,
      settlementTerms:
        sup.wholesaleTerms?.[0] ||
        "Instant escrow split via Monnify upon customer payment",
      returnWindow:
        sup.wholesaleTerms?.[1] || "48-hour return window for transit damage",
      suggestedMargin:
        sup.wholesaleTerms?.[2] || "25% – 35% gross retail margin",
      inventorySync:
        "Real-time webhook inventory reservations with automatic 15-minute hold TTL",
    },
    products: (sup.catalogProducts || []).map((cp, idx) => {
      const raw = cp as unknown as Record<string, unknown>;
      const wholesaleCost = Number(
        cp.wholesalePriceNaira ?? raw.wholesaleCost ?? 0,
      );
      const suggestedRetail = Number(
        cp.suggestedRetailNaira ??
          raw.suggestedRetail ??
          (wholesaleCost > 0 ? Math.round(wholesaleCost * 1.25) : 0),
      );
      return {
        id: `${sup.id}-p-${idx}`,
        sku: cp.sku,
        name: cp.name,
        category: cp.category || sup.category,
        wholesaleCost,
        suggestedRetail,
        stock: cp.stock,
        imageUrl:
          (raw.imageUrl as string | undefined) ||
          "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=500&auto=format&fit=crop&q=60",
        moq: Number(raw.bookingMoq ?? cp.moq ?? 1) || 1,
        isBookable: raw.isBookable !== false && raw.isBookable !== "false",
        bookingDepositPercent: Number(raw.bookingDepositPercent ?? 30) || 30,
        bookingLeadTimeDays: Number(raw.bookingLeadTimeDays ?? 7) || 7,
        bookingAllowedTiers:
          (raw.bookingAllowedTiers as string | undefined) || "ALL",
      };
    }),
  }));
}

export function isTierEligibleForBooking(
  product: NetworkSupplierProduct,
  workspaceRole: PlatformRole = "starter",
): boolean {
  const raw = (product.bookingAllowedTiers || "ALL").trim();
  if (!raw || raw.toUpperCase() === "ALL") return true;
  const allowed = raw
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  return allowed.includes((workspaceRole || "starter").toLowerCase());
}

export function checkSupplierDeliverable(
  sup: NetworkSupplierProfile,
  targetState: string,
  targetLga: string,
) {
  return isTerritoryDeliverable(
    {
      shippingScope: sup.shippingScope,
      baseState: sup.state,
      state: sup.state,
      coveredStates: sup.coveredStates,
      coveredLgas: sup.coveredLgas,
    },
    {
      state: targetState,
      lga: targetLga === "All LGAs" ? undefined : targetLga,
    },
  );
}

export function getShippingBadge(sup: NetworkSupplierProfile) {
  const lgaNote =
    sup.coveredLgas && sup.coveredLgas.length > 0
      ? ` (${sup.coveredLgas.length} LGAs)`
      : "";
  if (sup.shippingScope === "LOCAL_STATE") {
    return {
      label: `📍 ${sup.state}${lgaNote} (Local)`,
      color: "bg-amber-50 text-amber-900 border-amber-200",
      interstate: "🔒 Local Territory Only",
    };
  }
  if (sup.shippingScope === "SELECTED_STATES") {
    return {
      label: `🗺️ ${sup.coveredStates.length} States: ${sup.coveredStates.slice(0, 2).join(", ")}${
        sup.coveredStates.length > 2 ? "..." : ""
      }${lgaNote}`,
      color: "bg-blue-50 text-blue-900 border-blue-200",
      interstate: "Regional Delivery",
    };
  }
  return {
    label: "🌐 Nationwide Delivery",
    color: "bg-emerald-50 text-emerald-900 border-emerald-200",
    interstate: "All 36 States + FCT",
  };
}

export function filterDirectorySuppliers(
  directorySuppliers: NetworkSupplierProfile[],
  directorySearch: string,
  directoryShippingFilter: DirectoryShippingFilter,
  resellerState: string,
  resellerLga: string,
): NetworkSupplierProfile[] {
  const q = directorySearch.trim().toLowerCase();
  return directorySuppliers.filter((sup) => {
    if (
      directoryShippingFilter === "NATIONWIDE" &&
      sup.shippingScope !== "NATIONWIDE"
    ) {
      return false;
    }
    if (
      directoryShippingFilter === "MY_STATE" &&
      !checkSupplierDeliverable(sup, resellerState, resellerLga).deliverable
    ) {
      return false;
    }
    if (!q) return true;
    const matchesSupplier =
      sup.name.toLowerCase().includes(q) ||
      sup.category.toLowerCase().includes(q) ||
      sup.state.toLowerCase().includes(q) ||
      sup.location.toLowerCase().includes(q);
    const matchesProduct = sup.products.some(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    );
    return matchesSupplier || matchesProduct;
  });
}
