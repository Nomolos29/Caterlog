import crypto from "node:crypto";
import { formatNaira, nairaToKobo } from "@caterlog/commerce-core";
import { prisma } from "@caterlog/database";

export type AppointmentStatusValue =
  | "DEPOSIT_PENDING"
  | "PENDING"
  | "CONFIRMED"
  | "RESCHEDULED"
  | "COMPLETED"
  | "CANCELLED"
  | "NO_SHOW"
  | "EXPIRED";

export type AppointmentDepositStatusValue =
  | "NONE"
  | "PENDING"
  | "PAID"
  | "REFUNDED"
  | "FORFEITED";

export type ServiceLocationType = "IN_STORE" | "ONLINE" | "HOME_VISIT";

export interface AppointmentAuditEntry {
  at: string;
  actor: "CUSTOMER" | "VENDOR" | "SYSTEM";
  action: string;
  note?: string;
}

export interface SerializedAvailabilityRule {
  id?: string;
  dayOfWeek: number;
  dayLabel: string;
  startTime: string;
  endTime: string;
  breakStartTime: string;
  breakEndTime: string;
  isOpen: boolean;
}

export interface SerializedDateOverride {
  id: string;
  date: string;
  isClosed: boolean;
  startTime: string;
  endTime: string;
  reason: string;
}

export interface SerializedServiceOffering {
  id: string;
  vendorId: string;
  name: string;
  category: string;
  description: string;
  imageUrl: string;
  imageGallery: string[];
  durationMinutes: number;
  bufferMinutes: number;
  slotCapacity: number;
  priceKobo: string;
  priceNaira: number;
  priceFormatted: string;
  depositKobo: string;
  depositNaira: number;
  depositFormatted: string;
  requiresDeposit: boolean;
  depositHoldMinutes: number;
  minNoticeHours: number;
  maxAdvanceDays: number;
  cancelCutoffHours: number;
  customHours: SerializedAvailabilityRule[] | null;
  locationType: ServiceLocationType;
  locationDetails: string;
  autoConfirm: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface ComputedTimeSlot {
  startTime: string;
  endTime: string;
  label: string;
  capacity: number;
  booked: number;
  remaining: number;
  available: boolean;
  unavailableReason?: "PAST_OR_NOTICE" | "HORIZON" | "BREAK" | "FULL";
}

export interface SerializedServiceAppointment {
  id: string;
  vendorId: string;
  serviceId: string;
  customerId: string | null;
  serviceName: string;
  serviceImageUrl: string;
  serviceCategory: string;
  durationMinutes: number;
  bufferMinutes: number;
  cancelCutoffHours: number;
  locationType: ServiceLocationType;
  locationDetails: string;
  bookingCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  timezone: string;
  partySize: number;
  status: AppointmentStatusValue;
  priceKobo: string;
  priceNaira: number;
  priceFormatted: string;
  depositKobo: string;
  depositNaira: number;
  depositFormatted: string;
  depositStatus: AppointmentDepositStatusValue;
  depositPaidKobo: string;
  depositPaidNaira: number;
  depositPaidFormatted: string;
  remainingBalanceNaira: number;
  remainingBalanceFormatted: string;
  depositPaidAt?: string;
  depositExpiresAt?: string;
  paymentMethod: string;
  paymentReference: string;
  invoiceReference: string;
  virtualAccountNumber: string;
  virtualBankName: string;
  virtualAccountName: string;
  depositRefundedAt?: string;
  depositForfeitedAt?: string;
  checkedInAt?: string;
  auditLog: AppointmentAuditEntry[];
  notes: string;
  cancelReason: string;
  rescheduleCount: number;
  confirmedAt?: string;
  cancelledAt?: string;
  createdAt: string;
  updatedAt: string;
  canManage?: boolean;
  customerSummary?: {
    id: string;
    totalOrdersCount: number;
    lifetimeSpendNaira: number;
    lifetimeSpendFormatted: string;
    isVerifiedCustomer: boolean;
  } | null;
  vendor?: {
    slug: string;
    businessName: string;
    whatsappPhone?: string | null;
    baseCity?: string | null;
    baseState?: string | null;
  };
}

const DAY_LABELS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// ── Public Anti-Abuse Sliding Window Rate Limiter ──────────────────────────

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function checkPublicAppointmentRateLimit(
  bucketKey: string,
  maxRequests = 15,
  windowMs = 60_000,
) {
  const now = Date.now();
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets) {
      if (v.resetAt <= now) rateBuckets.delete(k);
    }
  }
  const entry = rateBuckets.get(bucketKey);
  if (!entry || entry.resetAt <= now) {
    rateBuckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
    return;
  }
  entry.count += 1;
  if (entry.count > maxRequests) {
    throw schedulerError(
      429,
      "Too many booking requests from this device. Please wait a minute and try again.",
    );
  }
}

function schedulerError(status: number, message: string): Error {
  return Object.assign(new Error(message), { status, statusCode: status });
}

function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

function getCustomerTokenSecret(): string {
  return (
    process.env.SESSION_SECRET ||
    process.env.JWT_SECRET ||
    process.env.DATABASE_URL ||
    "caterlog-appointment-access-secret-v1"
  );
}

export function normalizeCustomerPhone(raw: string): string {
  const trimmed = (raw || "").trim();
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) {
    throw schedulerError(
      400,
      "Please enter a valid phone number (e.g. +2348031234567 or 08031234567).",
    );
  }
  if (digits.length === 11 && digits.startsWith("0")) {
    return `+234${digits.slice(1)}`;
  }
  if (digits.length === 13 && digits.startsWith("234")) {
    return `+${digits}`;
  }
  return `+${digits}`;
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length <= 4) return phone;
  return `+${digits.slice(0, 3)}•••••${digits.slice(-4)}`;
}

function signCustomerAccessToken(normalizedPhone: string): {
  token: string;
  expiresAt: string;
} {
  const exp = Date.now() + 24 * 60 * 60 * 1000;
  const payloadB64 = Buffer.from(
    JSON.stringify({ phone: normalizedPhone, exp }),
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getCustomerTokenSecret())
    .update(payloadB64)
    .digest("base64url");
  return {
    token: `${payloadB64}.${sig}`,
    expiresAt: new Date(exp).toISOString(),
  };
}

export function verifyCustomerAccessToken(
  token?: string | null,
): { phone: string; exp: number } | null {
  if (!token || !token.includes(".")) return null;
  const [payloadB64, sig] = token.trim().split(".");
  if (!payloadB64 || !sig) return null;
  const expectedSig = crypto
    .createHmac("sha256", getCustomerTokenSecret())
    .update(payloadB64)
    .digest("base64url");
  try {
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8"),
    ) as { phone?: string; exp?: number };
    if (
      !parsed?.phone ||
      typeof parsed.exp !== "number" ||
      parsed.exp <= Date.now()
    ) {
      return null;
    }
    return { phone: parsed.phone, exp: parsed.exp };
  } catch {
    return null;
  }
}

function hasAppointmentManageAccess(params: {
  storedManageTokenHash: string | null;
  storedCustomerPhone: string;
  manageToken?: string | null;
  customerAccessToken?: string | null;
}): boolean {
  if (params.manageToken && params.storedManageTokenHash) {
    const candidateHash = sha256Hex(params.manageToken.trim());
    try {
      const a = Buffer.from(candidateHash, "hex");
      const b = Buffer.from(params.storedManageTokenHash, "hex");
      if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
        return true;
      }
    } catch {
      // Fall through
    }
  }

  const verifiedOtpSession = verifyCustomerAccessToken(
    params.customerAccessToken,
  );
  if (verifiedOtpSession) {
    try {
      const normalizedStored = normalizeCustomerPhone(
        params.storedCustomerPhone,
      );
      if (verifiedOtpSession.phone === normalizedStored) return true;
    } catch {
      if (verifiedOtpSession.phone === params.storedCustomerPhone.trim()) {
        return true;
      }
    }
  }

  return false;
}

function assertAppointmentManageAccess(params: {
  storedManageTokenHash: string | null;
  storedCustomerPhone: string;
  manageToken?: string | null;
  customerAccessToken?: string | null;
}) {
  if (!hasAppointmentManageAccess(params)) {
    throw schedulerError(
      401,
      "Verification required: verify your phone via 6-digit OTP or open your original booking link to modify this appointment.",
    );
  }
}

function appendAuditEntry(
  existing: unknown,
  entry: Omit<AppointmentAuditEntry, "at">,
): AppointmentAuditEntry[] {
  const list: AppointmentAuditEntry[] = Array.isArray(existing)
    ? (existing as AppointmentAuditEntry[])
    : [];
  return [
    ...list,
    {
      at: new Date().toISOString(),
      ...entry,
    },
  ].slice(-40);
}

function buildDeterministicVirtualNuban(seed: string): string {
  const hash = crypto.createHash("sha256").update(seed).digest();
  let digits = "80";
  for (let i = 0; i < 8; i++) {
    digits += String(hash[i]! % 10);
  }
  return digits;
}

export function buildDefaultAvailabilityRules(): Array<{
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  breakStartTime: string;
  breakEndTime: string;
  isOpen: boolean;
}> {
  return [
    { dayOfWeek: 0, startTime: "10:00", endTime: "16:00", breakStartTime: "", breakEndTime: "", isOpen: false },
    { dayOfWeek: 1, startTime: "09:00", endTime: "17:00", breakStartTime: "", breakEndTime: "", isOpen: true },
    { dayOfWeek: 2, startTime: "09:00", endTime: "17:00", breakStartTime: "", breakEndTime: "", isOpen: true },
    { dayOfWeek: 3, startTime: "09:00", endTime: "17:00", breakStartTime: "", breakEndTime: "", isOpen: true },
    { dayOfWeek: 4, startTime: "09:00", endTime: "17:00", breakStartTime: "", breakEndTime: "", isOpen: true },
    { dayOfWeek: 5, startTime: "09:00", endTime: "17:00", breakStartTime: "", breakEndTime: "", isOpen: true },
    { dayOfWeek: 6, startTime: "10:00", endTime: "16:00", breakStartTime: "", breakEndTime: "", isOpen: true },
  ];
}

