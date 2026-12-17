import { getStorefrontBaseUrl } from "@/lib/api";
import type {
  DiscountItem,
  OrderItem,
  PaymentLinkItem,
  ProductItem,
  ShippingZoneItem,
  VendorState,
} from "@/lib/types";

export type CheckoutPreviewStep = "details" | "transfer" | "success";

export interface CreatePaymentLinkInput {
  customerName?: string;
  productSku?: string;
  description?: string;
  amountNaira: number | string;
}

export interface PaymentLinksViewProps {
  products: ProductItem[];
  orders: OrderItem[];
  shippingZones?: ShippingZoneItem[];
  discounts?: DiscountItem[];
  paymentLinks?: PaymentLinkItem[];
  vendorName: string;
  initialCustomerName?: string;
  onStateChange?: (state: VendorState) => void;
  onCreatePaymentLink?: (
    input: CreatePaymentLinkInput,
  ) => Promise<PaymentLinkItem | null>;
  onDeletePaymentLink?: (slug: string) => Promise<void>;
}

export function buildPreviewCheckoutUrl(
  vendorName: string,
  previewAmount: number,
  lastCreatedUrl: string | null,
): string {
  if (lastCreatedUrl) return lastCreatedUrl;
  const slug = encodeURIComponent(
    vendorName.toLowerCase().replace(/\s+/g, "-"),
  );
  return `${getStorefrontBaseUrl()}/pay/${slug}?amt=${previewAmount || 10000}`;
}

export function buildWhatsAppShareUrl(
  customerName: string,
  previewFormatted: string,
  checkoutUrl: string,
): string {
  const text = encodeURIComponent(
    `Hello ${customerName || "there"}! Here is your secure Caterlog checkout link for ${previewFormatted}:\n${checkoutUrl}\n\nBank transfer to dedicated Monnify NUBAN will reserve your order immediately.`,
  );
  return `https://wa.me/?text=${text}`;
}
