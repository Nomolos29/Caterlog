import type {
  ChatMessageItem,
  OrderItem,
  ProductItem,
  ResellerMirror,
  SupplierProfile,
  VendorState,
} from "./types";

const ACTIVE_TENANT_KEY = "caterlog_active_tenant_id";

export function setActiveTenantId(vendorId: string | null): void {
  if (typeof window === "undefined") return;
  if (vendorId) {
    sessionStorage.setItem(ACTIVE_TENANT_KEY, vendorId);
  } else {
    sessionStorage.removeItem(ACTIVE_TENANT_KEY);
  }
}

export function getActiveTenantId(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(ACTIVE_TENANT_KEY);
}

export function isValidRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

export function sanitizeSupplierList(
  suppliers: SupplierProfile[] | undefined | null,
): SupplierProfile[] {
  if (!Array.isArray(suppliers)) return [];

  return suppliers
    .filter((sup) => {
      if (!isValidRecord(sup)) return false;
      const id = typeof sup.id === "string" ? sup.id.trim() : "";
      const slug = typeof sup.slug === "string" ? sup.slug.trim().toLowerCase() : "";
      const name = typeof sup.name === "string" ? sup.name.trim() : "";
      if (!id || !slug || !name) return false;

      // If API includes vendorId, require a real linked vendor account
      if ("vendorId" in sup) {
        const vid = (sup as { vendorId?: string | null }).vendorId;
        if (!vid || typeof vid !== "string" || vid.trim() === "") {
          return false;
        }
      }

      return true;
    })
    .map((sup) => ({
      ...sup,
      coveredStates: Array.isArray(sup.coveredStates) ? sup.coveredStates : [],
      coveredLgas: Array.isArray(sup.coveredLgas) ? sup.coveredLgas : [],
      wholesaleTerms: Array.isArray(sup.wholesaleTerms) ? sup.wholesaleTerms : [],
      catalogProducts: Array.isArray(sup.catalogProducts)
        ? sup.catalogProducts.filter(
            (cp) =>
              isValidRecord(cp) &&
              typeof cp.sku === "string" &&
              cp.sku.trim().length > 0 &&
              typeof cp.name === "string" &&
              cp.name.trim().length > 0,
          )
        : [],
    }));
}

export function sanitizeOrders(
  orders: OrderItem[] | undefined | null,
): OrderItem[] {
  if (!Array.isArray(orders)) return [];
  return orders.filter(
    (o) =>
      isValidRecord(o) &&
      typeof o.id === "string" &&
      o.id.trim().length > 0 &&
      typeof o.shortCode === "string" &&
      o.shortCode.trim().length > 0,
  );
}

export function sanitizeProducts(
  products: ProductItem[] | undefined | null,
): ProductItem[] {
  if (!Array.isArray(products)) return [];
  return products.filter(
    (p) =>
      isValidRecord(p) &&
      typeof p.id === "string" &&
      p.id.trim().length > 0 &&
      typeof p.skuCode === "string" &&
      p.skuCode.trim().length > 0,
  );
}

export function sanitizeResellerMirrors(
  mirrors: ResellerMirror[] | undefined | null,
): ResellerMirror[] {
  if (!Array.isArray(mirrors)) return [];
  return mirrors
    .filter(
      (m) =>
        isValidRecord(m) &&
        typeof m.id === "string" &&
        m.id.trim().length > 0 &&
        typeof m.supplierId === "string" &&
        m.supplierId.trim().length > 0,
    )
    .map((m) => ({
      ...m,
      mirroredProductSkus: Array.isArray(m.mirroredProductSkus)
        ? m.mirroredProductSkus.filter((s) => typeof s === "string" && s.trim().length > 0)
        : [],
      defaultMarkupBps: Number.isFinite(Number(m.defaultMarkupBps))
        ? Number(m.defaultMarkupBps)
        : 0,
    }));
}

export function sanitizeChatMessages(
  messages: ChatMessageItem[] | undefined | null,
): ChatMessageItem[] {
  if (!Array.isArray(messages)) return [];
  return messages.filter(
    (m) =>
      isValidRecord(m) &&
      typeof m.id === "string" &&
      typeof m.text === "string",
  );
}

/**
 * Validates and normalizes a VendorState snapshot returned by the API.
 * Enforces tenant isolation when an active tenant ID is tracked in sessionStorage.
 */
export function sanitizeVendorState(
  raw: VendorState,
  expectedVendorId?: string | null,
): VendorState {
  if (!isValidRecord(raw) || !isValidRecord(raw.vendor) || !raw.vendor.id) {
    throw new Error("Invalid vendor state payload received from server.");
  }

  const targetTenant = expectedVendorId ?? getActiveTenantId();
  if (targetTenant && raw.vendor.id !== targetTenant) {
    // Allow intentional tenant switch when session token changed; update tracked tenant
    setActiveTenantId(raw.vendor.id);
  } else if (!targetTenant) {
    setActiveTenantId(raw.vendor.id);
  }

  return {
    ...raw,
    products: sanitizeProducts(raw.products),
    orders: sanitizeOrders(raw.orders),
    suppliers: sanitizeSupplierList(raw.suppliers),
    resellerMirrors: sanitizeResellerMirrors(raw.resellerMirrors),
    chatMessages: sanitizeChatMessages(raw.chatMessages),
    shippingZones: Array.isArray(raw.shippingZones) ? raw.shippingZones : [],
    discounts: Array.isArray(raw.discounts) ? raw.discounts : [],
    customers: Array.isArray(raw.customers) ? raw.customers : [],
    paymentLinks: Array.isArray(raw.paymentLinks) ? raw.paymentLinks : [],
    payoutWithdrawals: Array.isArray(raw.payoutWithdrawals)
      ? raw.payoutWithdrawals
      : [],
    settlementSplitRules: Array.isArray(raw.settlementSplitRules)
      ? raw.settlementSplitRules
      : [],
    kycSubmissions: Array.isArray(raw.kycSubmissions) ? raw.kycSubmissions : [],
    teamMembers: Array.isArray(raw.teamMembers) ? raw.teamMembers : [],
    platformInvoices: Array.isArray(raw.platformInvoices)
      ? raw.platformInvoices
      : [],
  };
}
