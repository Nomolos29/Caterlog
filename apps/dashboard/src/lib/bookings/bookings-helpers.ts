import type {
  BookingCatalogRules,
  BookingStatus,
  OrderItem,
  ProductItem,
  VendorState,
  WholesaleBookingItem,
} from "@/lib/types";
import {
  matchesUniversalDateFilter,
  type UniversalRecordFilterState,
} from "@/components/utility/universal-record-filter";

export type { BookingStatus, WholesaleBookingItem };

export interface BookingsViewProps {
  products: ProductItem[];
  orders?: OrderItem[];
  dbBookings?: WholesaleBookingItem[];
  bookingCatalogRules?: BookingCatalogRules;
  onStateChange?: (state: VendorState) => void;
  onNavigateToProducts?: () => void;
  onNavigateToPayments?: () => void;
  onNavigateToLegalSettings?: () => void;
  onOpenTour?: () => void;
}

export interface BookingsKpis {
  totalPipelineValue: number;
  depositsCollected: number;
  totalUnitsReserved: number;
  pendingApprovalCount: number;
}

export const BOOKING_CHANNEL_OPTIONS = [
  { value: "ALL", label: "All Channels" },
  { value: "PORTAL", label: "Storefront / Portal" },
  { value: "WHATSAPP", label: "WhatsApp" },
  { value: "INSTAGRAM", label: "Instagram" },
  { value: "FACEBOOK", label: "Facebook" },
];

export const BOOKING_STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "REQUESTED", label: "Requested" },
  { value: "DEPOSIT_PENDING", label: "Awaiting Deposit" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "DEPOSIT_PAID", label: "Deposit Paid" },
  { value: "READY_FOR_DISPATCH", label: "Ready for Dispatch" },
  { value: "FULFILLED", label: "Fulfilled" },
  { value: "CANCELLED", label: "Cancelled" },
];

export function computeBookingsKpis(
  bookings: WholesaleBookingItem[],
): BookingsKpis {
  const activeList = bookings.filter((b) => b.status !== "CANCELLED");
  const totalPipelineValue = activeList.reduce(
    (acc, b) => acc + b.totalAmountNaira,
    0,
  );
  const depositsCollected = activeList.reduce(
    (acc, b) => acc + b.depositPaidNaira,
    0,
  );
  const totalUnitsReserved = activeList
    .filter(
      (b) =>
        b.status === "CONFIRMED" ||
        b.status === "DEPOSIT_PAID" ||
        b.status === "READY_FOR_DISPATCH",
    )
    .reduce((acc, b) => acc + b.quantity, 0);
  const pendingApprovalCount = bookings.filter(
    (b) => b.status === "REQUESTED",
  ).length;

  return {
    totalPipelineValue,
    depositsCollected,
    totalUnitsReserved,
    pendingApprovalCount,
  };
}

export function buildBookingStatusTabs(bookings: WholesaleBookingItem[]) {
  return [
    { id: "ALL", label: "All Bookings", badge: bookings.length },
    {
      id: "REQUESTED",
      label: "Requested",
      badge: bookings.filter((b) => b.status === "REQUESTED").length,
    },
    {
      id: "CONFIRMED",
      label: "Confirmed",
      badge: bookings.filter((b) => b.status === "CONFIRMED").length,
    },
    {
      id: "DEPOSIT_PAID",
      label: "Deposit Paid",
      badge: bookings.filter((b) => b.status === "DEPOSIT_PAID").length,
    },
    {
      id: "READY_FOR_DISPATCH",
      label: "Ready for Dispatch",
      badge: bookings.filter((b) => b.status === "READY_FOR_DISPATCH").length,
    },
    {
      id: "FULFILLED",
      label: "Fulfilled",
      badge: bookings.filter((b) => b.status === "FULFILLED").length,
    },
    {
      id: "CANCELLED",
      label: "Cancelled",
      badge: bookings.filter((b) => b.status === "CANCELLED").length,
    },
  ];
}

export function filterWholesaleBookings(
  bookings: WholesaleBookingItem[],
  statusFilter: string,
  searchQuery: string,
  universalFilter: UniversalRecordFilterState,
): WholesaleBookingItem[] {
  const q = searchQuery.toLowerCase();
  return bookings.filter((b) => {
    const effectiveStatus =
      universalFilter.group !== "ALL" ? universalFilter.group : statusFilter;
    const matchStatus =
      effectiveStatus === "ALL" || b.status === effectiveStatus;
    const matchChannel =
      universalFilter.channel === "ALL" ||
      (b.channel || "PORTAL") === universalFilter.channel;
    const matchDate =
      universalFilter.preset === "ALL" ||
      matchesUniversalDateFilter(b.requestedAt, universalFilter) ||
      matchesUniversalDateFilter(b.targetDeliveryDate, universalFilter);
    const matchSearch =
      q === "" ||
      b.reference.toLowerCase().includes(q) ||
      b.clientName.toLowerCase().includes(q) ||
      Boolean(
        b.clientOrganization &&
          b.clientOrganization.toLowerCase().includes(q),
      ) ||
      b.productName.toLowerCase().includes(q);
    return matchStatus && matchChannel && matchDate && matchSearch;
  });
}
