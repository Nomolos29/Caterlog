import {
  matchesUniversalDateFilter,
  type UniversalRecordFilterState,
} from "@/components/utility/universal-record-filter";
import type { StatusBadgeTone } from "@/components/utility";
import type {
  DiscountItem,
  OrderItem,
  PlatformRole,
  ProductItem,
  ShippingZoneItem,
  VendorProfile,
  VendorState,
} from "@/lib/types";

export type OrderDateFilter = "ALL" | "TODAY" | "7D" | "30D";

export type ShipbubbleWeightPreset =
  | "SMALL_BAG"
  | "SHOEBOX"
  | "CARTON"
  | "CUSTOM";

export type ShipbubbleWebhookStatus =
  | "confirmed"
  | "picked_up"
  | "in_transit"
  | "completed"
  | "cancelled";

export interface OrdersViewProps {
  orders: OrderItem[];
  products?: ProductItem[];
  shippingZones?: ShippingZoneItem[];
  discounts?: DiscountItem[];
  selectedOrder: OrderItem | null;
  vendor?: VendorProfile;
  workspaceRole?: PlatformRole;
  onStateChange?: (state: VendorState) => void;
  initialStatusFilter?: string;
  onSelectOrder: (order: OrderItem | null) => void;
  onSimulateTransfer?: (
    orderCode: string,
    amountNaira: number,
  ) => Promise<void>;
  onMarkDispatched?: (orderCode: string, riderPhone?: string) => Promise<void>;
  onRefundOrder?: (orderCode: string, reason?: string) => Promise<void>;
  onNavigateToPayments?: (tab?: string, subId?: string) => void;
  onNavigateToSettings?: (tab?: string, subId?: string) => void;
  onOpenTour?: () => void;
}

export const ORDER_CHANNEL_OPTIONS = [
  { value: "ALL", label: "All Channels" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "WEB_STOREFRONT", label: "Web Storefront" },
  { value: "INSTAGRAM", label: "Instagram" },
  { value: "FACEBOOK", label: "Facebook" },
  { value: "PAYMENT_LINK", label: "Payment Link" },
  { value: "RESELLER_NETWORK", label: "Reseller Network" },
];

export const ORDER_GROUP_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "PENDING_PAYMENT", label: "Pending Payment" },
  { value: "PAID", label: "Paid" },
  { value: "PROCESSING", label: "Processing" },
  { value: "OUT_FOR_DELIVERY", label: "Fulfilled / Shipped" },
  { value: "EXPIRED", label: "Expired" },
];

export interface OrderFilterCriteria {
  statusFilter: string;
  channelFilter: string;
  dateFilter: OrderDateFilter;
  zoneFilter: string;
  search: string;
  universalFilter: UniversalRecordFilterState;
}

export function filterOrders(
  orders: OrderItem[],
  criteria: OrderFilterCriteria,
): OrderItem[] {
  const {
    statusFilter,
    channelFilter,
    dateFilter,
    zoneFilter,
    search,
    universalFilter,
  } = criteria;

  const effectiveStatus =
    universalFilter.group !== "ALL" ? universalFilter.group : statusFilter;
  const effectiveChannel =
    universalFilter.channel !== "ALL" ? universalFilter.channel : channelFilter;
  const trimmedSearch = search.trim().toLowerCase();
  const nowMs = Date.now();

  return orders.filter((o) => {
    if (
      effectiveStatus === "PENDING_PAYMENT" &&
      o.status !== "PENDING_PAYMENT" &&
      o.status !== "PARTIALLY_PAID"
    ) {
      return false;
    }
    if (
      effectiveStatus === "OUT_FOR_DELIVERY" &&
      o.status !== "OUT_FOR_DELIVERY" &&
      o.status !== "FULFILLED"
    ) {
      return false;
    }
    if (
      effectiveStatus !== "ALL" &&
      effectiveStatus !== "PENDING_PAYMENT" &&
      effectiveStatus !== "OUT_FOR_DELIVERY" &&
      o.status !== effectiveStatus
    ) {
      return false;
    }
    if (
      effectiveChannel !== "ALL" &&
      (o.salesChannel || "WHATSAPP") !== effectiveChannel
    ) {
      return false;
    }
    if (zoneFilter !== "ALL" && (o.shippingZoneName || "") !== zoneFilter) {
      return false;
    }
    if (!matchesUniversalDateFilter(o.createdAt, universalFilter)) {
      return false;
    }
    if (dateFilter !== "ALL") {
      const createdMs = new Date(o.createdAt).getTime();
      if (dateFilter === "TODAY" && nowMs - createdMs > 24 * 60 * 60 * 1000) {
        return false;
      }
      if (dateFilter === "7D" && nowMs - createdMs > 7 * 24 * 60 * 60 * 1000) {
        return false;
      }
      if (dateFilter === "30D" && nowMs - createdMs > 30 * 24 * 60 * 60 * 1000) {
        return false;
      }
    }
    if (trimmedSearch) {
      return (
        o.shortCode.toLowerCase().includes(trimmedSearch) ||
        o.customerName.toLowerCase().includes(trimmedSearch) ||
        o.customerPhone.includes(trimmedSearch) ||
        o.productName.toLowerCase().includes(trimmedSearch) ||
        Boolean(
          o.deliveryAddress &&
            o.deliveryAddress.toLowerCase().includes(trimmedSearch),
        ) ||
        o.accountNumber.includes(trimmedSearch)
      );
    }
    return true;
  });
}

