import type { StorefrontConfig, StorefrontPresetDefinition } from "./presets";

export type StorefrontActivePage =
  | "home"
  | "shop"
  | "collections"
  | "about"
  | "checkout"
  | "track"
  | "book";

export type StudioSectionId =
  | "header"
  | "hero"
  | "shop-banner"
  | "trust-strip"
  | "partner-logos"
  | "services-grid"
  | "how-it-works"
  | "why-choose-us"
  | "team-specialists"
  | "pricing-packages"
  | "blog-updates"
  | "category-bento"
  | "featured-products"
  | "promo-deal"
  | "catalog"
  | "brand-story"
  | "testimonials"
  | "newsletter"
  | "footer";

export interface StorefrontProductVariant {
  id: string;
  name: string;
  sku: string;
  priceNaira: number;
  priceFormatted?: string;
  stock: number;
  availableStock?: number;
}

export interface StorefrontProduct {
  id: string;
  skuCode: string;
  name: string;
  description: string;
  category: string;
  basePriceKobo: string;
  basePriceNaira: number;
  basePriceFormatted: string;
  primaryImageUrl: string;
  imagePhash?: string;
  stockTotal: number;
  stockReserved: number;
  availableStock: number;
  variants?: StorefrontProductVariant[];
  customFields?: Record<string, string>;
}

export interface StorefrontShippingZone {
  id: string;
  code: number;
  name: string;
  feeKobo: string;
  feeNaira: number;
  feeFormatted: string;
  isActive: boolean;
}

export interface StorefrontDiscount {
  id: string;
  code: string;
  type: "PERCENTAGE" | "FLAT_KOBO";
  value: string;
  minOrderKobo: string;
  valueRaw: string;
  label: string;
  usedCount: number;
  maxUses: number | null;
  expiresAt?: string;
  isActive: boolean;
}

export interface StorefrontOrderReceipt {
  shortCode: string;
  status: string;
  isPaid: boolean;
  paymentStamp: string;
  customerName: string;
  customerPhone: string;
  alternatePhone: string;
  deliveryAddress: string;
  deliveryLandmark: string;
  shippingZoneName: string;
  subtotalFormatted: string;
  shippingFeeFormatted: string;
  discountCode?: string | null;
  discountAmountFormatted: string;
  totalAmountNaira: number;
  totalAmountFormatted: string;
  amountPaidNaira: number;
  amountPaidFormatted: string;
  remainingBalanceNaira: number;
  remainingBalanceFormatted: string;
  accountNumber: string;
  bankName: string;
  accountName: string;
  invoiceReference: string;
  paymentExpiresAt: string;
  createdAt: string;
  paidAt?: string | null;
  dispatchedAt?: string | null;
}

export interface StorefrontVendorSummary {
  id: string;
  slug: string;
  businessName: string;
  role?: string;
  whatsappPhone: string;
  verificationStatus: "VERIFIED" | "PENDING" | "REJECTED";
  cacNumber?: string;
  instagramHandle?: string;
  facebookPageName?: string;
  baseState?: string;
  baseCity?: string;
  reservationTtlMinutes: number;
  subscriptionPlanId?: string;
  vacationModeEnabled?: boolean;
}

export interface StorefrontCategoryNode {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  description?: string;
}

export interface PublicStorefrontMarketingConfig {
  announcementBar?: {
    id?: string;
    enabled: boolean;
    text: string;
    ctaLabel?: string;
    ctaUrl?: string;
    bgColor: string;
    textColor: string;
  };
  welcomePopup?: {
    id?: string;
    enabled: boolean;
    headline: string;
    subtitle: string;
    badgeText?: string;
    ctaLabel?: string;
    buttonColor?: string;
    imageUrl?: string;
    layout?: "IMAGE_TOP" | "IMAGE_LEFT" | "TEXT_ONLY";
    discountCode?: string;
    delaySeconds: number;
    collectWhatsApp: boolean;
  };
  activeForms?: Array<{
    slug: string;
    title: string;
    description: string;
  }>;
  upsells?: Array<{
    id: string;
    title: string;
    badgeText?: string;
    triggerProductSkus: string[];
    upsellProductSku: string;
    offerDiscountPercent: number;
    active: boolean;
  }>;
  combos?: Array<{
    id: string;
    title: string;
    description?: string;
    productSkus: string[];
    discountPercent: number;
    active: boolean;
  }>;
  quantityDiscounts?: Array<{
    id: string;
    name: string;
    minQuantity: number;
    discountPercent: number;
    category?: string;
    active: boolean;
  }>;
}

export interface PublicStorefrontPayload {
  vendor: StorefrontVendorSummary;
  canUseFullWebsite: boolean;
  storefrontConfig: StorefrontConfig;
  presets: StorefrontPresetDefinition[];
  products: StorefrontProduct[];
  bestSellers?: StorefrontProduct[];
  shippingZones: StorefrontShippingZone[];
  discounts: StorefrontDiscount[];
  categories?: StorefrontCategoryNode[];
  marketing?: PublicStorefrontMarketingConfig;
}
