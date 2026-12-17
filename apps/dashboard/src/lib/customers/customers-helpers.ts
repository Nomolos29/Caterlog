import type {
  CustomerRecordItem,
  DiscountItem,
  OrderItem,
  VendorState,
} from "@/lib/types";
import {
  matchesUniversalDateFilter,
  type UniversalRecordFilterState,
} from "@/components/utility/universal-record-filter";

export type CustomerSegment = "VIP" | "Repeat" | "New";
export type CustomerSegmentFilter = "ALL" | CustomerSegment;
export type CustomerDetailTab = "overview" | "orders" | "notes";
export type BroadcastSegment =
  | "ALL"
  | "VIP"
  | "Repeat"
  | "New"
  | "PENDING_ORDERS";
export type BroadcastChannel = "WHATSAPP" | "INSTAGRAM" | "SMS";

export interface BroadcastReceipt {
  recipientCount: number;
  segment: string;
  channel: string;
}

export interface CustomerProfile {
  id: string;
  key: string;
  name: string;
  phone: string;
  email: string;
  location: string;
  firstOrderDate: string;
  lastOrderDate: string;
  lastOrderTimestamp: number;
  orderCount: number;
  totalSpentNaira: number;
  totalSpentFormatted: string;
  tag: CustomerSegment;
  hasWebsiteOrders: boolean;
  notes?: string;
  orders: OrderItem[];
}

export interface CustomersViewProps {
  orders: OrderItem[];
  dbCustomers?: CustomerRecordItem[];
  discounts?: DiscountItem[];
  onStateChange?: (state: VendorState) => void;
  onSelectOrder?: (order: OrderItem) => void;
  onNavigateToPaymentLinks?: (customerName: string) => void;
}

export interface CustomerSummaryStats {
  totalCustomers: number;
  repeatBuyers: number;
  repeatRatePercent: number;
  averageLtvNaira: number;
  vipCount: number;
  repeatOnlyCount: number;
  newCount: number;
  pendingOrdersCount: number;
}

export const DEFAULT_BROADCAST_MESSAGE =
  "Hello {name}! We just restocked our best-selling items and opened fresh weekend discounts. Tap below to reserve yours before stock runs out!";

export const ABANDONED_CART_TEMPLATE =
  "Hi {name}! Your reserved items are waiting for you. Complete your transfer before your stock hold expires or reply if you need assistance!";

export function aggregateCustomerProfiles(
  orders: OrderItem[],
  dbCustomers: CustomerRecordItem[],
): CustomerProfile[] {
  const customerMap = new Map<string, CustomerProfile>();

  // Sort oldest -> newest so firstOrderDate is first and lastOrderDate/location reflect the latest purchase
  const chronological = [...orders].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );

  for (const o of chronological) {
    const phone = o.customerPhone?.trim();
    if (!phone) continue;
    const cleanName = (o.customerName || "Customer").trim();
    const customerKey = `${phone}::${cleanName.toLowerCase()}`;
    const existing = customerMap.get(customerKey) ?? customerMap.get(phone);
    const orderTs = new Date(o.createdAt).getTime() || Date.now();
    const dateLabel = new Date(o.createdAt).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const isWebOrder = o.salesChannel === "WEB_STOREFRONT";
    const locationLabel = o.deliveryAddress || o.shippingZoneName || "Nigeria";

    if (existing) {
      existing.orderCount += 1;
      existing.totalSpentNaira += o.totalAmountNaira;
      existing.totalSpentFormatted = `₦${existing.totalSpentNaira.toLocaleString()}`;
      existing.orders.unshift(o);
      existing.name = cleanName || existing.name;
      existing.location = locationLabel;
      existing.lastOrderDate = dateLabel;
      existing.lastOrderTimestamp = Math.max(
        existing.lastOrderTimestamp,
        orderTs,
      );
      if (isWebOrder) existing.hasWebsiteOrders = true;
      if (existing.orderCount > 3) existing.tag = "VIP";
      else if (existing.orderCount > 1) existing.tag = "Repeat";
    } else {
      customerMap.set(customerKey, {
        id: `cust-${customerMap.size + 1}`,
        key: customerKey,
        name: cleanName,
        phone: o.customerPhone,
        email: cleanName
          ? `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@buyer.caterlog.shop`
          : "customer@buyer.caterlog.shop",
        location: locationLabel,
        tag: "New",
        firstOrderDate: dateLabel,
        lastOrderDate: dateLabel,
        lastOrderTimestamp: orderTs,
        orderCount: 1,
        totalSpentNaira: o.totalAmountNaira,
        totalSpentFormatted: o.totalAmountFormatted,
        hasWebsiteOrders: isWebOrder,
        orders: [o],
      });
    }
  }

  // Merge any persisted PostgreSQL Customer records that aren't already represented
  for (const dbc of dbCustomers) {
    const phone = dbc.whatsappPhone?.trim();
    if (!phone) continue;
    const cleanName = (dbc.name || phone).trim();
    const customerKey = `${phone}::${cleanName.toLowerCase()}`;
    const alreadyByKey = customerMap.get(customerKey);
    const alreadyByPhone = Array.from(customerMap.values()).find(
      (c) => c.phone === phone,
    );
    if (alreadyByKey || alreadyByPhone) {
      const target = alreadyByKey ?? alreadyByPhone!;
      if (
        dbc.defaultAddress &&
        (!target.location || target.location === "Nigeria")
      ) {
        target.location = dbc.defaultAddress;
      }
      if (dbc.email) target.email = dbc.email;
      if (dbc.notes) target.notes = dbc.notes;
      if (dbc.segmentOverride) target.tag = dbc.segmentOverride;
      continue;
    }

    const ts =
      new Date(dbc.lastOrderAt || dbc.firstSeenAt).getTime() || Date.now();
    const firstDateLabel = new Date(dbc.firstSeenAt).toLocaleDateString(
      "en-GB",
      {
        day: "2-digit",
        month: "short",
        year: "numeric",
      },
    );
    const lastDateLabel = new Date(
      dbc.lastOrderAt || dbc.firstSeenAt,
    ).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    customerMap.set(customerKey, {
      id: dbc.id,
      key: customerKey,
      name: cleanName,
      phone,
      email:
        dbc.email ||
        `${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@buyer.caterlog.shop`,
      location: dbc.defaultAddress || "Nigeria",
      tag:
        dbc.segmentOverride ||
        (dbc.totalOrdersCount > 3
          ? "VIP"
          : dbc.totalOrdersCount > 1
            ? "Repeat"
            : "New"),
      firstOrderDate: firstDateLabel,
      lastOrderDate: lastDateLabel,
      lastOrderTimestamp: ts,
      orderCount: dbc.totalOrdersCount,
      totalSpentNaira: dbc.lifetimeSpendNaira,
      totalSpentFormatted: dbc.lifetimeSpendFormatted,
      hasWebsiteOrders: false,
      notes: dbc.notes,
      orders: [],
    });
  }

  return Array.from(customerMap.values()).sort(
    (a, b) => b.lastOrderTimestamp - a.lastOrderTimestamp,
  );
}

