import type {
  BookingCatalogRules,
  BookingStatus,
  OrderItem,
  ProductItem,
  VendorState,
  WholesaleBookingItem,
} from "@/lib/types";
import type {
  SchedulerAppointmentItem,
  SchedulerAvailabilityItem,
  SchedulerServiceItem,
} from "@/hooks/use-bookings";
import type { StatusBadgeTone } from "@/components/utility";
import {
  matchesUniversalDateFilter,
  type UniversalRecordFilterState,
} from "@/components/utility/universal-record-filter";

export type { BookingStatus, WholesaleBookingItem };

export type BookingsMainTab =
  | "appointments"
  | "services"
  | "availability"
  | "wholesale";

export type AppointmentsDisplayMode = "table" | "agenda";
export type AppointmentDateScope = "ALL" | "TODAY" | "UPCOMING" | "PAST";
export type AppointmentSortBy =
  | "DATE_DESC"
  | "DATE_ASC"
  | "CREATED_DESC"
  | "VALUE_DESC";

export interface BookingsViewProps {
  vendorSlug?: string;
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

export interface SchedulerKpis {
  upcomingCount: number;
  todayCount: number;
  depositsCollectedNaira: number;
  pendingActionCount: number;
  activeServicesCount: number;
  totalServicesCount: number;
}

export interface ServiceFormDraft {
  id?: string;
  name: string;
  category: string;
  description: string;
  imageUrl: string;
  imageGallery: string[];
  durationMinutes: number;
  bufferMinutes: number;
  slotCapacity: number;
  priceNaira: number;
  depositNaira: number;
  depositHoldMinutes: number;
  minNoticeHours: number;
  maxAdvanceDays: number;
  cancelCutoffHours: number;
  useCustomHours: boolean;
  customHours: SchedulerAvailabilityItem[];
  locationType: "IN_STORE" | "ONLINE" | "HOME_VISIT";
  locationDetails: string;
  autoConfirm: boolean;
  isActive: boolean;
}

export interface NewAppointmentFormDraft {
  serviceId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  appointmentDate: string;
  startTime: string;
  partySize: number;
  notes: string;
  forceOverride: boolean;
}

export interface RescheduleFormDraft {
  id: string;
  bookingCode: string;
  serviceName: string;
  customerName: string;
  appointmentDate: string;
  startTime: string;
  notes: string;
  forceOverride: boolean;
  auditLog: NonNullable<SchedulerAppointmentItem["auditLog"]>;
}

export interface DateOverrideFormDraft {
  date: string;
  isClosed: boolean;
  startTime: string;
  endTime: string;
  reason: string;
}

export const DEFAULT_WEEKLY_AVAILABILITY: SchedulerAvailabilityItem[] = [
  {
    dayOfWeek: 0,
    dayLabel: "Sunday",
    startTime: "10:00",
    endTime: "16:00",
    breakStartTime: "",
    breakEndTime: "",
    isOpen: false,
  },
  {
    dayOfWeek: 1,
    dayLabel: "Monday",
    startTime: "09:00",
    endTime: "18:00",
    breakStartTime: "",
    breakEndTime: "",
    isOpen: true,
  },
  {
    dayOfWeek: 2,
    dayLabel: "Tuesday",
    startTime: "09:00",
    endTime: "18:00",
    breakStartTime: "",
    breakEndTime: "",
    isOpen: true,
  },
  {
    dayOfWeek: 3,
    dayLabel: "Wednesday",
    startTime: "09:00",
    endTime: "18:00",
    breakStartTime: "",
    breakEndTime: "",
    isOpen: true,
  },
  {
    dayOfWeek: 4,
    dayLabel: "Thursday",
    startTime: "09:00",
    endTime: "18:00",
    breakStartTime: "",
    breakEndTime: "",
    isOpen: true,
  },
  {
    dayOfWeek: 5,
    dayLabel: "Friday",
    startTime: "09:00",
    endTime: "18:00",
    breakStartTime: "",
    breakEndTime: "",
    isOpen: true,
  },
  {
    dayOfWeek: 6,
    dayLabel: "Saturday",
    startTime: "10:00",
    endTime: "17:00",
    breakStartTime: "",
    breakEndTime: "",
    isOpen: true,
  },
];

export const APPOINTMENT_LOCATION_OPTIONS = [
  { value: "ALL", label: "All Locations" },
  { value: "IN_STORE", label: "In-Store / Studio" },
  { value: "ONLINE", label: "Online / Video" },
  { value: "HOME_VISIT", label: "Home / On-Site Visit" },
];

export const APPOINTMENT_STATUS_OPTIONS = [
  { value: "ALL", label: "All Statuses" },
  { value: "DEPOSIT_PENDING", label: "Awaiting Deposit" },
  { value: "PENDING", label: "Pending Confirmation" },
  { value: "CONFIRMED", label: "Confirmed" },
  { value: "RESCHEDULED", label: "Rescheduled" },
  { value: "COMPLETED", label: "Completed" },
  { value: "NO_SHOW", label: "No-Show" },
  { value: "CANCELLED", label: "Cancelled" },
  { value: "EXPIRED", label: "Expired Hold" },
];

export const APPOINTMENT_DEPOSIT_OPTIONS = [
  { value: "ALL", label: "All Deposits" },
  { value: "PAID", label: "Deposit Paid" },
  { value: "PENDING", label: "Deposit Pending" },
  { value: "NONE", label: "No Deposit" },
  { value: "REFUNDED", label: "Refunded" },
  { value: "FORFEITED", label: "Forfeited" },
];

export const APPOINTMENT_DATE_SCOPE_OPTIONS: Array<{
  id: AppointmentDateScope;
  label: string;
}> = [
  { id: "ALL", label: "All Dates" },
  { id: "TODAY", label: "Today" },
  { id: "UPCOMING", label: "Upcoming" },
  { id: "PAST", label: "Past" },
];

export const APPOINTMENT_SORT_OPTIONS: Array<{
  value: AppointmentSortBy;
  label: string;
}> = [
  { value: "DATE_DESC", label: "Slot: Latest First" },
  { value: "DATE_ASC", label: "Slot: Soonest First" },
  { value: "CREATED_DESC", label: "Booked: Newest First" },
  { value: "VALUE_DESC", label: "Price: Highest First" },
];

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

export function getTodayLagosIso(): string {
  return new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function createEmptyServiceDraft(
  baseAvailability: SchedulerAvailabilityItem[] = DEFAULT_WEEKLY_AVAILABILITY,
): ServiceFormDraft {
  return {
    name: "",
    category: "",
    description: "",
    imageUrl: "",
    imageGallery: [],
    durationMinutes: 60,
    bufferMinutes: 15,
    slotCapacity: 1,
    priceNaira: 15000,
    depositNaira: 5000,
    depositHoldMinutes: 30,
    minNoticeHours: 2,
    maxAdvanceDays: 60,
    cancelCutoffHours: 12,
    useCustomHours: false,
    customHours: baseAvailability.map((r) => ({
      ...r,
      breakStartTime: r.breakStartTime || "",
      breakEndTime: r.breakEndTime || "",
    })),
    locationType: "IN_STORE",
    locationDetails: "",
    autoConfirm: true,
    isActive: true,
  };
}

export function serviceItemToDraft(
  svc: SchedulerServiceItem,
  baseAvailability: SchedulerAvailabilityItem[] = DEFAULT_WEEKLY_AVAILABILITY,
): ServiceFormDraft {
  const hasCustom =
    Array.isArray(svc.customHours) && svc.customHours.length > 0;
  return {
    id: svc.id,
    name: svc.name,
    category: svc.category || "",
    description: svc.description || "",
    imageUrl: svc.imageUrl || "",
    imageGallery: Array.isArray(svc.imageGallery) ? svc.imageGallery : [],
    durationMinutes: svc.durationMinutes,
    bufferMinutes: svc.bufferMinutes,
    slotCapacity: svc.slotCapacity,
    priceNaira: svc.priceNaira,
    depositNaira: svc.depositNaira,
    depositHoldMinutes: svc.depositHoldMinutes || 30,
    minNoticeHours: svc.minNoticeHours ?? 2,
    maxAdvanceDays: svc.maxAdvanceDays ?? 60,
    cancelCutoffHours: svc.cancelCutoffHours ?? 12,
    useCustomHours: hasCustom,
    customHours: (hasCustom ? svc.customHours! : baseAvailability).map((r) => ({
      ...r,
      breakStartTime: r.breakStartTime || "",
      breakEndTime: r.breakEndTime || "",
    })),
    locationType: svc.locationType,
    locationDetails: svc.locationDetails || "",
    autoConfirm: svc.autoConfirm,
    isActive: svc.isActive,
  };
}

export function createEmptyNewAppointmentDraft(
  firstServiceId = "",
): NewAppointmentFormDraft {
  return {
    serviceId: firstServiceId,
    customerName: "",
    customerPhone: "+234",
    customerEmail: "",
    appointmentDate: getTodayLagosIso(),
    startTime: "10:00",
    partySize: 1,
    notes: "",
    forceOverride: false,
  };
}

export function createDefaultDateOverrideDraft(): DateOverrideFormDraft {
  return {
    date: getTodayLagosIso(),
    isClosed: true,
    startTime: "10:00",
    endTime: "16:00",
    reason: "",
  };
}

export function formatLocationLabel(
  loc: "IN_STORE" | "ONLINE" | "HOME_VISIT",
): string {
  if (loc === "ONLINE") return "Online / Video";
  if (loc === "HOME_VISIT") return "Home / On-Site";
  return "In-Store";
}

export function resolveAppointmentStatusTone(
  status: SchedulerAppointmentItem["status"],
): StatusBadgeTone {
  switch (status) {
    case "CONFIRMED":
    case "COMPLETED":
      return "success";
    case "RESCHEDULED":
      return "info";
    case "PENDING":
    case "DEPOSIT_PENDING":
      return "warning";
    case "CANCELLED":
    case "NO_SHOW":
    case "EXPIRED":
      return "danger";
    default:
      return "neutral";
  }
}

export function resolveDepositStatusTone(
  depositStatus: SchedulerAppointmentItem["depositStatus"],
): StatusBadgeTone {
  switch (depositStatus) {
    case "PAID":
      return "emerald";
    case "PENDING":
      return "warning";
    case "FORFEITED":
      return "danger";
    case "REFUNDED":
    case "NONE":
    default:
      return "neutral";
  }
}

export function buildPublicAppointmentUrl(bookingCode: string): string {
  const origin =
    typeof window !== "undefined"
      ? window.location.origin
      : "https://caterlog.store";
  return `${origin}/book/${encodeURIComponent(bookingCode)}`;
}

export function computeSchedulerKpis(
  appointments: SchedulerAppointmentItem[],
  services: SchedulerServiceItem[],
): SchedulerKpis {
  const today = getTodayLagosIso();
  const activeStatuses = new Set([
    "PENDING",
    "DEPOSIT_PENDING",
    "CONFIRMED",
    "RESCHEDULED",
  ]);
  const upcomingCount = appointments.filter(
    (a) => a.appointmentDate >= today && activeStatuses.has(a.status),
  ).length;
  const todayCount = appointments.filter(
    (a) => a.appointmentDate === today && activeStatuses.has(a.status),
  ).length;
  const depositsCollectedNaira = appointments
    .filter(
      (a) =>
        a.depositStatus === "PAID" || a.depositStatus === "FORFEITED",
    )
    .reduce((sum, a) => sum + (a.depositPaidNaira || 0), 0);
  const pendingActionCount = appointments.filter(
    (a) => a.status === "PENDING" || a.status === "DEPOSIT_PENDING",
  ).length;
  const activeServicesCount = services.filter((s) => s.isActive).length;

  return {
    upcomingCount,
    todayCount,
    depositsCollectedNaira,
    pendingActionCount,
    activeServicesCount,
    totalServicesCount: services.length,
  };
}

export function filterAndSortAppointments(
  appointments: SchedulerAppointmentItem[],
  params: {
    searchQuery: string;
    dateScope: AppointmentDateScope;
    serviceFilter: string;
    depositFilter: string;
    sortBy: AppointmentSortBy;
    universalFilter: UniversalRecordFilterState;
  },
): SchedulerAppointmentItem[] {
  const today = getTodayLagosIso();
  const q = params.searchQuery.trim().toLowerCase();

  const filtered = appointments.filter((a) => {
    // Universal filter: group = status, channel = locationType
    if (
      params.universalFilter.group !== "ALL" &&
      a.status !== params.universalFilter.group
    ) {
      return false;
    }
    if (
      params.universalFilter.channel !== "ALL" &&
      a.locationType !== params.universalFilter.channel
    ) {
      return false;
    }
    if (
      params.universalFilter.preset !== "ALL" &&
      !matchesUniversalDateFilter(
        `${a.appointmentDate}T12:00:00`,
        params.universalFilter,
      )
    ) {
      return false;
    }

    // Date scope pill
    if (params.dateScope === "TODAY" && a.appointmentDate !== today) {
      return false;
    }
    if (params.dateScope === "UPCOMING" && a.appointmentDate < today) {
      return false;
    }
    if (params.dateScope === "PAST" && a.appointmentDate >= today) {
      return false;
    }

    // Service filter
    if (
      params.serviceFilter !== "ALL" &&
      a.serviceId !== params.serviceFilter
    ) {
      return false;
    }

    // Deposit status filter
    if (
      params.depositFilter !== "ALL" &&
      a.depositStatus !== params.depositFilter
    ) {
      return false;
    }

    if (!q) return true;
    return (
      a.bookingCode.toLowerCase().includes(q) ||
      a.customerName.toLowerCase().includes(q) ||
      a.customerPhone.toLowerCase().includes(q) ||
      (a.customerEmail || "").toLowerCase().includes(q) ||
      a.serviceName.toLowerCase().includes(q) ||
      (a.invoiceReference || "").toLowerCase().includes(q)
    );
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    if (params.sortBy === "DATE_ASC") {
      return `${a.appointmentDate}T${a.startTime}`.localeCompare(
        `${b.appointmentDate}T${b.startTime}`,
      );
    }
    if (params.sortBy === "CREATED_DESC") {
      return (b.createdAt || "").localeCompare(a.createdAt || "");
    }
    if (params.sortBy === "VALUE_DESC") {
      return (b.priceNaira || 0) - (a.priceNaira || 0);
    }
    return `${b.appointmentDate}T${b.startTime}`.localeCompare(
      `${a.appointmentDate}T${a.startTime}`,
    );
  });

  return sorted;
}

export function buildWeekAgendaDays(
  anchorDateIso: string,
): Array<{ iso: string; weekdayShort: string; dayNum: string; isToday: boolean }> {
  const today = getTodayLagosIso();
  const [y, m, d] = anchorDateIso.split("-").map(Number);
  const anchorUtc = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  const dow = anchorUtc.getUTCDay(); // 0=Sun
  const sundayUtc = new Date(anchorUtc.getTime() - dow * 86_400_000);
  const shortLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return Array.from({ length: 7 }, (_, idx) => {
    const dt = new Date(sundayUtc.getTime() + idx * 86_400_000);
    const iso = dt.toISOString().slice(0, 10);
    return {
      iso,
      weekdayShort: shortLabels[idx] || "",
      dayNum: iso.slice(5),
      isToday: iso === today,
    };
  });
}

export function exportAppointmentsToCsv(
  appointments: SchedulerAppointmentItem[],
): void {
  if (typeof window === "undefined") return;
  const escapeCsv = (val: unknown) => {
    const str = String(val ?? "");
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headers = [
    "Booking Code",
    "Date",
    "Start Time",
    "End Time",
    "Service",
    "Category",
    "Location",
    "Customer Name",
    "Customer Phone",
    "Customer Email",
    "Party Size",
    "Status",
    "Checked In At",
    "Price (NGN)",
    "Deposit Due (NGN)",
    "Deposit Status",
    "Deposit Paid (NGN)",
    "Balance Due (NGN)",
    "Payment Reference",
    "Invoice Reference",
    "Notes",
  ];

  const rows = appointments.map((a) =>
    [
      a.bookingCode,
      a.appointmentDate,
      a.startTime,
      a.endTime,
      a.serviceName,
      a.serviceCategory,
      a.locationType,
      a.customerName,
      a.customerPhone,
      a.customerEmail,
      a.partySize,
      a.status,
      a.checkedInAt || "",
      a.priceNaira,
      a.depositNaira,
      a.depositStatus,
      a.depositPaidNaira,
      a.remainingBalanceNaira,
      a.paymentReference,
      a.invoiceReference,
      a.notes,
    ]
      .map(escapeCsv)
      .join(","),
  );

  const csvContent = [headers.join(","), ...rows].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `caterlog-appointments-${getTodayLagosIso()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

// ── Pre-Order & Wholesale Deposit Bookings Helpers ───────────────────────────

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