export function computeOrderStatusCounts(orders: OrderItem[]) {
  return {
    ALL: orders.length,
    PENDING_PAYMENT: orders.filter(
      (o) => o.status === "PENDING_PAYMENT" || o.status === "PARTIALLY_PAID",
    ).length,
    PAID: orders.filter((o) => o.status === "PAID").length,
    PROCESSING: orders.filter((o) => o.status === "PROCESSING").length,
    OUT_FOR_DELIVERY: orders.filter(
      (o) => o.status === "OUT_FOR_DELIVERY" || o.status === "FULFILLED",
    ).length,
    EXPIRED: orders.filter((o) => o.status === "EXPIRED").length,
  };
}

export function exportOrdersCsv(
  orders: OrderItem[],
  filenamePrefix = "caterlog-orders",
) {
  const headers = [
    "Order ID",
    "Customer",
    "Phone",
    "Product",
    "Qty",
    "Amount (NGN)",
    "Status",
    "Zone",
    "Created At",
  ];
  const rows = orders.map((o) => [
    o.shortCode,
    o.customerName || "",
    o.customerPhone || "",
    o.productName || "",
    String(o.quantity),
    String(o.totalAmountNaira),
    o.status,
    o.shippingZoneName || "",
    o.createdAt,
  ]);
  const csv = [
    headers.join(","),
    ...rows.map((r) =>
      r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","),
    ),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${filenamePrefix}-${Date.now()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function isOrderSupplierFulfilled(
  order: OrderItem,
  vendor?: VendorProfile,
): boolean {
  return (
    vendor?.role === "reseller" ||
    (Boolean(order.isDropship) &&
      !order.shortCode.toUpperCase().startsWith("DS-"))
  );
}

export function getOrderTableStatusTone(status: string): StatusBadgeTone {
  if (status === "PAID" || status === "FULFILLED") return "success";
  if (status === "PENDING_PAYMENT" || status === "PARTIALLY_PAID")
    return "warning";
  if (status === "EXPIRED" || status === "REFUNDED") return "danger";
  return "info";
}

export function getOrderDetailStatusLabel(order: OrderItem): string {
  switch (order.status) {
    case "PAID":
      return "🟢 Paid · Transfer Verified";
    case "OUT_FOR_DELIVERY":
      return `🚚 Out for Delivery${order.riderPhone ? ` · Rider: ${order.riderPhone}` : ""}`;
    case "FULFILLED":
      return "✅ Delivered";
    case "PENDING_PAYMENT":
      return "🟡 Awaiting Payment";
    case "REFUNDED":
      return `↩️ Refunded${order.refundReference ? ` · Ref: ${order.refundReference}` : ""}`;
    case "EXPIRED":
      return "🛑 Expired";
    default:
      return order.status;
  }
}