function parseTimeMinutes(hhmm?: string | null): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm || "").trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return null;
  return h * 60 + min;
}

function formatTimeMinutes(totalMinutes: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMinutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function formatHumanTime(hhmm: string): string {
  const mins = parseTimeMinutes(hhmm);
  if (mins === null) return hhmm;
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

function parseDateDayOfWeek(dateIso: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test((dateIso || "").trim())) return null;
  const [y, mo, d] = dateIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y!, mo! - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== mo! - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt.getUTCDay();
}

/** Converts a YYYY-MM-DD + HH:MM in Africa/Lagos (UTC+1) to epoch milliseconds. */
function slotToEpochMsLagos(dateIso: string, hhmm: string): number {
  const [y, mo, d] = dateIso.split("-").map(Number);
  const mins = parseTimeMinutes(hhmm) ?? 0;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return Date.UTC(y!, mo! - 1, d!, h - 1, m, 0);
}

function getTodayLagosDate(): string {
  const lagosMs = Date.now() + 60 * 60 * 1000;
  return new Date(lagosMs).toISOString().slice(0, 10);
}

function assertOutsideCutoffWindow(
  appointmentDate: string,
  startTime: string,
  cancelCutoffHours: number,
  verb: "reschedule" | "cancel",
) {
  const cutoff = Math.max(0, cancelCutoffHours || 0);
  if (cutoff <= 0) return;
  const slotMs = slotToEpochMsLagos(appointmentDate, startTime);
  const hoursRemaining = (slotMs - Date.now()) / (60 * 60 * 1000);
  if (hoursRemaining < cutoff) {
    throw schedulerError(
      400,
      `Self-service ${verb} closes ${cutoff} hour(s) before your appointment. Please contact the merchant directly.`,
    );
  }
}

function generateBookingCode(): string {
  const alphabet = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  const bytes = crypto.randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += alphabet[bytes[i]! % alphabet.length]!;
  }
  return `APT-${code}`;
}

export async function expireOverdueDepositAppointments(vendorId?: string) {
  await prisma.serviceAppointment
    .updateMany({
      where: {
        ...(vendorId ? { vendorId } : {}),
        status: "DEPOSIT_PENDING",
        depositExpiresAt: { lte: new Date() },
      },
      data: {
        status: "EXPIRED",
      },
    })
    .catch(() => {});
}

function serializeRule(row: {
  id?: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  breakStartTime?: string | null;
  breakEndTime?: string | null;
  isOpen: boolean;
}): SerializedAvailabilityRule {
  return {
    id: row.id,
    dayOfWeek: row.dayOfWeek,
    dayLabel: DAY_LABELS[row.dayOfWeek] || `Day ${row.dayOfWeek}`,
    startTime: row.startTime,
    endTime: row.endTime,
    breakStartTime: (row.breakStartTime || "").trim(),
    breakEndTime: (row.breakEndTime || "").trim(),
    isOpen: row.isOpen,
  };
}

function serializeDateOverride(row: {
  id: string;
  date: string;
  isClosed: boolean;
  startTime: string | null;
  endTime: string | null;
  reason: string | null;
}): SerializedDateOverride {
  return {
    id: row.id,
    date: row.date,
    isClosed: row.isClosed,
    startTime: row.startTime ?? "09:00",
    endTime: row.endTime ?? "17:00",
    reason: row.reason ?? "",
  };
}

function parseCustomHoursJson(raw: unknown): SerializedAvailabilityRule[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const valid = raw
    .filter((item) => item && typeof item === "object")
    .map((item) => {
      const r = item as Record<string, unknown>;
      const dow = Math.round(Number(r.dayOfWeek ?? 0));
      return serializeRule({
        dayOfWeek: Math.max(0, Math.min(6, dow)),
        startTime: typeof r.startTime === "string" ? r.startTime : "09:00",
        endTime: typeof r.endTime === "string" ? r.endTime : "17:00",
        breakStartTime:
          typeof r.breakStartTime === "string" ? r.breakStartTime : "",
        breakEndTime: typeof r.breakEndTime === "string" ? r.breakEndTime : "",
        isOpen: Boolean(r.isOpen),
      });
    });
  return valid.length > 0 ? valid : null;
}