export function filterCustomerProfiles(
  customers: CustomerProfile[],
  searchQuery: string,
  selectedTag: CustomerSegmentFilter,
  universalFilter: UniversalRecordFilterState,
): CustomerProfile[] {
  const q = searchQuery.toLowerCase();
  return customers.filter((c) => {
    const matchesSearch =
      c.name.toLowerCase().includes(q) ||
      c.phone.includes(searchQuery) ||
      c.location.toLowerCase().includes(q);
    const effectiveTag =
      universalFilter.group !== "ALL" ? universalFilter.group : selectedTag;
    const matchesTag = effectiveTag === "ALL" || c.tag === effectiveTag;
    const matchesDate =
      universalFilter.preset === "ALL" ||
      c.orders.some((o) =>
        matchesUniversalDateFilter(o.createdAt, universalFilter),
      ) ||
      matchesUniversalDateFilter(c.lastOrderDate, universalFilter);
    return matchesSearch && matchesTag && matchesDate;
  });
}

export function computeCustomerSummaryStats(
  customers: CustomerProfile[],
  orders: OrderItem[],
): CustomerSummaryStats {
  const totalCustomers = customers.length;
  const vipCount = customers.filter((c) => c.tag === "VIP").length;
  const repeatOnlyCount = customers.filter((c) => c.tag === "Repeat").length;
  const newCount = customers.filter((c) => c.tag === "New").length;
  const repeatBuyers = vipCount + repeatOnlyCount;
  const repeatRatePercent =
    totalCustomers === 0
      ? 0
      : Math.round((repeatBuyers / totalCustomers) * 100);
  const averageLtvNaira =
    totalCustomers === 0
      ? 0
      : Math.round(
          customers.reduce((acc, c) => acc + c.totalSpentNaira, 0) /
            totalCustomers,
        );
  const pendingOrdersCount = orders.filter(
    (o) => o.status === "PENDING_PAYMENT" || o.status === "PARTIALLY_PAID",
  ).length;

  return {
    totalCustomers,
    repeatBuyers,
    repeatRatePercent,
    averageLtvNaira,
    vipCount,
    repeatOnlyCount,
    newCount,
    pendingOrdersCount,
  };
}

export function exportCustomersToCsv(customers: CustomerProfile[]): void {
  const headers = [
    "Customer ID",
    "Name",
    "Phone",
    "Email",
    "Location",
    "Tag",
    "Total Orders",
    "Total Spent (NGN)",
  ];
  const rows = customers.map((c) => [
    c.id,
    `"${c.name}"`,
    c.phone,
    c.email,
    `"${c.location}"`,
    c.tag,
    c.orderCount,
    c.totalSpentNaira,
  ]);
  const csvContent =
    "data:text/csv;charset=utf-8," +
    [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `caterlog-customers-${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
