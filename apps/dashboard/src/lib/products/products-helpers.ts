import { api, resolveImageUrl } from "@/lib/api";
import { confirmAction } from "@/components/utility/feedback-provider";
import type {
  BookingCatalogRules,
  DiscountItem,
  PlatformRole,
  ProductItem,
  ResellerMirror,
  SupplierProfile,
  VendorProfile,
  VendorState,
} from "@/lib/types";

export type ProductsTab =
  | "all"
  | "my-inventory"
  | "categories"
  | "wholesale"
  | "reselling"
  | "exceptions"
  | "mirror-wizard";

export interface ProductSaveInput {
  skuCode?: string;
  name: string;
  description?: string;
  category?: string;
  priceNaira: number;
  stockTotal: number;
  primaryImageUrl?: string;
  customFields?: Record<string, string>;
  variants?: Array<{
    id?: string;
    name: string;
    skuCode?: string;
    priceNaira?: number;
    stockTotal: number;
  }>;
}

export interface ProductsViewProps {
  products: ProductItem[];
  discounts?: DiscountItem[];
  vendor?: VendorProfile;
  bookingCatalogRules?: BookingCatalogRules;
  suppliers?: SupplierProfile[];
  resellerMirrors?: ResellerMirror[];
  workspaceRole?: PlatformRole;
  onStateChange?: (state: VendorState) => void;
  initialTab?:
    | "all"
    | "my-inventory"
    | "wholesale"
    | "reselling"
    | "exceptions"
    | "mirror-wizard";
  onAddProduct: (input: ProductSaveInput) => Promise<boolean>;
  onUpdateProduct?: (
    sku: string,
    input: Partial<ProductSaveInput>,
  ) => Promise<boolean>;
  onUpdateStock: (sku: string, stock: number) => Promise<boolean>;
  onDeleteProduct?: (skuCode: string) => Promise<boolean>;
  onNavigateToNetwork?: (tab?: string) => void;
  onNavigateToSettings?: (tab?: string, subId?: string) => void;
  initialEditResellSku?: string | null;
  onConsumeEditResellSku?: () => void;
  onSyncWhatsAppCatalog?: () => Promise<{
    attempted: number;
    upserted: number;
    deleted: number;
    mode: string;
    catalogId: string | null;
    failed?: Array<{ skuCode: string; error?: string }>;
  } | null>;
  onOpenTour?: () => void;
  onNavigateToBookings?: () => void;
}

export interface ResellingItem {
  id: string;
  name: string;
  sku: string;
  catalogSku?: string;
  supplier: string;
  stock: number;
  cost: number;
  sellingPrice: number;
  status: "Synced" | "Paused";
}

export interface SellingExceptionItem {
  id: string;
  sku: string;
  name: string;
  kind: "LOW_STOCK" | "OUT_OF_STOCK" | "LOW_MARGIN";
  title: string;
  detail: string;
  product?: ProductItem;
  resellItem?: ResellingItem;
}

export function deriveResellingList(
  resellerMirrors: ResellerMirror[],
  suppliers: SupplierProfile[],
  products: ProductItem[],
): ResellingItem[] {
  const mapped: ResellingItem[] = [];
  const seenSkus = new Set<string>();

  for (const mirror of resellerMirrors || []) {
    const sup = suppliers.find(
      (s) => s.id === mirror.supplierId || s.slug === mirror.supplierSlug,
    );
    if (!sup) continue;
    for (const prod of sup.catalogProducts) {
      if (
        mirror.mirroredProductSkus.length === 0 ||
        mirror.mirroredProductSkus.includes(prod.sku)
      ) {
        const raw = prod as unknown as Record<string, unknown>;
        const mirroredInCatalog = products.find(
          (p) =>
            p.customFields?.supplierSku === prod.sku ||
            p.name.toLowerCase() === prod.name.toLowerCase(),
        );
        const cost = Number(
          prod.wholesalePriceNaira ??
            raw.wholesaleCost ??
            mirroredInCatalog?.customFields?.wholesalePriceNaira ??
            0,
        );
        const fallbackRetail = Number(
          prod.suggestedRetailNaira ??
            raw.suggestedRetail ??
            (cost > 0 ? Math.round(cost * 1.25) : 0),
        );
        const sellingPrice =
          mirroredInCatalog?.basePriceNaira || fallbackRetail;

        seenSkus.add(prod.sku);
        mapped.push({
          id: `${mirror.id}-${prod.sku}`,
          name: mirroredInCatalog?.name || prod.name,
          sku: prod.sku,
          catalogSku: mirroredInCatalog?.skuCode,
          supplier: sup.name,
          stock: mirroredInCatalog
            ? mirroredInCatalog.availableStock
            : prod.stock,
          cost,
          sellingPrice,
          status: mirror.status === "PAUSED" ? "Paused" : "Synced",
        });
      }
    }
  }

  for (const p of products) {
    const supSku = p.customFields?.supplierSku;
    if (!supSku || seenSkus.has(supSku)) continue;
    const cost = Number(
      p.customFields?.wholesalePriceNaira ?? Math.round(p.basePriceNaira * 0.8),
    );
    mapped.push({
      id: `cat-${p.id}`,
      name: p.name,
      sku: supSku,
      catalogSku: p.skuCode,
      supplier: p.customFields?.supplierName || "Wholesale Supplier",
      stock: p.availableStock,
      cost,
      sellingPrice: p.basePriceNaira,
      status: p.availableStock > 0 ? "Synced" : "Paused",
    });
  }

  return mapped;
}