function serializeService(row: {
  id: string;
  vendorId: string;
  name: string;
  category?: string | null;
  description: string | null;
  imageUrl?: string | null;
  imageGallery?: string[];
  durationMinutes: number;
  bufferMinutes: number;
  slotCapacity: number;
  priceKobo: bigint;
  depositKobo: bigint;
  depositHoldMinutes?: number;
  minNoticeHours?: number;
  maxAdvanceDays?: number;
  cancelCutoffHours?: number;
  customHours?: unknown;
  locationType: string;
  locationDetails: string | null;
  autoConfirm: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}): SerializedServiceOffering {
  const loc = (
    ["IN_STORE", "ONLINE", "HOME_VISIT"].includes(row.locationType)
      ? row.locationType
      : "IN_STORE"
  ) as ServiceLocationType;

  const primaryImg = (row.imageUrl || "").trim();
  const galleryRaw = Array.isArray(row.imageGallery)
    ? row.imageGallery.map((u) => (u || "").trim()).filter(Boolean)
    : [];
  const dedupedGallery = Array.from(
    new Set([primaryImg, ...galleryRaw].filter(Boolean)),
  );

  return {
    id: row.id,
    vendorId: row.vendorId,
    name: row.name,
    category: (row.category || "").trim(),
    description: row.description ?? "",
    imageUrl: primaryImg || dedupedGallery[0] || "",
    imageGallery: dedupedGallery,
    durationMinutes: row.durationMinutes,
    bufferMinutes: row.bufferMinutes,
    slotCapacity: row.slotCapacity,
    priceKobo: row.priceKobo.toString(),
    priceNaira: Math.round(Number(row.priceKobo) / 100),
    priceFormatted: row.priceKobo > 0n ? formatNaira(row.priceKobo) : "Free",
    depositKobo: row.depositKobo.toString(),
    depositNaira: Math.round(Number(row.depositKobo) / 100),
    depositFormatted: formatNaira(row.depositKobo),
    requiresDeposit: row.depositKobo > 0n,
    depositHoldMinutes: row.depositHoldMinutes ?? 30,
    minNoticeHours: row.minNoticeHours ?? 2,
    maxAdvanceDays: row.maxAdvanceDays ?? 60,
    cancelCutoffHours: row.cancelCutoffHours ?? 12,
    customHours: parseCustomHoursJson(row.customHours),
    locationType: loc,
    locationDetails: row.locationDetails ?? "",
    autoConfirm: row.autoConfirm,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function serializeAppointment(
  row: {
    id: string;
    vendorId: string;
    serviceId: string;
    customerId?: string | null;
    bookingCode: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string | null;
    appointmentDate: string;
    startTime: string;
    endTime: string;
    timezone?: string | null;
    partySize: number;
    status: string;
    priceKobo: bigint;
    depositKobo: bigint;
    depositStatus?: string;
    depositPaidKobo?: bigint;
    depositPaidAt?: Date | null;
    depositExpiresAt?: Date | null;
    paymentMethod?: string | null;
    paymentReference?: string | null;
    invoiceReference?: string | null;
    virtualAccountNumber?: string | null;
    virtualBankName?: string | null;
    virtualAccountName?: string | null;
    depositRefundedAt?: Date | null;
    depositForfeitedAt?: Date | null;
    checkedInAt?: Date | null;
    auditLog?: unknown;
    notes: string | null;
    cancelReason: string | null;
    rescheduleCount: number;
    confirmedAt: Date | null;
    cancelledAt: Date | null;
    createdAt: Date;
    updatedAt: Date;
    service: {
      name: string;
      category?: string | null;
      imageUrl?: string | null;
      durationMinutes: number;
      bufferMinutes?: number;
      cancelCutoffHours?: number;
      locationType: string;
      locationDetails: string | null;
    };
    customer?: {
      id: string;
      totalOrdersCount: number;
      lifetimeSpendKobo: bigint;
    } | null;
    vendor?: {
      slug: string;
      businessName: string;
      whatsappPhone: string | null;
      baseCity: string | null;
      baseState: string | null;
    };
  },
  canManage?: boolean,
): SerializedServiceAppointment {
  const loc = (
    ["IN_STORE", "ONLINE", "HOME_VISIT"].includes(row.service.locationType)
      ? row.service.locationType
      : "IN_STORE"
  ) as ServiceLocationType;

  const depositPaidKobo = row.depositPaidKobo ?? 0n;
  const remainingKobo =
    row.priceKobo > depositPaidKobo ? row.priceKobo - depositPaidKobo : 0n;

  return {
    id: row.id,
    vendorId: row.vendorId,
    serviceId: row.serviceId,
    customerId: row.customerId ?? null,
    serviceName: row.service.name,
    serviceImageUrl: (row.service.imageUrl || "").trim(),
    serviceCategory: (row.service.category || "").trim(),
    durationMinutes: row.service.durationMinutes,
    bufferMinutes: row.service.bufferMinutes ?? 0,
    cancelCutoffHours: row.service.cancelCutoffHours ?? 12,
    locationType: loc,
    locationDetails: row.service.locationDetails ?? "",
    bookingCode: row.bookingCode,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    customerEmail: row.customerEmail ?? "",
    appointmentDate: row.appointmentDate,
    startTime: row.startTime,
    endTime: row.endTime,
    timezone: row.timezone || "Africa/Lagos",
    partySize: row.partySize,
    status: row.status as AppointmentStatusValue,
    priceKobo: row.priceKobo.toString(),
    priceNaira: Math.round(Number(row.priceKobo) / 100),
    priceFormatted: row.priceKobo > 0n ? formatNaira(row.priceKobo) : "Free",
    depositKobo: row.depositKobo.toString(),
    depositNaira: Math.round(Number(row.depositKobo) / 100),
    depositFormatted: formatNaira(row.depositKobo),
    depositStatus: (row.depositStatus ||
      (row.depositKobo > 0n ? "PENDING" : "NONE")) as AppointmentDepositStatusValue,
    depositPaidKobo: depositPaidKobo.toString(),
    depositPaidNaira: Math.round(Number(depositPaidKobo) / 100),
    depositPaidFormatted: formatNaira(depositPaidKobo),
    remainingBalanceNaira: Math.round(Number(remainingKobo) / 100),
    remainingBalanceFormatted: formatNaira(remainingKobo),
    depositPaidAt: row.depositPaidAt?.toISOString(),
    depositExpiresAt: row.depositExpiresAt?.toISOString(),
    paymentMethod: row.paymentMethod ?? "",
    paymentReference: row.paymentReference ?? "",
    invoiceReference: row.invoiceReference ?? `INV-${row.bookingCode}`,
    virtualAccountNumber: row.virtualAccountNumber ?? "",
    virtualBankName: row.virtualBankName ?? "",
    virtualAccountName: row.virtualAccountName ?? "",
    depositRefundedAt: row.depositRefundedAt?.toISOString(),
    depositForfeitedAt: row.depositForfeitedAt?.toISOString(),
    checkedInAt: row.checkedInAt?.toISOString(),
    auditLog: Array.isArray(row.auditLog)
      ? (row.auditLog as AppointmentAuditEntry[])
      : [],
    notes: row.notes ?? "",
    cancelReason: row.cancelReason ?? "",
    rescheduleCount: row.rescheduleCount,
    confirmedAt: row.confirmedAt?.toISOString(),
    cancelledAt: row.cancelledAt?.toISOString(),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    ...(canManage !== undefined ? { canManage } : {}),
    customerSummary: row.customer
      ? {
          id: row.customer.id,
          totalOrdersCount: row.customer.totalOrdersCount,
          lifetimeSpendNaira: Math.round(
            Number(row.customer.lifetimeSpendKobo) / 100,
          ),
          lifetimeSpendFormatted: formatNaira(row.customer.lifetimeSpendKobo),
          isVerifiedCustomer:
            row.customer.totalOrdersCount > 0 ||
            row.customer.lifetimeSpendKobo > 0n,
        }
      : null,
    vendor: row.vendor
      ? {
          slug: row.vendor.slug,
          businessName: row.vendor.businessName,
          whatsappPhone: row.vendor.whatsappPhone,
          baseCity: row.vendor.baseCity,
          baseState: row.vendor.baseState,
        }
      : undefined,
  };
}

const APPOINTMENT_INCLUDE = {
  service: {
    select: {
      name: true,
      category: true,
      imageUrl: true,
      durationMinutes: true,
      bufferMinutes: true,
      cancelCutoffHours: true,
      locationType: true,
      locationDetails: true,
    },
  },
  customer: {
    select: {
      id: true,
      totalOrdersCount: true,
      lifetimeSpendKobo: true,
    },
  },
  vendor: {
    select: {
      slug: true,
      businessName: true,
      whatsappPhone: true,
      baseCity: true,
      baseState: true,
    },
  },
} as const;

export async function ensureVendorAvailabilityRules(
  vendorId: string,
): Promise<SerializedAvailabilityRule[]> {
  const existing = await prisma.serviceAvailabilityRule.findMany({
    where: { vendorId },
    orderBy: { dayOfWeek: "asc" },
  });
  if (existing.length === 7) {
    return existing.map(serializeRule);
  }

  const defaults = buildDefaultAvailabilityRules();
  const byDay = new Map(existing.map((r) => [r.dayOfWeek, r]));
  for (const def of defaults) {
    if (!byDay.has(def.dayOfWeek)) {
      const created = await prisma.serviceAvailabilityRule.upsert({
        where: {
          vendorId_dayOfWeek: { vendorId, dayOfWeek: def.dayOfWeek },
        },
        update: {},
        create: {
          vendorId,
          dayOfWeek: def.dayOfWeek,
          startTime: def.startTime,
          endTime: def.endTime,
          breakStartTime: def.breakStartTime || null,
          breakEndTime: def.breakEndTime || null,
          isOpen: def.isOpen,
        },
      });
      byDay.set(def.dayOfWeek, created);
    }
  }

  return Array.from(byDay.values())
    .sort((a, b) => a.dayOfWeek - b.dayOfWeek)
    .map(serializeRule);
}

export function computeSlotsForDate(params: {
  date: string;
  durationMinutes: number;
  bufferMinutes: number;
  slotCapacity: number;
  minNoticeHours?: number;
  maxAdvanceDays?: number;
  rules: SerializedAvailabilityRule[];
  serviceCustomHours?: SerializedAvailabilityRule[] | null;
  dateOverride?: SerializedDateOverride | null;
  existingAppointments: Array<{
    id: string;
    startTime: string;
    endTime: string;
    partySize: number;
    status: string;
    depositExpiresAt?: Date | null;
  }>;
  excludeAppointmentId?: string;
}): {
  date: string;
  dayOfWeek: number;
  isOpen: boolean;
  closedReason?: string;
  openWindow: { startTime: string; endTime: string } | null;
  slots: ComputedTimeSlot[];
} {
  const dow = parseDateDayOfWeek(params.date);
  if (dow === null) {
    throw schedulerError(400, "Invalid date format. Expected YYYY-MM-DD.");
  }

  // Date override (holiday blackout or special open hours) takes highest precedence
  if (params.dateOverride?.isClosed) {
    return {
      date: params.date,
      dayOfWeek: dow,
      isOpen: false,
      closedReason: params.dateOverride.reason || "Closed on this date",
      openWindow: null,
      slots: [],
    };
  }

  const effectiveRules =
    params.serviceCustomHours && params.serviceCustomHours.length > 0
      ? params.serviceCustomHours
      : params.rules;
  const rule = effectiveRules.find((r) => r.dayOfWeek === dow);

  const isOpen = params.dateOverride ? true : Boolean(rule?.isOpen);
  if (!isOpen) {
    return {
      date: params.date,
      dayOfWeek: dow,
      isOpen: false,
      openWindow: null,
      slots: [],
    };
  }

  const startStrRule = params.dateOverride?.startTime || rule?.startTime || "09:00";
  const endStrRule = params.dateOverride?.endTime || rule?.endTime || "17:00";
  const openStart = parseTimeMinutes(startStrRule);
  const openEnd = parseTimeMinutes(endStrRule);
  if (openStart === null || openEnd === null || openEnd <= openStart) {
    return {
      date: params.date,
      dayOfWeek: dow,
      isOpen: false,
      openWindow: null,
      slots: [],
    };
  }

  const breakStart = parseTimeMinutes(rule?.breakStartTime);
  const breakEnd = parseTimeMinutes(rule?.breakEndTime);
  const hasBreak =
    !params.dateOverride &&
    breakStart !== null &&
    breakEnd !== null &&
    breakEnd > breakStart;

  const duration = Math.max(15, params.durationMinutes || 60);
  const buffer = Math.max(0, params.bufferMinutes || 0);
  const step = Math.max(15, duration + buffer);
  const capacity = Math.max(1, params.slotCapacity || 1);
  const nowMs = Date.now();
  const minNoticeMs = Math.max(0, params.minNoticeHours ?? 0) * 60 * 60 * 1000;
  const maxAdvanceMs =
    Math.max(1, params.maxAdvanceDays ?? 90) * 24 * 60 * 60 * 1000;

  const activeBookings = params.existingAppointments.filter((a) => {
    if (a.id === params.excludeAppointmentId) return false;
    if (
      a.status === "PENDING" ||
      a.status === "CONFIRMED" ||
      a.status === "RESCHEDULED"
    ) {
      return true;
    }
    if (a.status === "DEPOSIT_PENDING") {
      return !a.depositExpiresAt || a.depositExpiresAt.getTime() > nowMs;
    }
    return false;
  });

  const slots: ComputedTimeSlot[] = [];
  for (
    let slotStart = openStart;
    slotStart + duration <= openEnd;
    slotStart += step
  ) {
    const slotEnd = slotStart + duration;
    const startStr = formatTimeMinutes(slotStart);
    const endStr = formatTimeMinutes(slotEnd);

    if (hasBreak && slotStart < breakEnd! && slotEnd > breakStart!) {
      continue; // Skip lunch/break window cleanly
    }

    let booked = 0;
    for (const appt of activeBookings) {
      const aStart = parseTimeMinutes(appt.startTime);
      const aEnd = parseTimeMinutes(appt.endTime);
      if (aStart === null || aEnd === null) continue;
      if (aStart < slotEnd + buffer && aEnd + buffer > slotStart) {
        booked += Math.max(1, appt.partySize || 1);
      }
    }

    const remaining = Math.max(0, capacity - booked);
    const slotEpochMs = slotToEpochMsLagos(params.date, startStr);
    const meetsMinNotice = slotEpochMs >= nowMs + Math.max(15 * 60_000, minNoticeMs);
    const withinHorizon = slotEpochMs <= nowMs + maxAdvanceMs;

    let unavailableReason: ComputedTimeSlot["unavailableReason"];
    if (!meetsMinNotice) unavailableReason = "PAST_OR_NOTICE";
    else if (!withinHorizon) unavailableReason = "HORIZON";
    else if (remaining <= 0) unavailableReason = "FULL";

    slots.push({
      startTime: startStr,
      endTime: endStr,
      label: `${formatHumanTime(startStr)} – ${formatHumanTime(endStr)}`,
      capacity,
      booked,
      remaining,
      available: meetsMinNotice && withinHorizon && remaining > 0,
      ...(unavailableReason ? { unavailableReason } : {}),
    });
  }

  return {
    date: params.date,
    dayOfWeek: dow,
    isOpen: true,
    openWindow: { startTime: startStrRule, endTime: endStrRule },
    slots,
  };
}

export async function getPublicStorefrontScheduler(params: {
  slug: string;
  serviceId?: string;
  date?: string;
}) {
  const vendor = await prisma.vendor.findUnique({
    where: { slug: params.slug },
    select: {
      id: true,
      slug: true,
      businessName: true,
      whatsappPhone: true,
      baseCity: true,
      baseState: true,
      storePaused: true,
    },
  });
  if (!vendor) {
    throw schedulerError(404, `Storefront "${params.slug}" was not found.`);
  }

  await expireOverdueDepositAppointments(vendor.id);

  const todayDate = getTodayLagosDate();
  const targetDate =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
      ? params.date
      : todayDate;

  const [servicesRaw, rules, overrideRow] = await Promise.all([
    prisma.serviceOffering.findMany({
      where: { vendorId: vendor.id, isActive: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
    ensureVendorAvailabilityRules(vendor.id),
    prisma.serviceDateOverride.findUnique({
      where: { vendorId_date: { vendorId: vendor.id, date: targetDate } },
    }),
  ]);

  const services = servicesRaw.map(serializeService);
  const selectedService =
    (params.serviceId
      ? services.find((s) => s.id === params.serviceId)
      : services[0]) ?? null;

  let daySchedule: ReturnType<typeof computeSlotsForDate> | null = null;
  if (selectedService) {
    const existingAppointments = await prisma.serviceAppointment.findMany({
      where: {
        vendorId: vendor.id,
        serviceId: selectedService.id,
        appointmentDate: targetDate,
        status: {
          in: ["DEPOSIT_PENDING", "PENDING", "CONFIRMED", "RESCHEDULED"],
        },
      },
      select: {
        id: true,
        startTime: true,
        endTime: true,
        partySize: true,
        status: true,
        depositExpiresAt: true,
      },
    });

    daySchedule = computeSlotsForDate({
      date: targetDate,
      durationMinutes: selectedService.durationMinutes,
      bufferMinutes: selectedService.bufferMinutes,
      slotCapacity: selectedService.slotCapacity,
      minNoticeHours: selectedService.minNoticeHours,
      maxAdvanceDays: selectedService.maxAdvanceDays,
      rules,
      serviceCustomHours: selectedService.customHours,
      dateOverride: overrideRow ? serializeDateOverride(overrideRow) : null,
      existingAppointments,
    });
  }

  return {
    vendor: {
      slug: vendor.slug,
      businessName: vendor.businessName,
      whatsappPhone: vendor.whatsappPhone,
      baseCity: vendor.baseCity,
      baseState: vendor.baseState,
      storePaused: vendor.storePaused,
    },
    services,
    availability: rules,
    selectedServiceId: selectedService?.id ?? null,
    selectedDate: targetDate,
    schedule: daySchedule,
  };
}

export async function createServiceAppointmentDb(input: {
  vendorId?: string;
  vendorSlug?: string;
  serviceId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  appointmentDate: string;
  startTime: string;
  timezone?: string;
  partySize?: number;
  notes?: string;
  isVendorCreated?: boolean;
  forceOverride?: boolean;
}): Promise<{
  appointment: SerializedServiceAppointment;
  manageToken: string;
  depositRequired: boolean;
}> {
  const vendor = input.vendorId
    ? await prisma.vendor.findUnique({
        where: { id: input.vendorId },
        select: {
          id: true,
          slug: true,
          businessName: true,
          whatsappPhone: true,
          baseCity: true,
          baseState: true,
          storePaused: true,
          settlementBankName: true,
          settlementAccountNum: true,
          settlementAccountName: true,
        },
      })
    : input.vendorSlug
      ? await prisma.vendor.findUnique({
          where: { slug: input.vendorSlug },
          select: {
            id: true,
            slug: true,
            businessName: true,
            whatsappPhone: true,
            baseCity: true,
            baseState: true,
            storePaused: true,
            settlementBankName: true,
            settlementAccountNum: true,
            settlementAccountName: true,
          },
        })
      : null;

  if (!vendor) {
    throw schedulerError(404, "Storefront was not found.");
  }
  if (vendor.storePaused && !input.isVendorCreated) {
    throw schedulerError(
      503,
      "This store is temporarily unavailable and cannot accept new appointments.",
    );
  }

  await expireOverdueDepositAppointments(vendor.id);

  const customerName = (input.customerName || "").trim().slice(0, 120);
  const normalizedPhone = normalizeCustomerPhone(input.customerPhone || "");
  const customerEmail = (input.customerEmail || "").trim().slice(0, 160);
  const notes = (input.notes || "").trim().slice(0, 1000);
  const partySize = Math.max(1, Math.min(100, Number(input.partySize) || 1));

  if (!customerName || customerName.length < 2) {
    throw schedulerError(400, "Customer full name is required.");
  }
  if (customerEmail && !EMAIL_RE.test(customerEmail)) {
    throw schedulerError(400, "Please enter a valid email address.");
  }
  if (parseDateDayOfWeek(input.appointmentDate) === null) {
    throw schedulerError(400, "Please choose a valid appointment date.");
  }
  const startMins = parseTimeMinutes(input.startTime);
  if (startMins === null) {
    throw schedulerError(400, "Please choose a valid start time.");
  }

  const [rules, overrideRow] = await Promise.all([
    ensureVendorAvailabilityRules(vendor.id),
    prisma.serviceDateOverride.findUnique({
      where: {
        vendorId_date: { vendorId: vendor.id, date: input.appointmentDate },
      },
    }),
  ]);
  const rawManageToken = crypto.randomBytes(24).toString("hex");
  const manageTokenHash = sha256Hex(rawManageToken);

  const created = await prisma.$transaction(async (tx) => {
    const service = await tx.serviceOffering.findFirst({
      where: {
        id: input.serviceId,
        vendorId: vendor.id,
        ...(input.isVendorCreated ? {} : { isActive: true }),
      },
    });
    if (!service) {
      throw schedulerError(404, "Selected service is no longer available.");
    }
    if (partySize > service.slotCapacity && !input.forceOverride) {
      throw schedulerError(
        400,
        `Maximum party size per slot for "${service.name}" is ${service.slotCapacity}.`,
      );
    }

    const existingAppointments = await tx.serviceAppointment.findMany({
      where: {
        vendorId: vendor.id,
        serviceId: service.id,
        appointmentDate: input.appointmentDate,
        status: {
          in: ["DEPOSIT_PENDING", "PENDING", "CONFIRMED", "RESCHEDULED"],
        },
      },
      select: {
        id: true,
        startTime: true,
        endTime: true,
        partySize: true,
        status: true,
        depositExpiresAt: true,
      },
    });

    const slotStart = startMins;
    const slotEnd = startMins + service.durationMinutes;
    const endStr = formatTimeMinutes(slotEnd);

    // Conflict check applies to BOTH public customers AND vendor manual bookings (unless vendor explicitly sets forceOverride: true)
    if (!input.forceOverride) {
      if (!input.isVendorCreated) {
        const schedule = computeSlotsForDate({
          date: input.appointmentDate,
          durationMinutes: service.durationMinutes,
          bufferMinutes: service.bufferMinutes,
          slotCapacity: service.slotCapacity,
          minNoticeHours: service.minNoticeHours,
          maxAdvanceDays: service.maxAdvanceDays,
          rules,
          serviceCustomHours: parseCustomHoursJson(service.customHours),
          dateOverride: overrideRow ? serializeDateOverride(overrideRow) : null,
          existingAppointments,
        });
        const matchingSlot = schedule.slots.find(
          (s) => s.startTime === formatTimeMinutes(startMins),
        );
        if (!matchingSlot || !matchingSlot.available) {
          throw schedulerError(
            409,
            schedule.closedReason ||
              "That time slot is no longer available. Please choose another open slot.",
          );
        }
        if (partySize > matchingSlot.remaining) {
          throw schedulerError(
            409,
            `Only ${matchingSlot.remaining} spot(s) remain in that slot.`,
          );
        }
      } else {
        // Vendor manual create: still check overlapping capacity so vendor never double-books accidentally
        let overlappingBooked = 0;
        const nowMs = Date.now();
        for (const a of existingAppointments) {
          if (
            a.status === "DEPOSIT_PENDING" &&
            a.depositExpiresAt &&
            a.depositExpiresAt.getTime() <= nowMs
          ) {
            continue;
          }
          const aStart = parseTimeMinutes(a.startTime);
          const aEnd = parseTimeMinutes(a.endTime);
          if (aStart === null || aEnd === null) continue;
          if (
            aStart < slotEnd + service.bufferMinutes &&
            aEnd + service.bufferMinutes > slotStart
          ) {
            overlappingBooked += Math.max(1, a.partySize || 1);
          }
        }
        if (overlappingBooked + partySize > service.slotCapacity) {
          throw schedulerError(
            409,
            `Slot conflict: ${overlappingBooked}/${service.slotCapacity} spot(s) already booked around ${formatTimeMinutes(startMins)} on ${input.appointmentDate}. Enable "Override capacity conflict" if intentional.`,
          );
        }
      }
    }

    const customerRecord = await tx.customer.upsert({
      where: {
        vendorId_whatsappPhone: {
          vendorId: vendor.id,
          whatsappPhone: normalizedPhone,
        },
      },
      update: { name: customerName },
      create: {
        vendorId: vendor.id,
        whatsappPhone: normalizedPhone,
        name: customerName,
      },
    });

    let bookingCode = generateBookingCode();
    for (let attempt = 0; attempt < 5; attempt++) {
      const clash = await tx.serviceAppointment.findUnique({
        where: { bookingCode },
        select: { id: true },
      });
      if (!clash) break;
      bookingCode = generateBookingCode();
    }

    const totalPriceKobo = service.priceKobo * BigInt(partySize);
    const totalDepositKobo = service.depositKobo * BigInt(partySize);
    const requiresDeposit = totalDepositKobo > 0n && !input.isVendorCreated;
    const holdMins = Math.max(10, service.depositHoldMinutes || 30);
    const depositExpiresAt = requiresDeposit
      ? new Date(Date.now() + holdMins * 60 * 1000)
      : null;

    const autoConfirm = Boolean(service.autoConfirm);
    const initialStatus: AppointmentStatusValue = requiresDeposit
      ? "DEPOSIT_PENDING"
      : autoConfirm
        ? "CONFIRMED"
        : "PENDING";

    const virtualBankName =
      vendor.settlementBankName || "Moniepoint MFB (Monnify Escrow)";
    const virtualAccountNumber =
      vendor.settlementAccountNum ||
      buildDeterministicVirtualNuban(`${vendor.id}:${bookingCode}`);
    const virtualAccountName =
      vendor.settlementAccountName || `${vendor.businessName} — Caterlog Escrow`;

    const initialAudit = appendAuditEntry([], {
      actor: input.isVendorCreated ? "VENDOR" : "CUSTOMER",
      action: "CREATED",
      note: `${input.appointmentDate} ${formatTimeMinutes(startMins)} (${initialStatus})`,
    });

    return tx.serviceAppointment.create({
      data: {
        vendorId: vendor.id,
        serviceId: service.id,
        customerId: customerRecord.id,
        bookingCode,
        manageTokenHash,
        customerName,
        customerPhone: normalizedPhone,
        customerEmail: customerEmail || null,
        appointmentDate: input.appointmentDate,
        startTime: formatTimeMinutes(startMins),
        endTime: endStr,
        timezone: (input.timezone || "Africa/Lagos").slice(0, 64),
        partySize,
        status: initialStatus,
        priceKobo: totalPriceKobo,
        depositKobo: totalDepositKobo,
        depositStatus:
          totalDepositKobo > 0n
            ? input.isVendorCreated
              ? "PAID"
              : "PENDING"
            : "NONE",
        depositPaidKobo:
          totalDepositKobo > 0n && input.isVendorCreated
            ? totalDepositKobo
            : 0n,
        depositPaidAt:
          totalDepositKobo > 0n && input.isVendorCreated ? new Date() : null,
        depositExpiresAt,
        invoiceReference: `INV-${bookingCode}`,
        virtualBankName: totalDepositKobo > 0n ? virtualBankName : null,
        virtualAccountNumber:
          totalDepositKobo > 0n ? virtualAccountNumber : null,
        virtualAccountName: totalDepositKobo > 0n ? virtualAccountName : null,
        auditLog: initialAudit as unknown as object,
        notes: notes || null,
        confirmedAt: initialStatus === "CONFIRMED" ? new Date() : null,
      },
      include: APPOINTMENT_INCLUDE,
    });
  });

  const depositRequired = created.status === "DEPOSIT_PENDING";

  await prisma.vendorNotification
    .create({
      data: {
        vendorId: vendor.id,
        notificationKey: `appt-created-${created.bookingCode}`,
        title: depositRequired
          ? `Appointment Slot Held — Awaiting Deposit (${created.bookingCode})`
          : `New Service Appointment (${created.bookingCode})`,
        message: `${created.customerName} booked ${created.service.name} for ${created.appointmentDate} at ${created.startTime}${depositRequired ? ` (Commitment fee ${formatNaira(created.depositKobo)} pending)` : ""}.`,
        category: "ORDERS",
        targetView: "bookings",
        targetRef: created.bookingCode,
      },
    })
    .catch(() => {});

  return {
    appointment: serializeAppointment(created, true),
    manageToken: rawManageToken,
    depositRequired,
  };
}

export async function payPublicAppointmentDepositDb(input: {
  bookingCode: string;
  paymentMethod?: "CARD" | "BANK_TRANSFER";
  paymentReference?: string;
  cardLast4?: string;
}) {
  const cleanCode = (input.bookingCode || "").trim().toUpperCase();
  if (!cleanCode) throw schedulerError(400, "Booking code is required.");

  const method =
    input.paymentMethod === "BANK_TRANSFER" ? "BANK_TRANSFER" : "CARD";
  const providedRef = (input.paymentReference || "").trim();
  if (method === "BANK_TRANSFER" && providedRef.length < 4) {
    throw schedulerError(
      400,
      "Please enter your bank transfer reference (at least 4 characters) to confirm your deposit.",
    );
  }
  const finalRef =
    providedRef ||
    `MON-APT-${input.cardLast4 ? `${input.cardLast4}-` : ""}${Date.now().toString(36).toUpperCase()}`;

  const existing = await prisma.serviceAppointment.findUnique({
    where: { bookingCode: cleanCode },
    include: { service: true },
  });
  if (!existing) {
    throw schedulerError(404, `Appointment "${cleanCode}" was not found.`);
  }
  if (existing.status === "CANCELLED") {
    throw schedulerError(400, "Cancelled appointments cannot be paid.");
  }
  if (existing.depositStatus === "PAID") {
    const full = await getPublicAppointmentByCode({ bookingCode: cleanCode });
    return full.appointment;
  }
  if (existing.depositKobo <= 0n) {
    throw schedulerError(
      400,
      "This appointment does not require an upfront commitment deposit.",
    );
  }

  const [rules, overrideRow] = await Promise.all([
    ensureVendorAvailabilityRules(existing.vendorId),
    prisma.serviceDateOverride.findUnique({
      where: {
        vendorId_date: {
          vendorId: existing.vendorId,
          date: existing.appointmentDate,
        },
      },
    }),
  ]);

  const updated = await prisma.$transaction(async (tx) => {
    const isExpiredHold =
      existing.status === "EXPIRED" ||
      (existing.depositExpiresAt &&
        existing.depositExpiresAt.getTime() <= Date.now());

    if (isExpiredHold) {
      const sameDayAppts = await tx.serviceAppointment.findMany({
        where: {
          vendorId: existing.vendorId,
          serviceId: existing.serviceId,
          appointmentDate: existing.appointmentDate,
          status: {
            in: ["DEPOSIT_PENDING", "PENDING", "CONFIRMED", "RESCHEDULED"],
          },
        },
        select: {
          id: true,
          startTime: true,
          endTime: true,
          partySize: true,
          status: true,
          depositExpiresAt: true,
        },
      });
      const schedule = computeSlotsForDate({
        date: existing.appointmentDate,
        durationMinutes: existing.service.durationMinutes,
        bufferMinutes: existing.service.bufferMinutes,
        slotCapacity: existing.service.slotCapacity,
        minNoticeHours: existing.service.minNoticeHours,
        maxAdvanceDays: existing.service.maxAdvanceDays,
        rules,
        serviceCustomHours: parseCustomHoursJson(existing.service.customHours),
        dateOverride: overrideRow ? serializeDateOverride(overrideRow) : null,
        existingAppointments: sameDayAppts,
        excludeAppointmentId: existing.id,
      });
      const slot = schedule.slots.find(
        (s) => s.startTime === existing.startTime,
      );
      if (!slot || !slot.available || existing.partySize > slot.remaining) {
        throw schedulerError(
          409,
          "Your deposit hold expired and that slot was taken. Please book a new open slot.",
        );
      }
    }

    const nextStatus: AppointmentStatusValue = existing.service.autoConfirm
      ? "CONFIRMED"
      : "PENDING";

    if (existing.customerId) {
      await tx.customer
        .update({
          where: { id: existing.customerId },
          data: {
            lifetimeSpendKobo: { increment: existing.depositKobo },
            lastOrderAt: new Date(),
          },
        })
        .catch(() => {});
    }

    const nextAudit = appendAuditEntry(existing.auditLog, {
      actor: "CUSTOMER",
      action: "DEPOSIT_PAID",
      note: `${formatNaira(existing.depositKobo)} via ${method} (${finalRef})`,
    });

    return tx.serviceAppointment.update({
      where: { id: existing.id },
      data: {
        status: nextStatus,
        depositStatus: "PAID",
        depositPaidKobo: existing.depositKobo,
        depositPaidAt: new Date(),
        depositExpiresAt: null,
        paymentMethod: method,
        paymentReference: finalRef.slice(0, 120),
        auditLog: nextAudit as unknown as object,
        confirmedAt:
          nextStatus === "CONFIRMED"
            ? existing.confirmedAt ?? new Date()
            : existing.confirmedAt,
      },
      include: APPOINTMENT_INCLUDE,
    });
  });

  await prisma.vendorNotification
    .create({
      data: {
        vendorId: existing.vendorId,
        notificationKey: `appt-deposit-paid-${updated.bookingCode}`,
        title: `Commitment Deposit Paid (${updated.bookingCode})`,
        message: `${updated.customerName} paid ${formatNaira(updated.depositKobo)} via ${method.replace("_", " ")} (${finalRef}) for ${updated.service.name}.`,
        category: "PAYOUTS",
        targetView: "bookings",
        targetRef: updated.bookingCode,
      },
    })
    .catch(() => {});

  return serializeAppointment(updated, true);
}

export async function getPublicAppointmentByCode(params: {
  bookingCode: string;
  rescheduleDate?: string;
  manageToken?: string | null;
  customerAccessToken?: string | null;
}) {
  const cleanCode = (params.bookingCode || "").trim().toUpperCase();
  if (!cleanCode) {
    throw schedulerError(400, "Booking code is required.");
  }

  await expireOverdueDepositAppointments();

  const appt = await prisma.serviceAppointment.findUnique({
    where: { bookingCode: cleanCode },
    include: {
      service: true,
      customer: {
        select: {
          id: true,
          totalOrdersCount: true,
          lifetimeSpendKobo: true,
        },
      },
      vendor: {
        select: {
          id: true,
          slug: true,
          businessName: true,
          whatsappPhone: true,
          baseCity: true,
          baseState: true,
        },
      },
    },
  });

  if (!appt) {
    throw schedulerError(404, `Appointment "${cleanCode}" was not found.`);
  }

  const canManage = hasAppointmentManageAccess({
    storedManageTokenHash: appt.manageTokenHash,
    storedCustomerPhone: appt.customerPhone,
    manageToken: params.manageToken,
    customerAccessToken: params.customerAccessToken,
  });

  const targetDate =
    params.rescheduleDate && /^\d{4}-\d{2}-\d{2}$/.test(params.rescheduleDate)
      ? params.rescheduleDate
      : appt.appointmentDate;

  const [rules, overrideRow, existingAppointments] = await Promise.all([
    ensureVendorAvailabilityRules(appt.vendorId),
    prisma.serviceDateOverride.findUnique({
      where: {
        vendorId_date: { vendorId: appt.vendorId, date: targetDate },
      },
    }),
    prisma.serviceAppointment.findMany({
      where: {
        vendorId: appt.vendorId,
        serviceId: appt.serviceId,
        appointmentDate: targetDate,
        status: {
          in: ["DEPOSIT_PENDING", "PENDING", "CONFIRMED", "RESCHEDULED"],
        },
      },
      select: {
        id: true,
        startTime: true,
        endTime: true,
        partySize: true,
        status: true,
        depositExpiresAt: true,
      },
    }),
  ]);

  const rescheduleSchedule = computeSlotsForDate({
    date: targetDate,
    durationMinutes: appt.service.durationMinutes,
    bufferMinutes: appt.service.bufferMinutes,
    slotCapacity: appt.service.slotCapacity,
    minNoticeHours: appt.service.minNoticeHours,
    maxAdvanceDays: appt.service.maxAdvanceDays,
    rules,
    serviceCustomHours: parseCustomHoursJson(appt.service.customHours),
    dateOverride: overrideRow ? serializeDateOverride(overrideRow) : null,
    existingAppointments,
    excludeAppointmentId: appt.id,
  });

  const serialized = serializeAppointment(appt, canManage);
  if (!canManage) {
    serialized.customerPhone = maskPhone(serialized.customerPhone);
    if (serialized.customerEmail) {
      const [u, d] = serialized.customerEmail.split("@");
      serialized.customerEmail = u && d ? `${u.slice(0, 2)}•••@${d}` : "";
    }
  }

  return {
    appointment: serialized,
    service: serializeService(appt.service),
    rescheduleSchedule,
  };
}

/** Generates a standard RFC 5545 `.ics` calendar invite for an appointment. */
export async function buildAppointmentIcsCalendarDb(bookingCode: string) {
  const { appointment } = await getPublicAppointmentByCode({ bookingCode });
  const startEpoch = slotToEpochMsLagos(
    appointment.appointmentDate,
    appointment.startTime,
  );
  const endEpoch = slotToEpochMsLagos(
    appointment.appointmentDate,
    appointment.endTime,
  );

  const toIcsUtc = (ms: number) =>
    new Date(ms)
      .toISOString()
      .replace(/[-:]/g, "")
      .replace(/\.\d{3}Z$/, "Z");

  const escapeIcs = (s: string) =>
    (s || "")
      .replace(/\\/g, "\\\\")
      .replace(/\n/g, "\\n")
      .replace(/,/g, "\\,")
      .replace(/;/g, "\\;");

  const business = appointment.vendor?.businessName || "Caterlog Store";
  const location =
    appointment.locationDetails ||
    `${business}${appointment.vendor?.baseCity ? `, ${appointment.vendor.baseCity}` : ""}`;

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Caterlog//Appointment Scheduler//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${appointment.bookingCode}@caterlog.store`,
    `DTSTAMP:${toIcsUtc(Date.now())}`,
    `DTSTART:${toIcsUtc(startEpoch)}`,
    `DTEND:${toIcsUtc(endEpoch)}`,
    `SUMMARY:${escapeIcs(`${appointment.serviceName} — ${business} (${appointment.bookingCode})`)}`,
    `DESCRIPTION:${escapeIcs(`Booking Code: ${appointment.bookingCode}\nService: ${appointment.serviceName}\nStatus: ${appointment.status}`)}`,
    `LOCATION:${escapeIcs(location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return {
    filename: `${appointment.bookingCode}.ics`,
    icsContent: lines.join("\r\n"),
  };
}

// ── Customer OTP Verification & "My Appointments" Portal ───────────────────

export async function requestPublicCustomerAppointmentOtp(input: {
  phone: string;
}) {
  const normalizedPhone = normalizeCustomerPhone(input.phone || "");
  const otpCode = String(crypto.randomInt(100000, 999999));
  const codeHash = sha256Hex(`apptotp:${normalizedPhone}:${otpCode}`);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.otpVerification.create({
    data: {
      phone: normalizedPhone,
      code: codeHash,
      purpose: "APPOINTMENT_ACCESS",
      expiresAt,
    },
  });

  const isProd = process.env.NODE_ENV === "production";
  return {
    sent: true,
    maskedPhone: maskPhone(normalizedPhone),
    expiresInSeconds: 600,
    ...(isProd ? {} : { devCode: otpCode }),
  };
}

export async function verifyPublicCustomerAppointmentOtp(input: {
  phone: string;
  code: string;
}) {
  const normalizedPhone = normalizeCustomerPhone(input.phone || "");
  const cleanCode = (input.code || "").replace(/\D/g, "");
  if (cleanCode.length !== 6) {
    throw schedulerError(400, "Please enter the 6-digit verification code.");
  }
  const expectedHash = sha256Hex(`apptotp:${normalizedPhone}:${cleanCode}`);

  const latest = await prisma.otpVerification.findFirst({
    where: {
      phone: normalizedPhone,
      purpose: "APPOINTMENT_ACCESS",
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!latest || latest.code !== expectedHash) {
    throw schedulerError(
      403,
      "Invalid or expired 6-digit code. Please request a fresh verification code.",
    );
  }

  await prisma.otpVerification.update({
    where: { id: latest.id },
    data: { consumedAt: new Date() },
  });

  const signed = signCustomerAccessToken(normalizedPhone);
  return {
    verified: true,
    phone: normalizedPhone,
    maskedPhone: maskPhone(normalizedPhone),
    customerAccessToken: signed.token,
    expiresAt: signed.expiresAt,
  };
}

export async function listCustomerAppointmentsDb(params: {
  customerAccessToken?: string | null;
  vendorSlug?: string;
}) {
  const session = verifyCustomerAccessToken(params.customerAccessToken);
  if (!session) {
    throw schedulerError(
      401,
      "Customer session expired or missing. Verify your phone number with a 6-digit code to view your appointments.",
    );
  }

  await expireOverdueDepositAppointments();

  let vendorFilterId: string | undefined;
  if (params.vendorSlug) {
    const v = await prisma.vendor.findUnique({
      where: { slug: params.vendorSlug },
      select: { id: true },
    });
    if (v) vendorFilterId = v.id;
  }

  const rows = await prisma.serviceAppointment.findMany({
    where: {
      ...(vendorFilterId ? { vendorId: vendorFilterId } : {}),
      OR: [
        { customerPhone: session.phone },
        { customer: { whatsappPhone: session.phone } },
      ],
    },
    orderBy: [
      { appointmentDate: "desc" },
      { startTime: "desc" },
      { createdAt: "desc" },
    ],
    take: 100,
    include: APPOINTMENT_INCLUDE,
  });

  return {
    phone: session.phone,
    maskedPhone: maskPhone(session.phone),
    appointments: rows.map((r) => serializeAppointment(r, true)),
  };
}

export async function reschedulePublicAppointmentDb(input: {
  bookingCode: string;
  appointmentDate: string;
  startTime: string;
  manageToken?: string | null;
  customerAccessToken?: string | null;
  notes?: string;
}) {
  const cleanCode = (input.bookingCode || "").trim().toUpperCase();
  if (parseDateDayOfWeek(input.appointmentDate) === null) {
    throw schedulerError(400, "Please choose a valid new date.");
  }
  const startMins = parseTimeMinutes(input.startTime);
  if (startMins === null) {
    throw schedulerError(400, "Please choose a valid new time slot.");
  }

  const existing = await prisma.serviceAppointment.findUnique({
    where: { bookingCode: cleanCode },
    include: { service: true },
  });
  if (!existing) {
    throw schedulerError(404, `Appointment "${cleanCode}" was not found.`);
  }
  assertAppointmentManageAccess({
    storedManageTokenHash: existing.manageTokenHash,
    storedCustomerPhone: existing.customerPhone,
    manageToken: input.manageToken,
    customerAccessToken: input.customerAccessToken,
  });

  if (
    existing.status === "CANCELLED" ||
    existing.status === "COMPLETED" ||
    existing.status === "NO_SHOW"
  ) {
    throw schedulerError(
      400,
      `Cannot reschedule an appointment that is already ${existing.status.toLowerCase()}.`,
    );
  }

  assertOutsideCutoffWindow(
    existing.appointmentDate,
    existing.startTime,
    existing.service.cancelCutoffHours ?? 12,
    "reschedule",
  );

  const [rules, overrideRow] = await Promise.all([
    ensureVendorAvailabilityRules(existing.vendorId),
    prisma.serviceDateOverride.findUnique({
      where: {
        vendorId_date: {
          vendorId: existing.vendorId,
          date: input.appointmentDate,
        },
      },
    }),
  ]);

  const updated = await prisma.$transaction(async (tx) => {
    const sameDayAppts = await tx.serviceAppointment.findMany({
      where: {
        vendorId: existing.vendorId,
        serviceId: existing.serviceId,
        appointmentDate: input.appointmentDate,
        status: {
          in: ["DEPOSIT_PENDING", "PENDING", "CONFIRMED", "RESCHEDULED"],
        },
      },
      select: {
        id: true,
        startTime: true,
        endTime: true,
        partySize: true,
        status: true,
        depositExpiresAt: true,
      },
    });

    const schedule = computeSlotsForDate({
      date: input.appointmentDate,
      durationMinutes: existing.service.durationMinutes,
      bufferMinutes: existing.service.bufferMinutes,
      slotCapacity: existing.service.slotCapacity,
      minNoticeHours: existing.service.minNoticeHours,
      maxAdvanceDays: existing.service.maxAdvanceDays,
      rules,
      serviceCustomHours: parseCustomHoursJson(existing.service.customHours),
      dateOverride: overrideRow ? serializeDateOverride(overrideRow) : null,
      existingAppointments: sameDayAppts,
      excludeAppointmentId: existing.id,
    });

    const normalizedStart = formatTimeMinutes(startMins);
    const slot = schedule.slots.find((s) => s.startTime === normalizedStart);
    if (!slot || !slot.available || existing.partySize > slot.remaining) {
      throw schedulerError(
        409,
        "Selected reschedule time slot is unavailable. Please pick another open slot.",
      );
    }

    const endStr = formatTimeMinutes(
      startMins + existing.service.durationMinutes,
    );
    const nextStatus: AppointmentStatusValue =
      existing.status === "DEPOSIT_PENDING" ? "DEPOSIT_PENDING" : "RESCHEDULED";

    const nextAudit = appendAuditEntry(existing.auditLog, {
      actor: "CUSTOMER",
      action: "RESCHEDULED",
      note: `From ${existing.appointmentDate} ${existing.startTime} to ${input.appointmentDate} ${normalizedStart}`,
    });

    return tx.serviceAppointment.update({
      where: { id: existing.id },
      data: {
        appointmentDate: input.appointmentDate,
        startTime: normalizedStart,
        endTime: endStr,
        status: nextStatus,
        rescheduleCount: { increment: 1 },
        auditLog: nextAudit as unknown as object,
        ...(input.notes !== undefined
          ? { notes: input.notes.trim().slice(0, 1000) || null }
          : {}),
      },
      include: APPOINTMENT_INCLUDE,
    });
  });

  await prisma.vendorNotification
    .create({
      data: {
        vendorId: existing.vendorId,
        notificationKey: `appt-rescheduled-${updated.bookingCode}-${updated.rescheduleCount}`,
        title: `Appointment Rescheduled (${updated.bookingCode})`,
        message: `${updated.customerName} rescheduled ${updated.service.name} to ${updated.appointmentDate} at ${updated.startTime}.`,
        category: "ORDERS",
        targetView: "bookings",
        targetRef: updated.bookingCode,
      },
    })
    .catch(() => {});

  return serializeAppointment(updated, true);
}

export async function cancelPublicAppointmentDb(input: {
  bookingCode: string;
  manageToken?: string | null;
  customerAccessToken?: string | null;
  reason?: string;
}) {
  const cleanCode = (input.bookingCode || "").trim().toUpperCase();
  const existing = await prisma.serviceAppointment.findUnique({
    where: { bookingCode: cleanCode },
    include: {
      service: { select: { name: true, cancelCutoffHours: true } },
    },
  });
  if (!existing) {
    throw schedulerError(404, `Appointment "${cleanCode}" was not found.`);
  }
  assertAppointmentManageAccess({
    storedManageTokenHash: existing.manageTokenHash,
    storedCustomerPhone: existing.customerPhone,
    manageToken: input.manageToken,
    customerAccessToken: input.customerAccessToken,
  });

  if (existing.status === "CANCELLED") {
    const current = await getPublicAppointmentByCode({
      bookingCode: cleanCode,
      manageToken: input.manageToken,
      customerAccessToken: input.customerAccessToken,
    });
    return current.appointment;
  }
  if (existing.status === "COMPLETED") {
    throw schedulerError(400, "Completed appointments cannot be cancelled.");
  }

  assertOutsideCutoffWindow(
    existing.appointmentDate,
    existing.startTime,
    existing.service.cancelCutoffHours ?? 12,
    "cancel",
  );

  const reason = (input.reason || "Cancelled by customer").trim().slice(0, 500);
  const nextAudit = appendAuditEntry(existing.auditLog, {
    actor: "CUSTOMER",
    action: "CANCELLED",
    note: reason,
  });

  const updated = await prisma.serviceAppointment.update({
    where: { id: existing.id },
    data: {
      status: "CANCELLED",
      cancelReason: reason,
      cancelledAt: new Date(),
      auditLog: nextAudit as unknown as object,
    },
    include: APPOINTMENT_INCLUDE,
  });

  await prisma.vendorNotification
    .create({
      data: {
        vendorId: existing.vendorId,
        notificationKey: `appt-cancelled-${updated.bookingCode}-${Date.now()}`,
        title: `Appointment Cancelled (${updated.bookingCode})`,
        message: `${updated.customerName} cancelled ${updated.service.name} (${updated.appointmentDate} ${updated.startTime}).`,
        category: "ORDERS",
        targetView: "bookings",
        targetRef: updated.bookingCode,
      },
    })
    .catch(() => {});

  return serializeAppointment(updated, true);
}

// ── Authenticated Vendor Dashboard Operations ──────────────────────────────

export async function getVendorSchedulerBundleDb(
  vendorId: string,
  query?: {
    limit?: number;
    offset?: number;
  },
) {
  await expireOverdueDepositAppointments(vendorId);

  const take = Math.max(10, Math.min(1000, Number(query?.limit) || 500));
  const skip = Math.max(0, Number(query?.offset) || 0);

  const [
    servicesRaw,
    availability,
    overridesRaw,
    appointmentsRaw,
    totalAppointments,
  ] = await Promise.all([
    prisma.serviceOffering.findMany({
      where: { vendorId },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
    ensureVendorAvailabilityRules(vendorId),
    prisma.serviceDateOverride.findMany({
      where: { vendorId },
      orderBy: { date: "asc" },
    }),
    prisma.serviceAppointment.findMany({
      where: { vendorId },
      orderBy: [
        { appointmentDate: "desc" },
        { startTime: "asc" },
        { createdAt: "desc" },
      ],
      take,
      skip,
      include: APPOINTMENT_INCLUDE,
    }),
    prisma.serviceAppointment.count({ where: { vendorId } }),
  ]);

  return {
    services: servicesRaw.map(serializeService),
    availability,
    dateOverrides: overridesRaw.map(serializeDateOverride),
    appointments: appointmentsRaw.map((r) => serializeAppointment(r, true)),
    totalAppointments,
    hasMore: skip + appointmentsRaw.length < totalAppointments,
  };
}

export async function upsertVendorServiceDb(
  vendorId: string,
  input: {
    id?: string;
    name: string;
    category?: string;
    description?: string;
    imageUrl?: string;
    imageGallery?: string[];
    durationMinutes?: number;
    bufferMinutes?: number;
    slotCapacity?: number;
    priceNaira?: number;
    depositNaira?: number;
    depositHoldMinutes?: number;
    minNoticeHours?: number;
    maxAdvanceDays?: number;
    cancelCutoffHours?: number;
    customHours?: SerializedAvailabilityRule[] | null;
    locationType?: ServiceLocationType;
    locationDetails?: string;
    autoConfirm?: boolean;
    isActive?: boolean;
    sortOrder?: number;
  },
) {
  const name = (input.name || "").trim().slice(0, 120);
  if (!name) throw schedulerError(400, "Service name is required.");

  const durationMinutes = Math.max(
    15,
    Math.min(480, Math.round(Number(input.durationMinutes) || 60)),
  );
  const bufferMinutes = Math.max(
    0,
    Math.min(180, Math.round(Number(input.bufferMinutes) || 0)),
  );
  const slotCapacity = Math.max(
    1,
    Math.min(100, Math.round(Number(input.slotCapacity) || 1)),
  );
  const priceNaira = Math.max(0, Number(input.priceNaira) || 0);
  const depositNaira = Math.max(0, Number(input.depositNaira) || 0);
  if (priceNaira > 0 && depositNaira > priceNaira) {
    throw schedulerError(
      400,
      "Commitment deposit cannot exceed the service price.",
    );
  }
  const priceKobo = nairaToKobo(priceNaira);
  const depositKobo = nairaToKobo(depositNaira);
  const depositHoldMinutes = Math.max(
    10,
    Math.min(1440, Math.round(Number(input.depositHoldMinutes) || 30)),
  );
  const minNoticeHours = Math.max(
    0,
    Math.min(720, Math.round(Number(input.minNoticeHours ?? 2))),
  );
  const maxAdvanceDays = Math.max(
    1,
    Math.min(365, Math.round(Number(input.maxAdvanceDays ?? 60))),
  );
  const cancelCutoffHours = Math.max(
    0,
    Math.min(168, Math.round(Number(input.cancelCutoffHours ?? 12))),
  );

  const locationType: ServiceLocationType = [
    "IN_STORE",
    "ONLINE",
    "HOME_VISIT",
  ].includes(String(input.locationType || ""))
    ? (input.locationType as ServiceLocationType)
    : "IN_STORE";

  const cleanPrimaryImage = (input.imageUrl || "").trim().slice(0, 2000);
  const cleanGallery = Array.isArray(input.imageGallery)
    ? Array.from(
        new Set(
          [cleanPrimaryImage, ...input.imageGallery]
            .map((u) => (u || "").trim().slice(0, 2000))
            .filter(Boolean),
        ),
      ).slice(0, 8)
    : cleanPrimaryImage
      ? [cleanPrimaryImage]
      : [];

  const parsedCustomHours = parseCustomHoursJson(input.customHours);

  const payload = {
    name,
    category: (input.category || "").trim().slice(0, 80) || null,
    description: (input.description || "").trim().slice(0, 1000) || null,
    imageUrl: cleanPrimaryImage || cleanGallery[0] || null,
    imageGallery: cleanGallery,
    durationMinutes,
    bufferMinutes,
    slotCapacity,
    priceKobo,
    depositKobo,
    depositHoldMinutes,
    minNoticeHours,
    maxAdvanceDays,
    cancelCutoffHours,
    ...(input.customHours !== undefined
      ? {
          customHours: (parsedCustomHours
            ? (parsedCustomHours as unknown as object)
            : null) as any,
        }
      : {}),
    locationType,
    locationDetails: (input.locationDetails || "").trim().slice(0, 240) || null,
    autoConfirm: input.autoConfirm ?? true,
    isActive: input.isActive ?? true,
    ...(typeof input.sortOrder === "number"
      ? { sortOrder: Math.round(input.sortOrder) }
      : {}),
  };

  if (input.id) {
    const existing = await prisma.serviceOffering.findFirst({
      where: { id: input.id, vendorId },
      select: { id: true },
    });
    if (!existing) throw schedulerError(404, "Service not found.");
    const updated = await prisma.serviceOffering.update({
      where: { id: existing.id },
      data: payload,
    });
    return serializeService(updated);
  }

  const created = await prisma.serviceOffering.create({
    data: {
      vendorId,
      ...payload,
    },
  });
  return serializeService(created);
}

export async function deleteVendorServiceDb(vendorId: string, serviceId: string) {
  const existing = await prisma.serviceOffering.findFirst({
    where: { id: serviceId, vendorId },
    select: { id: true },
  });
  if (!existing) throw schedulerError(404, "Service not found.");
  await prisma.serviceOffering.delete({ where: { id: existing.id } });
  return { deletedId: existing.id };
}

export async function saveVendorAvailabilityDb(
  vendorId: string,
  rules: Array<{
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    breakStartTime?: string;
    breakEndTime?: string;
    isOpen: boolean;
  }>,
) {
  if (!Array.isArray(rules) || rules.length === 0) {
    throw schedulerError(400, "Availability rules array is required.");
  }

  for (const r of rules) {
    const dow = Math.round(Number(r.dayOfWeek));
    if (dow < 0 || dow > 6) continue;
    const s = parseTimeMinutes(r.startTime);
    const e = parseTimeMinutes(r.endTime);
    if (s === null || e === null || (r.isOpen && e <= s)) {
      throw schedulerError(
        400,
        `Invalid working hours for ${DAY_LABELS[dow]}: end time must be after start time.`,
      );
    }
    const bs = parseTimeMinutes(r.breakStartTime);
    const be = parseTimeMinutes(r.breakEndTime);
    if ((r.breakStartTime || r.breakEndTime) && (bs === null || be === null || be <= bs)) {
      throw schedulerError(
        400,
        `Invalid break window for ${DAY_LABELS[dow]}: break end must be after break start.`,
      );
    }
    await prisma.serviceAvailabilityRule.upsert({
      where: { vendorId_dayOfWeek: { vendorId, dayOfWeek: dow } },
      update: {
        startTime: formatTimeMinutes(s),
        endTime: formatTimeMinutes(e),
        breakStartTime: bs !== null ? formatTimeMinutes(bs) : null,
        breakEndTime: be !== null ? formatTimeMinutes(be) : null,
        isOpen: Boolean(r.isOpen),
      },
      create: {
        vendorId,
        dayOfWeek: dow,
        startTime: formatTimeMinutes(s),
        endTime: formatTimeMinutes(e),
        breakStartTime: bs !== null ? formatTimeMinutes(bs) : null,
        breakEndTime: be !== null ? formatTimeMinutes(be) : null,
        isOpen: Boolean(r.isOpen),
      },
    });
  }

  return ensureVendorAvailabilityRules(vendorId);
}

export async function upsertVendorDateOverrideDb(
  vendorId: string,
  input: {
    date: string;
    isClosed: boolean;
    startTime?: string;
    endTime?: string;
    reason?: string;
  },
) {
  if (parseDateDayOfWeek(input.date) === null) {
    throw schedulerError(400, "Valid YYYY-MM-DD date is required.");
  }
  const s = parseTimeMinutes(input.startTime || "09:00");
  const e = parseTimeMinutes(input.endTime || "17:00");
  if (!input.isClosed && (s === null || e === null || e <= s)) {
    throw schedulerError(
      400,
      "Special open hours require an end time after start time.",
    );
  }
  const saved = await prisma.serviceDateOverride.upsert({
    where: { vendorId_date: { vendorId, date: input.date } },
    update: {
      isClosed: Boolean(input.isClosed),
      startTime: s !== null ? formatTimeMinutes(s) : "09:00",
      endTime: e !== null ? formatTimeMinutes(e) : "17:00",
      reason: (input.reason || "").trim().slice(0, 160) || null,
    },
    create: {
      vendorId,
      date: input.date,
      isClosed: Boolean(input.isClosed),
      startTime: s !== null ? formatTimeMinutes(s) : "09:00",
      endTime: e !== null ? formatTimeMinutes(e) : "17:00",
      reason: (input.reason || "").trim().slice(0, 160) || null,
    },
  });
  return serializeDateOverride(saved);
}

export async function deleteVendorDateOverrideDb(
  vendorId: string,
  idOrDate: string,
) {
  await prisma.serviceDateOverride.deleteMany({
    where: {
      vendorId,
      OR: [
        {
          id: /^[0-9a-fA-F-]{36}$/.test(idOrDate) ? idOrDate : undefined,
        },
        { date: idOrDate },
      ],
    },
  });
  return { deleted: true };
}

export async function updateVendorAppointmentDb(
  vendorId: string,
  appointmentIdOrCode: string,
  updates: {
    status?: AppointmentStatusValue;
    appointmentDate?: string;
    startTime?: string;
    notes?: string;
    cancelReason?: string;
    depositAction?: "MARK_PAID" | "REFUND" | "FORFEIT";
    checkIn?: boolean;
    forceOverride?: boolean;
  },
) {
  const existing = await prisma.serviceAppointment.findFirst({
    where: {
      vendorId,
      OR: [
        {
          id: /^[0-9a-fA-F-]{36}$/.test(appointmentIdOrCode)
            ? appointmentIdOrCode
            : undefined,
        },
        { bookingCode: appointmentIdOrCode.trim().toUpperCase() },
      ],
    },
    include: { service: true },
  });
  if (!existing) {
    throw schedulerError(404, "Appointment not found.");
  }

  let nextDate = existing.appointmentDate;
  let nextStart = existing.startTime;
  let nextEnd = existing.endTime;
  let didReschedule = false;

  if (updates.appointmentDate || updates.startTime) {
    const candidateDate = updates.appointmentDate || existing.appointmentDate;
    const candidateStartRaw = updates.startTime || existing.startTime;
    if (parseDateDayOfWeek(candidateDate) === null) {
      throw schedulerError(400, "Invalid appointment date.");
    }
    const sMins = parseTimeMinutes(candidateStartRaw);
    if (sMins === null) {
      throw schedulerError(400, "Invalid appointment start time.");
    }
    nextDate = candidateDate;
    nextStart = formatTimeMinutes(sMins);
    const eMins = sMins + existing.service.durationMinutes;
    nextEnd = formatTimeMinutes(eMins);
    didReschedule =
      nextDate !== existing.appointmentDate || nextStart !== existing.startTime;

    // Conflict check on vendor reschedule unless forceOverride is set
    if (didReschedule && !updates.forceOverride) {
      const sameDay = await prisma.serviceAppointment.findMany({
        where: {
          vendorId,
          serviceId: existing.serviceId,
          appointmentDate: nextDate,
          id: { not: existing.id },
          status: {
            in: ["DEPOSIT_PENDING", "PENDING", "CONFIRMED", "RESCHEDULED"],
          },
        },
        select: {
          startTime: true,
          endTime: true,
          partySize: true,
          status: true,
          depositExpiresAt: true,
        },
      });
      let booked = 0;
      const nowMs = Date.now();
      for (const a of sameDay) {
        if (
          a.status === "DEPOSIT_PENDING" &&
          a.depositExpiresAt &&
          a.depositExpiresAt.getTime() <= nowMs
        ) {
          continue;
        }
        const aS = parseTimeMinutes(a.startTime);
        const aE = parseTimeMinutes(a.endTime);
        if (aS === null || aE === null) continue;
        if (
          aS < eMins + existing.service.bufferMinutes &&
          aE + existing.service.bufferMinutes > sMins
        ) {
          booked += Math.max(1, a.partySize || 1);
        }
      }
      if (booked + existing.partySize > existing.service.slotCapacity) {
        throw schedulerError(
          409,
          `Slot conflict on ${nextDate} at ${nextStart}: ${booked}/${existing.service.slotCapacity} spot(s) already booked.`,
        );
      }
    }
  }

  let nextStatus: AppointmentStatusValue = updates.status
    ? updates.status
    : didReschedule
      ? "RESCHEDULED"
      : (existing.status as AppointmentStatusValue);

  const depositUpdates: Record<string, unknown> = {};
  if (updates.depositAction === "MARK_PAID" && existing.depositKobo > 0n) {
    depositUpdates.depositStatus = "PAID";
    depositUpdates.depositPaidKobo = existing.depositKobo;
    depositUpdates.depositPaidAt = new Date();
    depositUpdates.depositExpiresAt = null;
    depositUpdates.paymentMethod = existing.paymentMethod || "MANUAL_VERIFIED";
    depositUpdates.paymentReference =
      existing.paymentReference ||
      `MANUAL-${Date.now().toString(36).toUpperCase()}`;
    if (nextStatus === "DEPOSIT_PENDING") {
      nextStatus = "CONFIRMED";
    }
  } else if (
    updates.depositAction === "REFUND" &&
    existing.depositStatus === "PAID"
  ) {
    depositUpdates.depositStatus = "REFUNDED";
    depositUpdates.depositRefundedAt = new Date();
    if (existing.customerId && existing.depositPaidKobo > 0n) {
      await prisma.customer
        .update({
          where: { id: existing.customerId },
          data: {
            lifetimeSpendKobo: { decrement: existing.depositPaidKobo },
          },
        })
        .catch(() => {});
    }
  } else if (
    updates.depositAction === "FORFEIT" &&
    existing.depositStatus === "PAID"
  ) {
    depositUpdates.depositStatus = "FORFEITED";
    depositUpdates.depositForfeitedAt = new Date();
  }

  const nextAudit = appendAuditEntry(existing.auditLog, {
    actor: "VENDOR",
    action: updates.checkIn
      ? "CHECKED_IN"
      : didReschedule
        ? "RESCHEDULED"
        : updates.depositAction || nextStatus,
    note: didReschedule
      ? `Moved to ${nextDate} ${nextStart}`
      : updates.cancelReason || undefined,
  });

  const updated = await prisma.serviceAppointment.update({
    where: { id: existing.id },
    data: {
      appointmentDate: nextDate,
      startTime: nextStart,
      endTime: nextEnd,
      status: nextStatus,
      ...depositUpdates,
      ...(updates.checkIn ? { checkedInAt: new Date() } : {}),
      ...(didReschedule ? { rescheduleCount: { increment: 1 } } : {}),
      ...(nextStatus === "CONFIRMED" && !existing.confirmedAt
        ? { confirmedAt: new Date() }
        : {}),
      ...(nextStatus === "CANCELLED"
        ? {
            cancelledAt: new Date(),
            cancelReason:
              (updates.cancelReason || "Cancelled by merchant")
                .trim()
                .slice(0, 500) || null,
          }
        : {}),
      ...(updates.notes !== undefined
        ? { notes: updates.notes.trim().slice(0, 1000) || null }
        : {}),
      auditLog: nextAudit as unknown as object,
    },
    include: APPOINTMENT_INCLUDE,
  });

  return serializeAppointment(updated, true);
}