export function deriveSellingExceptions(
  products: ProductItem[],
  resellingList: ResellingItem[],
): SellingExceptionItem[] {
  const list: SellingExceptionItem[] = [];

  for (const p of products) {
    if (p.availableStock <= 0) {
      list.push({
        id: `oos-${p.id}`,
        sku: p.skuCode,
        name: p.name,
        kind: "OUT_OF_STOCK",
        title: `${p.name} is out of stock`,
        detail: `SKU ${p.skuCode} has 0 available units. WhatsApp checkout will pause until restocked.`,
        product: p,
      });
    } else if (p.availableStock <= 5) {
      list.push({
        id: `low-${p.id}`,
        sku: p.skuCode,
        name: p.name,
        kind: "LOW_STOCK",
        title: `Low stock alert: ${p.name}`,
        detail: `Only ${p.availableStock} unit(s) remaining on SKU ${p.skuCode}.`,
        product: p,
      });
    }
  }

  for (const r of resellingList) {
    if (r.sellingPrice <= r.cost) {
      list.push({
        id: `margin-${r.id}`,
        sku: r.sku,
        name: r.name,
        kind: "LOW_MARGIN",
        title: `Margin alert on ${r.name}`,
        detail: `Selling price (₦${r.sellingPrice.toLocaleString()}) is at or below supplier cost (₦${r.cost.toLocaleString()}).`,
        resellItem: r,
      });
    }
  }

  return list;
}

export function exportProductsCsv(products: ProductItem[]) {
  const headers = [
    "SKU",
    "Name",
    "Category",
    "PriceNaira",
    "CompareAtPriceNaira",
    "StockTotal",
    "ProductType",
    "ImageURL",
    "Description",
  ];
  const rows = products.map((p) => [
    `"${p.skuCode}"`,
    `"${(p.name || "").replace(/"/g, '""')}"`,
    `"${(p.category || "General").replace(/"/g, '""')}"`,
    p.basePriceNaira,
    p.customFields?.compareAtPriceNaira || "",
    p.stockTotal,
    p.customFields?.productType || "PHYSICAL",
    `"${p.primaryImageUrl || ""}"`,
    `"${(p.description || "").replace(/"/g, '""')}"`,
  ]);
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `caterlog-products-${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseProductsCsv(text: string): ProductSaveInput[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const items: ProductSaveInput[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i]!
      .split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/)
      .map((c) => c.replace(/^"|"$/g, "").trim());
    const [
      skuCol,
      nameCol,
      catCol,
      priceCol,
      compareCol,
      stockCol,
      typeCol,
      imgCol,
      descCol,
    ] = cols;
    if (!nameCol || !priceCol) continue;
    const customFields: Record<string, string> = {};
    if (compareCol && Number(compareCol) > Number(priceCol)) {
      customFields.compareAtPriceNaira = String(Number(compareCol));
    }
    if (typeCol === "DIGITAL" || typeCol === "PHYSICAL") {
      customFields.productType = typeCol;
    }
    items.push({
      skuCode: skuCol || undefined,
      name: nameCol,
      category: catCol || "General",
      priceNaira: Number(priceCol) || 5000,
      stockTotal: Number(stockCol) || 10,
      primaryImageUrl: imgCol || undefined,
      description: descCol || undefined,
      customFields:
        Object.keys(customFields).length > 0 ? customFields : undefined,
    });
  }
  return items;
}

export function resolveProductCardImage(p: ProductItem): string {
  let cardImg = p.primaryImageUrl || "";
  if (!cardImg || cardImg.includes("/api/v1/media/")) {
    try {
      const gallery = p.customFields?.galleryUrls
        ? (JSON.parse(p.customFields.galleryUrls) as string[])
        : [];
      if (Array.isArray(gallery) && gallery[0]) {
        cardImg = gallery[0];
      }
    } catch {
      // Ignore invalid JSON
    }
  }
  return cardImg ? resolveImageUrl(cardImg) : "";
}

export function formatProductPriceDisplay(p: ProductItem): string {
  const variantPrices =
    p.variants
      ?.map((v) => v.priceNaira)
      .filter((pr): pr is number => typeof pr === "number" && pr > 0) || [];
  if (variantPrices.length > 0) {
    const minP = Math.min(...variantPrices);
    const maxP = Math.max(...variantPrices);
    if (minP !== maxP) {
      return `₦${minP.toLocaleString()} - ₦${maxP.toLocaleString()}`;
    }
  }
  return p.basePriceFormatted || `₦${p.basePriceNaira.toLocaleString()}`;
}

export async function confirmDeleteProductWithCartImpact(
  product: ProductItem,
): Promise<boolean> {
  let warningBanner: string | undefined;
  try {
    const impact = await api.getProductCartImpact(product.skuCode);
    if (impact.activeCartCount > 0) {
      warningBanner = `This item is currently in ${impact.activeCartCount} customer cart${impact.activeCartCount === 1 ? "" : "s"} (${impact.totalUnitsHeld} unit${impact.totalUnitsHeld === 1 ? "" : "s"}) across storefronts & socials. Deleting it will immediately remove it from those carts and reject any unpaid checkout for this item.`;
    }
  } catch {
    // Non-fatal if impact check fails
  }
  return confirmAction({
    title: `Delete "${product.name}"?`,
    itemSubtitle: `SKU: ${product.skuCode}`,
    imageUrl: resolveImageUrl(product.primaryImageUrl) || undefined,
    message:
      "This product will be permanently removed from your Caterlog store, reseller storefronts, and linked catalogs. Already-paid orders will remain intact.",
    warningBanner,
    confirmLabel: "Delete Product",
    cancelLabel: "Keep Product",
    tone: "danger",
  });
}
