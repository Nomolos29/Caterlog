"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { StorefrontProduct, StorefrontVendorSummary } from "./types";
import {
  resolveHeadingFontStyle,
  resolveRadiusClass,
  resolveSurfacePalette,
  type StorefrontConfig,
  type StorefrontThemeTokens,
} from "./presets";
import {
  resolveStorefrontApiBase,
  resolveStorefrontImageUrl,
  StorefrontButton,
} from "./primitives";

export interface PublicSchedulerService {
  id: string;
  name: string;
  category: string;
  description: string;
  imageUrl: string;
  imageGallery: string[];
  durationMinutes: number;
  bufferMinutes: number;
  slotCapacity: number;
  priceNaira: number;
  priceFormatted: string;
  depositNaira: number;
  depositFormatted: string;
  requiresDeposit: boolean;
  depositHoldMinutes: number;
  minNoticeHours?: number;
  maxAdvanceDays?: number;
  cancelCutoffHours?: number;
  locationType: "IN_STORE" | "ONLINE" | "HOME_VISIT";
  locationDetails: string;
  autoConfirm: boolean;
}

export interface PublicSchedulerSlot {
  startTime: string;
  endTime: string;
  label: string;
  capacity: number;
  booked: number;
  remaining: number;
  available: boolean;
}

export interface PublicSchedulerDaySchedule {
  date: string;
  dayOfWeek: number;
  isOpen: boolean;
  closedReason?: string | null;
  openWindow: { startTime: string; endTime: string } | null;
  breakWindow?: { startTime: string; endTime: string } | null;
  slots: PublicSchedulerSlot[];
}

export interface PublicAppointmentRecord {
  id: string;
  serviceId: string;
  serviceName: string;
  serviceImageUrl: string;
  serviceCategory: string;
  durationMinutes: number;
  locationType: "IN_STORE" | "ONLINE" | "HOME_VISIT";
  locationDetails: string;
  bookingCode: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  timezone?: string;
  partySize: number;
  status:
    | "DEPOSIT_PENDING"
    | "PENDING"
    | "CONFIRMED"
    | "RESCHEDULED"
    | "COMPLETED"
    | "CANCELLED"
    | "NO_SHOW"
    | "EXPIRED";
  checkedInAt?: string;
  priceNaira: number;
  priceFormatted: string;
  depositNaira: number;
  depositFormatted: string;
  depositStatus: "NONE" | "PENDING" | "PAID" | "REFUNDED" | "FORFEITED";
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
  notes: string;
  cancelReason: string;
  rescheduleCount: number;
  createdAt: string;
  canManage?: boolean;
  vendor?: {
    slug: string;
    businessName: string;
    whatsappPhone?: string | null;
    baseCity?: string | null;
    baseState?: string | null;
  };
}

// ── Local Token & Customer Session Storage Helpers ─────────────────────────

const MANAGE_TOKENS_KEY = "caterlog_appt_tokens_v1";
const CUSTOMER_SESSION_KEY = "caterlog_customer_appt_session_v1";

const DEFAULT_EDITORIAL_HERO_IMAGE =
  "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=1200&q=80";
const DEFAULT_EDITORIAL_CIRCLE_IMAGE =
  "https://images.unsplash.com/photo-1522337660859-02fbefca4702?auto=format&fit=crop&w=900&q=80";

interface StoredCustomerSession {
  token: string;
  phone: string;
  maskedPhone: string;
  expiresAt: string;
}

function readStoredManageToken(bookingCode: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const urlToken = (params.get("token") || "").trim();
    const raw = window.localStorage.getItem(MANAGE_TOKENS_KEY);
    const map: Record<string, string> = raw ? JSON.parse(raw) : {};
    const code = bookingCode.trim().toUpperCase();
    if (urlToken) {
      map[code] = urlToken;
      window.localStorage.setItem(MANAGE_TOKENS_KEY, JSON.stringify(map));
      return urlToken;
    }
    return map[code] || null;
  } catch {
    return null;
  }
}

function saveStoredManageToken(bookingCode: string, token: string) {
  if (typeof window === "undefined" || !token) return;
  try {
    const raw = window.localStorage.getItem(MANAGE_TOKENS_KEY);
    const map: Record<string, string> = raw ? JSON.parse(raw) : {};
    map[bookingCode.trim().toUpperCase()] = token;
    window.localStorage.setItem(MANAGE_TOKENS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function readCustomerSession(): StoredCustomerSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CUSTOMER_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredCustomerSession;
    if (!parsed?.token || !parsed?.expiresAt) return null;
    if (Date.parse(parsed.expiresAt) <= Date.now()) {
      window.localStorage.removeItem(CUSTOMER_SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCustomerSession(session: StoredCustomerSession | null) {
  if (typeof window === "undefined") return;
  try {
    if (!session) window.localStorage.removeItem(CUSTOMER_SESSION_KEY);
    else
      window.localStorage.setItem(CUSTOMER_SESSION_KEY, JSON.stringify(session));
  } catch {
    // Ignore storage quota errors
  }
}

function getTodayIso(): string {
  const lagosMs = Date.now() + 60 * 60 * 1000;
  return new Date(lagosMs).toISOString().slice(0, 10);
}

function addDaysIso(baseIso: string, deltaDays: number): string {
  const [y, m, d] = baseIso.split("-").map(Number);
  const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function formatLocationBadge(loc: string): string {
  if (loc === "ONLINE") return "Online / Video";
  if (loc === "HOME_VISIT") return "Home / On-Site";
  return "In-Studio";
}

function formatHumanTime(hhmm: string): string {
  const [hStr, mStr] = (hhmm || "").split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return hhmm;
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

function formatHumanTimeRange(startTime: string, endTime: string): string {
  return `${formatHumanTime(startTime)} – ${formatHumanTime(endTime)}`;
}

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function buildCalendarMonthGrid(yearMonth: string): Array<{
  iso: string;
  day: number;
  inCurrentMonth: boolean;
}> {
  const [yStr, mStr] = yearMonth.split("-");
  const year = Number(yStr) || 2026;
  const monthIdx = (Number(mStr) || 1) - 1;
  const firstDayUtc = new Date(Date.UTC(year, monthIdx, 1));
  const startDow = firstDayUtc.getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, monthIdx + 1, 0)).getUTCDate();
  const prevMonthDays = new Date(Date.UTC(year, monthIdx, 0)).getUTCDate();

  const cells: Array<{ iso: string; day: number; inCurrentMonth: boolean }> = [];

  for (let i = startDow - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    const dt = new Date(Date.UTC(year, monthIdx - 1, day));
    cells.push({
      iso: dt.toISOString().slice(0, 10),
      day,
      inCurrentMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dt = new Date(Date.UTC(year, monthIdx, day));
    cells.push({
      iso: dt.toISOString().slice(0, 10),
      day,
      inCurrentMonth: true,
    });
  }

  const trailing = (7 - (cells.length % 7)) % 7;
  for (let day = 1; day <= trailing; day++) {
    const dt = new Date(Date.UTC(year, monthIdx + 1, day));
    cells.push({
      iso: dt.toISOString().slice(0, 10),
      day,
      inCurrentMonth: false,
    });
  }

  return cells;
}

function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
  const [yStr, mStr] = yearMonth.split("-");
  const dt = new Date(
    Date.UTC(Number(yStr) || 2026, (Number(mStr) || 1) - 1 + deltaMonths, 1),
  );
  return dt.toISOString().slice(0, 7);
}

async function fetchJsonWithFallback<T>(
  apiBase: string,
  relativePath: string,
  init?: RequestInit,
): Promise<T> {
  const direct = apiBase ? `${apiBase}${relativePath}` : relativePath;
  let res: Response;
  try {
    res = await fetch(direct, { cache: "no-store", ...init });
  } catch {
    if (direct !== relativePath) {
      res = await fetch(relativePath, { cache: "no-store", ...init });
    } else {
      throw new Error("Network error: could not reach booking server.");
    }
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      (data && typeof data.error === "string" && data.error) ||
        `Request failed (HTTP ${res.status}).`,
    );
  }
  return data as T;
}

// ============================================================================
// 1. Reusable Appointment Status, Deposit Checkout, Reschedule & Cancel Card
// ============================================================================

export interface PublicAppointmentStatusCardProps {
  bookingCode: string;
  manageToken?: string | null;
  apiBaseUrl?: string;
  theme?: StorefrontThemeTokens;
  onBack?: () => void;
}

export function PublicAppointmentStatusCard({
  bookingCode,
  manageToken: propManageToken,
  apiBaseUrl,
  theme,
  onBack,
}: PublicAppointmentStatusCardProps) {
  const apiBase = useMemo(
    () => (apiBaseUrl ?? resolveStorefrontApiBase()).replace(/\/+$/, ""),
    [apiBaseUrl],
  );
  const accent = theme?.accentColor || "#111827";
  const palette = theme ? resolveSurfacePalette(theme.surfaceMode) : null;
  const cardRadius = theme
    ? resolveRadiusClass(theme.borderRadius, "card")
    : "rounded-2xl";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [appointment, setAppointment] =
    useState<PublicAppointmentRecord | null>(null);
  const [rescheduleSchedule, setRescheduleSchedule] =
    useState<PublicSchedulerDaySchedule | null>(null);

  const [localManageToken, setLocalManageToken] = useState<string | null>(
    propManageToken ?? null,
  );
  const [customerSession, setCustomerSession] =
    useState<StoredCustomerSession | null>(null);

  // OTP ownership verification state
  const [showOtpVerify, setShowOtpVerify] = useState(false);
  const [otpPhone, setOtpPhone] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpDevHint, setOtpDevHint] = useState<string | null>(null);
  const [otpBusy, setOtpBusy] = useState(false);

  // Commitment Deposit Checkout state
  const [payMethod, setPayMethod] = useState<"CARD" | "BANK_TRANSFER">("CARD");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [transferRef, setTransferRef] = useState("");
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [payingDeposit, setPayingDeposit] = useState(false);

  // Reschedule / Cancel state
  const [showReschedule, setShowReschedule] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleSlot, setRescheduleSlot] = useState("");
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [cancelReason, setCancelReason] = useState("");

  useEffect(() => {
    const storedTok = propManageToken || readStoredManageToken(bookingCode);
    if (storedTok) {
      saveStoredManageToken(bookingCode, storedTok);
      setLocalManageToken(storedTok);
    }
    setCustomerSession(readCustomerSession());
  }, [bookingCode, propManageToken]);

  const loadAppointment = useCallback(
    async (
      code: string,
      targetDate?: string,
      overrideManageToken?: string | null,
      overrideAccessToken?: string | null,
    ) => {
      const clean = code.trim().toUpperCase();
      if (!clean) return;
      if (!targetDate) setLoading(true);
      else setSlotsLoading(true);
      setError(null);
      try {
        const mTok =
          overrideManageToken ?? propManageToken ?? readStoredManageToken(clean);
        const sess = overrideAccessToken ?? readCustomerSession()?.token;
        const qs = new URLSearchParams();
        if (targetDate) qs.set("rescheduleDate", targetDate);
        if (mTok) qs.set("manageToken", mTok);
        const query = qs.toString() ? `?${qs.toString()}` : "";

        const data = await fetchJsonWithFallback<{
          appointment: PublicAppointmentRecord;
          rescheduleSchedule: PublicSchedulerDaySchedule;
        }>(
          apiBase,
          `/api/v1/public/appointments/${encodeURIComponent(clean)}${query}`,
          sess
            ? { headers: { Authorization: `Bearer ${sess}` } }
            : undefined,
        );
        setAppointment(data.appointment);
        setRescheduleSchedule(data.rescheduleSchedule);
        if (!targetDate) {
          setRescheduleDate(data.appointment.appointmentDate);
        }
      } catch (err) {
        if (!targetDate) {
          setError(
            err instanceof Error ? err.message : "Appointment not found.",
          );
        } else {
          setActionError(
            err instanceof Error
              ? err.message
              : "Could not load available slots.",
          );
        }
      } finally {
        setLoading(false);
        setSlotsLoading(false);
      }
    },
    [apiBase, propManageToken],
  );

  useEffect(() => {
    void loadAppointment(bookingCode);
  }, [bookingCode, loadAppointment]);

  const handleRequestOwnershipOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpBusy(true);
    setActionError(null);
    try {
      const res = await fetchJsonWithFallback<{
        sent: boolean;
        maskedPhone: string;
        devCode?: string;
      }>(apiBase, `/api/v1/public/appointments/auth/request-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: otpPhone.trim() }),
      });
      setOtpSent(true);
      setOtpDevHint(res.devCode || null);
      setActionNotice(`6-digit verification code sent to ${res.maskedPhone}.`);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not send verification code.",
      );
    } finally {
      setOtpBusy(false);
    }
  };

  const handleVerifyOwnershipOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpBusy(true);
    setActionError(null);
    try {
      const res = await fetchJsonWithFallback<{
        verified: boolean;
        phone: string;
        maskedPhone: string;
        customerAccessToken: string;
        expiresAt: string;
      }>(apiBase, `/api/v1/public/appointments/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: otpPhone.trim(),
          code: otpCode.trim(),
        }),
      });
      const sess: StoredCustomerSession = {
        token: res.customerAccessToken,
        phone: res.phone,
        maskedPhone: res.maskedPhone,
        expiresAt: res.expiresAt,
      };
      writeCustomerSession(sess);
      setCustomerSession(sess);
      setShowOtpVerify(false);
      setOtpCode("");
      setOtpDevHint(null);
      setActionNotice("Phone verified! You can now reschedule or cancel.");
      await loadAppointment(
        bookingCode,
        undefined,
        localManageToken,
        res.customerAccessToken,
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Invalid verification code.",
      );
    } finally {
      setOtpBusy(false);
    }
  };

  const handlePayDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appointment) return;
    setActionError(null);
    setActionNotice(null);

    let cardLast4: string | undefined;
    if (payMethod === "CARD") {
      const digits = cardNumber.replace(/\D/g, "");
      if (
        digits.length < 12 ||
        cardExpiry.trim().length < 4 ||
        cardCvv.replace(/\D/g, "").length < 3
      ) {
        setActionError(
          "Enter a valid card number, expiry (MM/YY), and 3-digit CVV.",
        );
        return;
      }
      cardLast4 = digits.slice(-4);
    } else if (transferRef.trim().length < 4) {
      setActionError(
        "Complete the bank transfer and enter your transfer session/reference ID.",
      );
      return;
    }

    setPayingDeposit(true);
    try {
      const res = await fetchJsonWithFallback<{
        appointment: PublicAppointmentRecord;
      }>(
        apiBase,
        `/api/v1/public/appointments/${encodeURIComponent(appointment.bookingCode)}/pay-deposit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            paymentMethod: payMethod,
            paymentReference:
              payMethod === "BANK_TRANSFER" ? transferRef.trim() : undefined,
            cardLast4,
          }),
        },
      );
      setAppointment({
        ...res.appointment,
        canManage: appointment.canManage || Boolean(localManageToken),
      });
      setCardNumber("");
      setCardExpiry("");
      setCardCvv("");
      setActionNotice(
        `Commitment deposit (${res.appointment.depositPaidFormatted}) confirmed! Your slot is locked in.`,
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Could not confirm deposit payment.",
      );
    } finally {
      setPayingDeposit(false);
    }
  };

  const handleDateChange = (nextDate: string) => {
    setRescheduleDate(nextDate);
    setRescheduleSlot("");
    setActionError(null);
    if (nextDate && /^\d{4}-\d{2}-\d{2}$/.test(nextDate)) {
      void loadAppointment(bookingCode, nextDate);
    }
  };

  const handleConfirmReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appointment || !rescheduleDate || !rescheduleSlot) return;
    setActionBusy(true);
    setActionError(null);
    setActionNotice(null);
    try {
      const res = await fetchJsonWithFallback<{
        appointment: PublicAppointmentRecord;
      }>(
        apiBase,
        `/api/v1/public/appointments/${encodeURIComponent(appointment.bookingCode)}/reschedule`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(customerSession?.token
              ? { Authorization: `Bearer ${customerSession.token}` }
              : {}),
          },
          body: JSON.stringify({
            appointmentDate: rescheduleDate,
            startTime: rescheduleSlot,
            manageToken: localManageToken || undefined,
            customerAccessToken: customerSession?.token || undefined,
          }),
        },
      );
      setAppointment(res.appointment);
      setShowReschedule(false);
      setRescheduleSlot("");
      setActionNotice(
        `Appointment rescheduled to ${res.appointment.appointmentDate} at ${formatHumanTimeRange(res.appointment.startTime, res.appointment.endTime)}.`,
      );
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : "Could not reschedule appointment.",
      );
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!appointment) return;
    setActionBusy(true);
    setActionError(null);
    setActionNotice(null);
    try {
      const res = await fetchJsonWithFallback<{
        appointment: PublicAppointmentRecord;
      }>(
        apiBase,
        `/api/v1/public/appointments/${encodeURIComponent(appointment.bookingCode)}/cancel`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(customerSession?.token
              ? { Authorization: `Bearer ${customerSession.token}` }
              : {}),
          },
          body: JSON.stringify({
            manageToken: localManageToken || undefined,
            customerAccessToken: customerSession?.token || undefined,
            reason: cancelReason.trim() || "Cancelled by customer",
          }),
        },
      );
      setAppointment(res.appointment);
      setShowCancelConfirm(false);
      setShowReschedule(false);
      setActionNotice(
        "Your appointment has been cancelled and the slot released.",
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not cancel appointment.",
      );
    } finally {
      setActionBusy(false);
    }
  };

  const surfaceStyle: React.CSSProperties = palette
    ? {
        backgroundColor: palette.cardSurfaceBg,
        borderColor: palette.borderSubtle,
        color: palette.textPrimary,
      }
    : {
        backgroundColor: "#ffffff",
        borderColor: "#e5e7eb",
        color: "#111827",
      };

  if (loading) {
    return (
      <div
        className={`border ${cardRadius} p-6 sm:p-8 animate-pulse space-y-4`}
        style={surfaceStyle}
      >
        <div className="h-4 w-36 bg-gray-200 rounded" />
        <div className="h-7 w-52 bg-gray-200 rounded" />
        <div className="h-24 w-full bg-gray-100 rounded-xl" />
      </div>
    );
  }

  if (error || !appointment) {
    return (
      <div
        className={`border ${cardRadius} p-6 sm:p-8 space-y-4`}
        style={surfaceStyle}
      >
        <p className="text-sm font-bold text-red-600">
          {error || `Appointment "${bookingCode}" was not found.`}
        </p>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-2 rounded-xl border text-xs font-bold cursor-pointer"
            style={{ borderColor: palette?.borderSubtle || "#d1d5db" }}
          >
            ← Back
          </button>
        )}
      </div>
    );
  }

  const isCancelled = appointment.status === "CANCELLED";
  const isCompleted = appointment.status === "COMPLETED";
  const isExpired = appointment.status === "EXPIRED";
  const needsDepositPayment =
    appointment.depositNaira > 0 &&
    appointment.depositStatus === "PENDING" &&
    !isCancelled;
  const canModify = !isCancelled && !isCompleted && !isExpired;
  const isVerifiedOwner = Boolean(appointment.canManage);
  const calendarIcsHref = `${apiBase}/api/v1/public/appointments/${encodeURIComponent(appointment.bookingCode)}/calendar.ics`;

  const statusBadgeClass =
    appointment.status === "CONFIRMED" || appointment.status === "COMPLETED"
      ? "bg-emerald-500/15 text-emerald-700"
      : appointment.status === "RESCHEDULED"
        ? "bg-blue-500/15 text-blue-700"
        : appointment.status === "CANCELLED" ||
            appointment.status === "NO_SHOW" ||
            appointment.status === "EXPIRED"
          ? "bg-red-500/15 text-red-700"
          : "bg-amber-500/15 text-amber-700";

  return (
    <div
      className={`border ${cardRadius} p-6 sm:p-8 shadow-sm space-y-6`}
      style={surfaceStyle}
    >
      {/* Top Header */}
      <div
        className="flex flex-wrap items-start justify-between gap-3 border-b pb-4"
        style={{ borderColor: palette?.borderSubtle || "#e5e7eb" }}
      >
        <div className="flex items-start gap-3.5">
          {appointment.serviceImageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={resolveStorefrontImageUrl(appointment.serviceImageUrl)}
              alt={appointment.serviceName}
              className="w-14 h-14 rounded-xl object-cover border shrink-0"
              style={{ borderColor: palette?.borderSubtle || "#e5e7eb" }}
            />
          )}
          <div>
            <span
              className="text-[10px] font-extrabold uppercase tracking-wider"
              style={{ color: accent }}
            >
              {needsDepositPayment
                ? "Slot Held · Commitment Deposit Required"
                : "Appointment Confirmation & Live Status"}
            </span>
            <h3 className="text-2xl font-black mt-0.5 font-mono">
              #{appointment.bookingCode}
            </h3>
            {appointment.vendor && (
              <p
                className="text-xs mt-1"
                style={{ color: palette?.textSecondary || "#4b5563" }}
              >
                {appointment.vendor.businessName}
                {appointment.vendor.baseCity
                  ? ` · ${appointment.vendor.baseCity}${appointment.vendor.baseState ? `, ${appointment.vendor.baseState}` : ""}`
                  : ""}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-3 py-1 rounded-full text-xs font-extrabold ${statusBadgeClass}`}
          >
            {appointment.status.replace(/_/g, " ")}
          </span>
          {!isCancelled && !isExpired && (
            <a
              href={calendarIcsHref}
              download={`${appointment.bookingCode}.ics`}
              className="px-3 py-1.5 rounded-lg border text-xs font-bold hover:opacity-80"
              style={{ borderColor: palette?.borderSubtle || "#d1d5db" }}
            >
              📅 Add to Calendar (.ics)
            </a>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer hover:opacity-80"
            style={{ borderColor: palette?.borderSubtle || "#d1d5db" }}
          >
            🖨️ Receipt
          </button>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer hover:opacity-80"
              style={{ borderColor: palette?.borderSubtle || "#d1d5db" }}
            >
              ← Back
            </button>
          )}
        </div>
      </div>

      {actionNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold">
          {actionNotice}
        </div>
      )}
      {actionError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
          {actionError}
        </div>
      )}

      {/* COMMITMENT FEE / DEPOSIT CHECKOUT PANEL */}
      {needsDepositPayment && (
        <form
          onSubmit={handlePayDeposit}
          className="p-5 rounded-2xl border-2 space-y-4"
          style={{
            borderColor: accent,
            backgroundColor: `${accent}08`,
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div
                className="text-[11px] font-extrabold uppercase tracking-wider"
                style={{ color: accent }}
              >
                Step 2 · Pay Commitment Fee to Confirm Slot
              </div>
              <div className="text-lg font-black mt-0.5">
                {appointment.depositFormatted} Commitment Deposit
              </div>
              <p className="text-xs opacity-75 mt-0.5">
                Invoice{" "}
                <span className="font-mono font-bold">
                  {appointment.invoiceReference}
                </span>
                {appointment.depositExpiresAt
                  ? ` · Slot held until ${new Date(appointment.depositExpiresAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                  : ""}
              </p>
            </div>
            <div className="text-right text-xs">
              <div className="opacity-65">Total Service Fee</div>
              <div className="font-bold">{appointment.priceFormatted}</div>
              {appointment.remainingBalanceNaira > 0 && (
                <div className="text-[11px] opacity-75">
                  Balance at visit: {appointment.remainingBalanceFormatted}
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPayMethod("CARD")}
              className="py-2.5 px-3 rounded-xl border text-xs font-extrabold cursor-pointer transition-all"
              style={{
                borderColor:
                  payMethod === "CARD"
                    ? accent
                    : palette?.borderSubtle || "#d1d5db",
                backgroundColor: payMethod === "CARD" ? accent : "#ffffff",
                color: payMethod === "CARD" ? "#ffffff" : "#111827",
              }}
            >
              💳 Instant Card Checkout
            </button>
            <button
              type="button"
              onClick={() => setPayMethod("BANK_TRANSFER")}
              className="py-2.5 px-3 rounded-xl border text-xs font-extrabold cursor-pointer transition-all"
              style={{
                borderColor:
                  payMethod === "BANK_TRANSFER"
                    ? accent
                    : palette?.borderSubtle || "#d1d5db",
                backgroundColor:
                  payMethod === "BANK_TRANSFER" ? accent : "#ffffff",
                color: payMethod === "BANK_TRANSFER" ? "#ffffff" : "#111827",
              }}
            >
              🏦 Bank Transfer (Escrow)
            </button>
          </div>

          {payMethod === "CARD" ? (
            <div className="grid sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                inputMode="numeric"
                value={cardNumber}
                onChange={(e) => setCardNumber(e.target.value)}
                placeholder="Card number (16 digits)"
                className="sm:col-span-3 px-3.5 py-2.5 rounded-xl border text-xs font-mono bg-white text-gray-900"
                style={{ borderColor: palette?.borderSubtle || "#d1d5db" }}
              />
              <input
                type="text"
                value={cardExpiry}
                onChange={(e) => setCardExpiry(e.target.value)}
                placeholder="MM / YY"
                maxLength={7}
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border text-xs font-mono bg-white text-gray-900"
                style={{ borderColor: palette?.borderSubtle || "#d1d5db" }}
              />
              <input
                type="password"
                inputMode="numeric"
                value={cardCvv}
                onChange={(e) => setCardCvv(e.target.value)}
                placeholder="CVV"
                maxLength={4}
                className="px-3.5 py-2.5 rounded-xl border text-xs font-mono bg-white text-gray-900"
                style={{ borderColor: palette?.borderSubtle || "#d1d5db" }}
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-white border border-gray-200 text-gray-900 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Bank</span>
                  <span className="font-bold">
                    {appointment.virtualBankName ||
                      "Moniepoint MFB (Monnify Escrow)"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Account Number</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-sm">
                      {appointment.virtualAccountNumber || "8049201842"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(
                          appointment.virtualAccountNumber || "8049201842",
                        );
                        setCopiedAccount(true);
                        setTimeout(() => setCopiedAccount(false), 1800);
                      }}
                      className="px-2 py-0.5 rounded bg-gray-100 text-[10px] font-bold cursor-pointer"
                    >
                      {copiedAccount ? "Copied!" : "Copy"}
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Account Name</span>
                  <span className="font-semibold">
                    {appointment.virtualAccountName ||
                      appointment.vendor?.businessName}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-gray-100">
                  <span className="text-gray-500">Exact Amount</span>
                  <span className="font-black text-emerald-700">
                    {appointment.depositFormatted}
                  </span>
                </div>
              </div>

              <input
                type="text"
                value={transferRef}
                onChange={(e) => setTransferRef(e.target.value)}
                placeholder="Enter bank transfer session ID / reference *"
                className="w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono bg-white text-gray-900"
                style={{ borderColor: palette?.borderSubtle || "#d1d5db" }}
              />
            </div>
          )}

          <button
            type="submit"
            disabled={payingDeposit}
            className="w-full py-3 rounded-xl text-xs font-extrabold text-white cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: accent }}
          >
            {payingDeposit
              ? "Verifying Commitment Deposit..."
              : `Pay ${appointment.depositFormatted} & Confirm Appointment →`}
          </button>
        </form>
      )}

      {/* 3-Step Status Timeline */}
      <div className="grid grid-cols-3 gap-2.5 text-xs">
        {[
          {
            step: "1. Reserved",
            done: true,
            sub: new Date(appointment.createdAt).toLocaleDateString(),
          },
          {
            step: isCancelled
              ? "2. Cancelled"
              : appointment.depositNaira > 0
                ? "2. Deposit & Confirm"
                : "2. Confirmed",
            done:
              appointment.status === "CONFIRMED" ||
              appointment.status === "RESCHEDULED" ||
              appointment.status === "COMPLETED",
            cancelled: isCancelled || isExpired,
            sub:
              appointment.depositStatus === "PAID"
                ? `Paid ${appointment.depositPaidFormatted}`
                : appointment.depositStatus === "REFUNDED"
                  ? "Deposit Refunded"
                  : appointment.depositStatus === "FORFEITED"
                    ? "Deposit Forfeited"
                    : needsDepositPayment
                      ? `Due: ${appointment.depositFormatted}`
                      : isCancelled
                        ? "Slot Released"
                        : "Slot Confirmed",
          },
          {
            step: "3. Attended",
            done: isCompleted || Boolean(appointment.checkedInAt),
            sub: isCompleted
              ? "Completed"
              : appointment.checkedInAt
                ? "Checked In"
                : appointment.appointmentDate,
          },
        ].map((s) => (
          <div
            key={s.step}
            className="p-3 rounded-xl border"
            style={{
              borderColor: s.cancelled
                ? "#fecaca"
                : s.done
                  ? accent
                  : palette?.borderSubtle || "#e5e7eb",
              backgroundColor: s.cancelled
                ? "rgba(239,68,68,0.06)"
                : s.done
                  ? `${accent}12`
                  : "transparent",
            }}
          >
            <div className="font-extrabold">{s.step}</div>
            <div
              className="text-[11px] mt-0.5"
              style={{ color: palette?.textMuted || "#6b7280" }}
            >
              {s.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Appointment & Financial Receipt Grid */}
      <div
        className="grid sm:grid-cols-2 gap-4 p-4 rounded-xl border text-sm"
        style={{
          borderColor: palette?.borderSubtle || "#e5e7eb",
          backgroundColor: palette?.sectionAltBg || "#f9fafb",
        }}
      >
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider opacity-60">
            Service
          </div>
          <div className="font-extrabold mt-0.5">{appointment.serviceName}</div>
          <div className="text-xs opacity-75 mt-0.5">
            {appointment.durationMinutes} mins ·{" "}
            {formatLocationBadge(appointment.locationType)} ·{" "}
            {appointment.priceFormatted}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider opacity-60">
            Scheduled Date &amp; Time
          </div>
          <div className="font-extrabold mt-0.5">
            {appointment.appointmentDate}
          </div>
          <div className="text-xs opacity-75 mt-0.5">
            {formatHumanTimeRange(appointment.startTime, appointment.endTime)}
            {appointment.partySize > 1
              ? ` · Party of ${appointment.partySize}`
              : ""}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider opacity-60">
            Customer
          </div>
          <div className="font-bold mt-0.5">{appointment.customerName}</div>
          <div className="text-xs opacity-75 mt-0.5">
            {appointment.customerPhone}
            {appointment.customerEmail ? ` · ${appointment.customerEmail}` : ""}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-wider opacity-60">
            Payment &amp; Receipt ({appointment.invoiceReference})
          </div>
          {appointment.depositNaira > 0 ? (
            <div className="text-xs mt-0.5 space-y-0.5">
              <div>
                Commitment Fee:{" "}
                <span className="font-bold">
                  {appointment.depositFormatted} ({appointment.depositStatus})
                </span>
              </div>
              {appointment.paymentReference && (
                <div className="font-mono text-[11px] opacity-75">
                  Ref: {appointment.paymentReference}
                </div>
              )}
              <div>
                Balance at Appointment:{" "}
                <span className="font-bold">
                  {appointment.remainingBalanceFormatted}
                </span>
              </div>
            </div>
          ) : (
            <div className="text-xs mt-0.5 opacity-80">
              No upfront deposit required ({appointment.priceFormatted})
            </div>
          )}
        </div>
      </div>

      {/* Customer Self-Service Actions: Verified Owner vs OTP Verification Gate */}
      {canModify && (
        <div className="space-y-4">
          {!isVerifiedOwner ? (
            <div
              className="p-4 rounded-xl border space-y-3"
              style={{ borderColor: palette?.borderSubtle || "#e5e7eb" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold">
                    🔒 Verify Ownership to Reschedule or Cancel
                  </div>
                  <p className="text-[11px] opacity-75 mt-0.5">
                    Confirm the phone number on this booking with a 6-digit OTP
                    code to unlock modifications.
                  </p>
                </div>
                {!showOtpVerify && (
                  <button
                    type="button"
                    onClick={() => setShowOtpVerify(true)}
                    className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white cursor-pointer"
                    style={{ backgroundColor: accent }}
                  >
                    Verify Phone via OTP →
                  </button>
                )}
              </div>

              {showOtpVerify && (
                <div className="space-y-3 pt-2 border-t border-gray-200/60">
                  {!otpSent ? (
                    <form
                      onSubmit={handleRequestOwnershipOtp}
                      className="flex flex-col sm:flex-row gap-2"
                    >
                      <input
                        required
                        type="tel"
                        value={otpPhone}
                        onChange={(e) => setOtpPhone(e.target.value)}
                        placeholder="Enter phone used when booking (+234...)"
                        className="flex-1 px-3.5 py-2 rounded-xl border text-xs bg-transparent"
                        style={{
                          borderColor: palette?.borderSubtle || "#d1d5db",
                        }}
                      />
                      <button
                        type="submit"
                        disabled={otpBusy}
                        className="px-4 py-2 rounded-xl text-xs font-extrabold text-white cursor-pointer disabled:opacity-50"
                        style={{ backgroundColor: accent }}
                      >
                        {otpBusy ? "Sending..." : "Send 6-Digit Code"}
                      </button>
                    </form>
                  ) : (
                    <form
                      onSubmit={handleVerifyOwnershipOtp}
                      className="space-y-2"
                    >
                      {otpDevHint && (
                        <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-mono">
                          Dev OTP Code: <strong>{otpDevHint}</strong>
                        </div>
                      )}
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          required
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpCode}
                          onChange={(e) =>
                            setOtpCode(e.target.value.replace(/\D/g, ""))
                          }
                          placeholder="Enter 6-digit code"
                          className="flex-1 px-3.5 py-2 rounded-xl border text-xs font-mono font-bold tracking-widest bg-transparent"
                          style={{
                            borderColor: palette?.borderSubtle || "#d1d5db",
                          }}
                        />
                        <button
                          type="submit"
                          disabled={otpBusy || otpCode.length !== 6}
                          className="px-4 py-2 rounded-xl text-xs font-extrabold text-white cursor-pointer disabled:opacity-50"
                          style={{ backgroundColor: accent }}
                        >
                          {otpBusy ? "Verifying..." : "Verify & Unlock"}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowReschedule((v) => !v);
                    setShowCancelConfirm(false);
                    setActionError(null);
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-extrabold text-white cursor-pointer transition-opacity hover:opacity-90"
                  style={{ backgroundColor: accent }}
                >
                  {showReschedule
                    ? "Close Rescheduler"
                    : "Reschedule Appointment"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCancelConfirm((v) => !v);
                    setShowReschedule(false);
                    setActionError(null);
                  }}
                  className="px-4 py-2.5 rounded-xl text-xs font-extrabold border border-red-200 text-red-600 bg-red-50/60 cursor-pointer hover:bg-red-50"
                >
                  Cancel Appointment
                </button>
                {appointment.vendor?.slug && (
                  <a
                    href={`/${encodeURIComponent(appointment.vendor.slug)}`}
                    className="px-4 py-2.5 rounded-xl text-xs font-bold border"
                    style={{ borderColor: palette?.borderSubtle || "#d1d5db" }}
                  >
                    Visit Storefront →
                  </a>
                )}
              </div>

              {showReschedule && (
                <form
                  onSubmit={handleConfirmReschedule}
                  className="p-4 sm:p-5 rounded-xl border space-y-4"
                  style={{ borderColor: palette?.borderSubtle || "#e5e7eb" }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="font-extrabold text-sm">
                      Pick a New Date &amp; Time Slot
                    </div>
                    <input
                      type="date"
                      min={getTodayIso()}
                      value={rescheduleDate}
                      onChange={(e) => handleDateChange(e.target.value)}
                      className="px-3 py-2 rounded-xl border text-sm bg-transparent"
                      style={{
                        borderColor: palette?.borderSubtle || "#d1d5db",
                      }}
                    />
                  </div>

                  {slotsLoading ? (
                    <p className="text-xs opacity-70">
                      Checking open time slots...
                    </p>
                  ) : !rescheduleSchedule?.isOpen ? (
                    <p className="text-xs font-semibold text-amber-700">
                      {rescheduleSchedule?.closedReason ||
                        `Store is closed for appointments on ${rescheduleDate}. Try another day.`}
                    </p>
                  ) : rescheduleSchedule.slots.filter((s) => s.available)
                      .length === 0 ? (
                    <p className="text-xs font-semibold text-amber-700">
                      No open slots left on {rescheduleDate}. Please choose
                      another date.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {rescheduleSchedule.slots.map((slot) => {
                        const selected = rescheduleSlot === slot.startTime;
                        return (
                          <button
                            key={slot.startTime}
                            type="button"
                            disabled={!slot.available}
                            onClick={() => setRescheduleSlot(slot.startTime)}
                            className={`px-3 py-2 rounded-xl border text-xs font-bold text-left transition-all ${
                              !slot.available
                                ? "opacity-40 cursor-not-allowed line-through"
                                : "cursor-pointer"
                            }`}
                            style={{
                              borderColor: selected
                                ? accent
                                : palette?.borderSubtle || "#d1d5db",
                              backgroundColor: selected
                                ? accent
                                : "transparent",
                              color: selected ? "#ffffff" : "inherit",
                            }}
                          >
                            <div>{slot.label}</div>
                            {slot.capacity > 1 && slot.available && (
                              <div className="text-[10px] opacity-80">
                                {slot.remaining} left
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex justify-end gap-2">
                    <button
                      type="submit"
                      disabled={!rescheduleSlot || actionBusy}
                      className="px-4 py-2 rounded-xl text-xs font-extrabold text-white disabled:opacity-50 cursor-pointer"
                      style={{ backgroundColor: accent }}
                    >
                      {actionBusy ? "Saving..." : "Confirm New Slot"}
                    </button>
                  </div>
                </form>
              )}

              {showCancelConfirm && (
                <div className="p-4 sm:p-5 rounded-xl border border-red-200 bg-red-50/50 space-y-3">
                  <div className="text-sm font-extrabold text-red-900">
                    Cancel appointment #{appointment.bookingCode}?
                  </div>
                  <input
                    type="text"
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    placeholder="Reason for cancellation (optional)"
                    className="w-full px-3 py-2 rounded-xl border border-red-200 text-xs bg-white text-gray-900"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCancelConfirm(false)}
                      className="px-3 py-1.5 rounded-lg border border-gray-300 bg-white text-gray-700 text-xs font-bold cursor-pointer"
                    >
                      Keep Booking
                    </button>
                    <button
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleConfirmCancel()}
                      className="px-4 py-1.5 rounded-lg bg-red-600 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                    >
                      {actionBusy ? "Cancelling..." : "Yes, Cancel Appointment"}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2. Customer "My Appointments" Verified History Portal
// ============================================================================

export function CustomerAppointmentsPortal({
  storeSlug,
  apiBaseUrl,
  theme,
  onSelectAppointment,
}: {
  storeSlug?: string;
  apiBaseUrl?: string;
  theme: StorefrontThemeTokens;
  onSelectAppointment: (bookingCode: string) => void;
}) {
  const apiBase = useMemo(
    () => (apiBaseUrl ?? resolveStorefrontApiBase()).replace(/\/+$/, ""),
    [apiBaseUrl],
  );
  const palette = resolveSurfacePalette(theme.surfaceMode);
  const cardRadius = resolveRadiusClass(theme.borderRadius, "card");
  const accent = theme.accentColor;

  const [session, setSession] = useState<StoredCustomerSession | null>(() =>
    readCustomerSession(),
  );
  const [phoneInput, setPhoneInput] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [appointments, setAppointments] = useState<PublicAppointmentRecord[]>(
    [],
  );
  const [loadingList, setLoadingList] = useState(false);

  const loadMyAppointments = useCallback(
    async (tok: string) => {
      setLoadingList(true);
      setError(null);
      try {
        const qs = storeSlug
          ? `?storeSlug=${encodeURIComponent(storeSlug)}`
          : "";
        const res = await fetchJsonWithFallback<{
          appointments: PublicAppointmentRecord[];
        }>(apiBase, `/api/v1/public/appointments/my${qs}`, {
          headers: { Authorization: `Bearer ${tok}` },
        });
        setAppointments(res.appointments || []);
      } catch (err) {
        writeCustomerSession(null);
        setSession(null);
        setError(
          err instanceof Error
            ? err.message
            : "Session expired. Please verify your phone again.",
        );
      } finally {
        setLoadingList(false);
      }
    },
    [apiBase, storeSlug],
  );

  useEffect(() => {
    if (session?.token) {
      void loadMyAppointments(session.token);
    }
  }, [session?.token, loadMyAppointments]);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetchJsonWithFallback<{
        sent: boolean;
        maskedPhone: string;
        devCode?: string;
      }>(apiBase, `/api/v1/public/appointments/auth/request-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phoneInput.trim() }),
      });
      setOtpSent(true);
      setDevCode(res.devCode || null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not send verification code.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetchJsonWithFallback<{
        phone: string;
        maskedPhone: string;
        customerAccessToken: string;
        expiresAt: string;
      }>(apiBase, `/api/v1/public/appointments/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phoneInput.trim(),
          code: otpCode.trim(),
        }),
      });
      const next: StoredCustomerSession = {
        token: res.customerAccessToken,
        phone: res.phone,
        maskedPhone: res.maskedPhone,
        expiresAt: res.expiresAt,
      };
      writeCustomerSession(next);
      setSession(next);
      setOtpSent(false);
      setOtpCode("");
      setDevCode(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Invalid verification code.",
      );
    } finally {
      setBusy(false);
    }
  };

  if (!session) {
    return (
      <div
        className={`${cardRadius} border p-6 @md:p-8 max-w-lg mx-auto space-y-4 shadow-sm`}
        style={{
          borderColor: palette.borderSubtle,
          backgroundColor: palette.cardSurfaceBg,
          color: palette.textPrimary,
        }}
      >
        <div>
          <span
            className="text-[10px] font-extrabold uppercase tracking-wider"
            style={{ color: accent }}
          >
            Verified Customer Access
          </span>
          <h3 className="text-lg font-extrabold mt-0.5">
            Sign In to View My Appointments
          </h3>
          <p className="text-xs mt-1" style={{ color: palette.textSecondary }}>
            Verify your phone number with a one-time 6-digit code to view your
            appointment history, pay deposits, reschedule, or cancel.
          </p>
        </div>

        {error && (
          <p className="text-xs font-semibold text-red-600">{error}</p>
        )}

        {!otpSent ? (
          <form onSubmit={handleSendOtp} className="space-y-3">
            <input
              required
              type="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="Phone number (e.g. 08031234567 or +234...)"
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm bg-transparent"
              style={{ borderColor: palette.borderSubtle }}
            />
            <StorefrontButton
              type="submit"
              theme={theme}
              disabled={busy}
              className="w-full py-2.5 font-extrabold"
              style={{ backgroundColor: accent, color: "#ffffff" }}
            >
              {busy ? "Sending Code..." : "Send 6-Digit Verification Code →"}
            </StorefrontButton>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="space-y-3">
            {devCode && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-mono">
                Dev Verification Code: <strong>{devCode}</strong>
              </div>
            )}
            <input
              required
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otpCode}
              onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ""))}
              placeholder="Enter 6-digit code"
              className="w-full px-3.5 py-2.5 rounded-xl border text-center font-mono font-bold tracking-[0.35em] text-base bg-transparent"
              style={{ borderColor: palette.borderSubtle }}
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setOtpSent(false);
                  setOtpCode("");
                }}
                className="px-3.5 py-2.5 rounded-xl border text-xs font-bold cursor-pointer"
                style={{ borderColor: palette.borderSubtle }}
              >
                Change Phone
              </button>
              <StorefrontButton
                type="submit"
                theme={theme}
                disabled={busy || otpCode.length !== 6}
                className="flex-1 py-2.5 font-extrabold"
                style={{ backgroundColor: accent, color: "#ffffff" }}
              >
                {busy ? "Verifying..." : "Verify & View Appointments →"}
              </StorefrontButton>
            </div>
          </form>
        )}
      </div>
    );
  }

  return (
    <div
      className={`${cardRadius} border p-5 @md:p-6 space-y-4 shadow-sm`}
      style={{
        borderColor: palette.borderSubtle,
        backgroundColor: palette.cardSurfaceBg,
        color: palette.textPrimary,
      }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b pb-3"
        style={{ borderColor: palette.borderSubtle }}
      >
        <div>
          <div className="text-sm font-extrabold">
            My Appointments ({appointments.length})
          </div>
          <div className="text-xs" style={{ color: palette.textMuted }}>
            Signed in as {session.maskedPhone}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            writeCustomerSession(null);
            setSession(null);
            setAppointments([]);
          }}
          className="px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer"
          style={{ borderColor: palette.borderSubtle }}
        >
          Sign Out
        </button>
      </div>

      {loadingList ? (
        <p className="text-xs py-6 text-center opacity-70">
          Loading your appointments...
        </p>
      ) : appointments.length === 0 ? (
        <p
          className="text-xs py-6 text-center"
          style={{ color: palette.textSecondary }}
        >
          No appointments found for {session.maskedPhone} yet.
        </p>
      ) : (
        <div className="grid gap-3 @md:grid-cols-2">
          {appointments.map((appt) => (
            <button
              key={appt.id}
              type="button"
              onClick={() => onSelectAppointment(appt.bookingCode)}
              className="text-left p-4 rounded-xl border transition-all hover:opacity-90 cursor-pointer flex items-start gap-3"
              style={{ borderColor: palette.borderSubtle }}
            >
              {appt.serviceImageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resolveStorefrontImageUrl(appt.serviceImageUrl)}
                  alt={appt.serviceName}
                  className="w-14 h-14 rounded-lg object-cover shrink-0"
                />
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-black">
                    #{appt.bookingCode}
                  </span>
                  <span
                    className="text-[10px] font-extrabold px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: `${accent}15`, color: accent }}
                  >
                    {appt.status.replace(/_/g, " ")}
                  </span>
                </div>
                <div className="font-extrabold text-sm mt-0.5 truncate">
                  {appt.serviceName}
                </div>
                <div
                  className="text-xs mt-0.5"
                  style={{ color: palette.textSecondary }}
                >
                  {appt.appointmentDate} ·{" "}
                  {formatHumanTimeRange(appt.startTime, appt.endTime)}
                </div>
                {appt.depositNaira > 0 && (
                  <div
                    className="text-[11px] font-semibold mt-1"
                    style={{ color: accent }}
                  >
                    Deposit: {appt.depositFormatted} ({appt.depositStatus})
                  </div>
                )}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 3. Editorial Storefront Booking & Real-Time Service Scheduler Section
//    Follows the split editorial hero + overlapping floating Appointments card
//    + interactive S M T W T F S month calendar + circular showcase layout,
//    while adapting its color palette & typography to `config.theme`.
// ============================================================================

export interface StorefrontSchedulerSectionProps {
  vendor: StorefrontVendorSummary;
  config: StorefrontConfig;
  products: StorefrontProduct[];
  initialServiceId?: string | null;
  apiBaseUrl?: string;
  isStudioMode?: boolean;
  onOpenProduct: (product: StorefrontProduct) => void;
  onBrowseCatalog: () => void;
}

export function StorefrontSchedulerSection({
  vendor,
  config,
  products,
  initialServiceId,
  apiBaseUrl,
  isStudioMode = false,
  onOpenProduct,
  onBrowseCatalog,
}: StorefrontSchedulerSectionProps) {
  const apiBase = useMemo(
    () => (apiBaseUrl ?? resolveStorefrontApiBase()).replace(/\/+$/, ""),
    [apiBaseUrl],
  );
  const palette = resolveSurfacePalette(config.theme.surfaceMode);
  const cardRadius = resolveRadiusClass(config.theme.borderRadius, "card");
  const buttonRadius = resolveRadiusClass(config.theme.borderRadius, "button");
  const headingFont = resolveHeadingFontStyle(config.theme.fontPairing);
  const accent = config.theme.accentColor || "#111827";
  const isDarkSurface = config.theme.surfaceMode === "dark-luxury";

  const appointmentCardRef = useRef<HTMLDivElement | null>(null);

  const [portalTab, setPortalTab] = useState<"book" | "my-appointments">(
    "book",
  );
  const [services, setServices] = useState<PublicSchedulerService[]>([]);
  const [serviceSearch, setServiceSearch] = useState("");
  const [serviceCategory, setServiceCategory] = useState("ALL");
  const [selectedServiceId, setSelectedServiceId] = useState<string>("");
  const [activeGalleryImage, setActiveGalleryImage] = useState<string>("");

  const todayIso = useMemo(() => getTodayIso(), []);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [calendarMonth, setCalendarMonth] = useState<string>(() =>
    todayIso.slice(0, 7),
  );
  const [schedule, setSchedule] =
    useState<PublicSchedulerDaySchedule | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string>("");

  const [loadingScheduler, setLoadingScheduler] = useState<boolean>(true);
  const [loadingSlots, setLoadingSlots] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [partySize, setPartySize] = useState(1);
  const [notes, setNotes] = useState("");
  const [agreedTerms, setAgreedTerms] = useState(true);

  const [activeBookingCode, setActiveBookingCode] = useState<string | null>(
    null,
  );
  const [activeManageToken, setActiveManageToken] = useState<string | null>(
    null,
  );
  const [lookupInput, setLookupInput] = useState("");
  const [showLookupBar, setShowLookupBar] = useState(false);

  const loadScheduler = useCallback(
    async (svcId?: string, dateStr?: string, initial = false) => {
      if (isStudioMode && !vendor.slug) {
        setLoadingScheduler(false);
        return;
      }
      if (initial) setLoadingScheduler(true);
      else setLoadingSlots(true);
      try {
        const qs = new URLSearchParams();
        if (svcId) qs.set("serviceId", svcId);
        if (dateStr) qs.set("date", dateStr);
        const query = qs.toString() ? `?${qs.toString()}` : "";
        const data = await fetchJsonWithFallback<{
          services: PublicSchedulerService[];
          selectedServiceId: string | null;
          selectedDate: string;
          schedule: PublicSchedulerDaySchedule | null;
        }>(
          apiBase,
          `/api/v1/public/storefront/${encodeURIComponent(vendor.slug)}/scheduler${query}`,
        );
        setServices(data.services || []);
        if (data.selectedServiceId) {
          setSelectedServiceId(data.selectedServiceId);
        }
        if (data.selectedDate) {
          setSelectedDate(data.selectedDate);
          setCalendarMonth(data.selectedDate.slice(0, 7));
        }
        setSchedule(data.schedule);
      } catch {
        // Leave services empty so Studio preview or WhatsApp inquiry mode renders inside the editorial layout
      } finally {
        setLoadingScheduler(false);
        setLoadingSlots(false);
      }
    },
    [apiBase, isStudioMode, vendor.slug],
  );

  useEffect(() => {
    void loadScheduler(initialServiceId || undefined, selectedDate, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vendor.slug, initialServiceId]);

  // Sample preview service used ONLY when previewing in Storefront Studio before the vendor adds their first real service
  const studioPreviewServices = useMemo<PublicSchedulerService[]>(() => {
    if (!isStudioMode || services.length > 0) return services;
    return [
      {
        id: "__studio_sample_1__",
        name: "Signature Studio Consultation & Care",
        category: "Signature Studio",
        description:
          "Personalized one-on-one studio session tailored to your preferences, includes consultation and finishing.",
        imageUrl:
          config.copy.heroImageUrl ||
          products[0]?.primaryImageUrl ||
          DEFAULT_EDITORIAL_HERO_IMAGE,
        imageGallery: [
          config.copy.heroImageUrl ||
            products[0]?.primaryImageUrl ||
            DEFAULT_EDITORIAL_HERO_IMAGE,
          products[1]?.primaryImageUrl || DEFAULT_EDITORIAL_CIRCLE_IMAGE,
        ],
        durationMinutes: 60,
        bufferMinutes: 15,
        slotCapacity: 2,
        priceNaira: 25000,
        priceFormatted: "₦25,000",
        depositNaira: 5000,
        depositFormatted: "₦5,000",
        requiresDeposit: true,
        depositHoldMinutes: 30,
        minNoticeHours: 2,
        maxAdvanceDays: 60,
        cancelCutoffHours: 12,
        locationType: "IN_STORE",
        locationDetails: vendor.baseCity || "Main Studio",
        autoConfirm: true,
      },
    ];
  }, [config.copy.heroImageUrl, isStudioMode, products, services, vendor.baseCity]);

  const displayServices =
    services.length > 0 ? services : studioPreviewServices;
  const isUsingStudioSample = services.length === 0 && isStudioMode;

  const serviceCategories = useMemo(
    () =>
      Array.from(
        new Set(displayServices.map((s) => s.category).filter(Boolean)),
      ),
    [displayServices],
  );

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase();
    return displayServices.filter((s) => {
      if (serviceCategory !== "ALL" && s.category !== serviceCategory) {
        return false;
      }
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [displayServices, serviceSearch, serviceCategory]);

  const selectedService = useMemo(
    () =>
      displayServices.find((s) => s.id === selectedServiceId) ??
      filteredServices[0] ??
      displayServices[0] ??
      null,
    [displayServices, filteredServices, selectedServiceId],
  );

  useEffect(() => {
    setActiveGalleryImage(selectedService?.imageUrl || "");
  }, [selectedService?.id, selectedService?.imageUrl]);

  const effectiveSlots = useMemo<PublicSchedulerSlot[]>(() => {
    if (schedule?.slots && schedule.slots.length > 0) {
      return schedule.slots;
    }
    if (isUsingStudioSample) {
      return [
        {
          startTime: "10:00",
          endTime: "11:00",
          label: "10:00 AM – 11:00 AM",
          capacity: 2,
          booked: 0,
          remaining: 2,
          available: true,
        },
        {
          startTime: "12:00",
          endTime: "13:00",
          label: "12:00 PM – 1:00 PM",
          capacity: 2,
          booked: 1,
          remaining: 1,
          available: true,
        },
        {
          startTime: "15:00",
          endTime: "16:00",
          label: "3:00 PM – 4:00 PM",
          capacity: 2,
          booked: 0,
          remaining: 2,
          available: true,
        },
      ];
    }
    return [];
  }, [isUsingStudioSample, schedule?.slots]);

  const availableSlots = useMemo(
    () => effectiveSlots.filter((s) => s.available),
    [effectiveSlots],
  );

  useEffect(() => {
    if (
      !selectedSlot &&
      availableSlots.length > 0 &&
      availableSlots[0]?.startTime
    ) {
      setSelectedSlot(availableSlots[0].startTime);
    }
  }, [availableSlots, selectedSlot]);

  const maxBookableIso = useMemo(
    () => addDaysIso(todayIso, selectedService?.maxAdvanceDays ?? 90),
    [selectedService?.maxAdvanceDays, todayIso],
  );

  const calendarCells = useMemo(
    () => buildCalendarMonthGrid(calendarMonth),
    [calendarMonth],
  );

  const calendarTitle = useMemo(() => {
    const [yStr, mStr] = calendarMonth.split("-");
    const mName = MONTH_NAMES[(Number(mStr) || 1) - 1] || "";
    return `${mName} ${yStr}`;
  }, [calendarMonth]);

  const handleSelectService = (svcId: string) => {
    setSelectedServiceId(svcId);
    setSelectedSlot("");
    setPartySize(1);
    setFormError(null);
    if (!svcId.startsWith("__studio_")) {
      void loadScheduler(svcId, selectedDate, false);
    }
  };

  const handleSelectDate = (nextDate: string) => {
    if (!nextDate || nextDate < todayIso || nextDate > maxBookableIso) return;
    setSelectedDate(nextDate);
    setCalendarMonth(nextDate.slice(0, 7));
    setSelectedSlot("");
    setFormError(null);
    if (selectedService && !selectedService.id.startsWith("__studio_")) {
      void loadScheduler(selectedService.id, nextDate, false);
    }
  };

  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();

    // If vendor has 0 published services on a live store, open WhatsApp direct inquiry with the filled details
    if (services.length === 0) {
      if (isStudioMode) {
        setFormError(
          "Studio Preview: Add your bookable services in Dashboard → Bookings → Bookable Services to accept live slot reservations.",
        );
        return;
      }
      if (vendor.whatsappPhone) {
        const msg = `Hi ${vendor.businessName}, I'd like to book an appointment on ${selectedDate}${customerName ? ` (${customerName})` : ""}${notes ? ` — ${notes}` : ""}.`;
        window.open(
          `https://wa.me/${vendor.whatsappPhone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(msg)}`,
          "_blank",
          "noopener,noreferrer",
        );
      }
      return;
    }

    if (!selectedService) return;
    if (!selectedSlot) {
      setFormError("Please choose an available time slot.");
      return;
    }
    if (!customerName.trim() || customerName.trim().length < 2) {
      setFormError("Please enter your full name.");
      return;
    }
    if (customerPhone.replace(/\D/g, "").length < 7) {
      setFormError("Please enter a valid phone number.");
      return;
    }
    if (
      customerEmail.trim() &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customerEmail.trim())
    ) {
      setFormError("Please enter a valid email address.");
      return;
    }
    if (!agreedTerms) {
      setFormError("Please accept the booking & deposit terms to proceed.");
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const res = await fetchJsonWithFallback<{
        appointment: PublicAppointmentRecord;
        manageToken: string;
        depositRequired: boolean;
      }>(
        apiBase,
        `/api/v1/public/storefront/${encodeURIComponent(vendor.slug)}/appointments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            serviceId: selectedService.id,
            customerName: customerName.trim(),
            customerPhone: customerPhone.trim(),
            customerEmail: customerEmail.trim() || undefined,
            appointmentDate: selectedDate,
            startTime: selectedSlot,
            partySize,
            notes: notes.trim() || undefined,
          }),
        },
      );
      if (res.manageToken) {
        saveStoredManageToken(res.appointment.bookingCode, res.manageToken);
        setActiveManageToken(res.manageToken);
      }
      setActiveBookingCode(res.appointment.bookingCode);
      setSelectedSlot("");
      setNotes("");
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Could not book appointment. Please try another slot.",
      );
      void loadScheduler(selectedService.id, selectedDate, false);
    } finally {
      setSubmitting(false);
    }
  };

  const bookableProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          Number(p.customFields?.bookingMoq || 0) > 0 ||
          String(p.customFields?.bookingEnabled || "").toLowerCase() ===
            "true" ||
          String(p.customFields?.isBookable || "").toLowerCase() === "true",
      ),
    [products],
  );

  const totalPriceNaira = (selectedService?.priceNaira ?? 0) * partySize;
  const totalDepositNaira = (selectedService?.depositNaira ?? 0) * partySize;
  const balanceDueNaira = Math.max(0, totalPriceNaira - totalDepositNaira);

  const heroImageSrc =
    resolveStorefrontImageUrl(activeGalleryImage) ||
    resolveStorefrontImageUrl(selectedService?.imageUrl || "") ||
    resolveStorefrontImageUrl(config.copy.heroImageUrl || "") ||
    resolveStorefrontImageUrl(products[0]?.primaryImageUrl || "") ||
    DEFAULT_EDITORIAL_HERO_IMAGE;

  const circleShowcaseImageSrc =
    resolveStorefrontImageUrl(selectedService?.imageGallery?.[1] || "") ||
    resolveStorefrontImageUrl(products[1]?.primaryImageUrl || "") ||
    resolveStorefrontImageUrl(selectedService?.imageUrl || "") ||
    DEFAULT_EDITORIAL_CIRCLE_IMAGE;

  // Dynamic Hero Band tint derived from storefront theme palette + accent color
  const heroBandStyle: React.CSSProperties = isDarkSurface
    ? {
        background: `linear-gradient(125deg, #171920 0%, ${accent}26 100%)`,
        borderBottom: `1px solid ${palette.borderSubtle}`,
      }
    : {
        background: `linear-gradient(125deg, ${palette.sectionAltBg} 0%, ${accent}22 55%, ${accent}34 100%)`,
        borderBottom: `1px solid ${palette.borderSubtle}`,
      };

  const floatingCardBorder = isDarkSurface ? palette.borderSubtle : `${accent}28`;

  return (
    <div
      className="w-full"
      style={{
        backgroundColor: palette.pageBg,
        color: palette.textPrimary,
      }}
    >
      {/* =====================================================================
          PORTAL OVERRIDE VIEW: MY APPOINTMENTS OR SINGLE APPOINTMENT TRACKER
         ===================================================================== */}
      {(activeBookingCode || portalTab === "my-appointments") && (
        <section className="max-w-4xl mx-auto px-4 @md:px-8 py-10 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p
                className="text-[11px] font-extrabold uppercase tracking-[0.18em]"
                style={{ color: accent }}
              >
                {vendor.businessName} · Appointments Portal
              </p>
              <h2
                className="text-2xl font-black mt-0.5"
                style={{ ...headingFont, color: palette.textPrimary }}
              >
                {activeBookingCode
                  ? `Booking #${activeBookingCode}`
                  : "My Verified Appointments"}
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveBookingCode(null);
                  setActiveManageToken(null);
                  setPortalTab("book");
                }}
                className="px-4 py-2 rounded-full text-xs font-extrabold border cursor-pointer"
                style={{
                  borderColor: palette.borderSubtle,
                  backgroundColor: palette.cardSurfaceBg,
                  color: palette.textPrimary,
                }}
              >
                ← Back to Booking Page
              </button>
              {activeBookingCode && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveBookingCode(null);
                    setActiveManageToken(null);
                    setPortalTab("my-appointments");
                  }}
                  className="px-4 py-2 rounded-full text-xs font-extrabold text-white cursor-pointer"
                  style={{ backgroundColor: accent }}
                >
                  My Appointments
                </button>
              )}
            </div>
          </div>

          {activeBookingCode ? (
            <PublicAppointmentStatusCard
              bookingCode={activeBookingCode}
              manageToken={activeManageToken}
              apiBaseUrl={apiBase}
              theme={config.theme}
              onBack={() => {
                setActiveBookingCode(null);
                setActiveManageToken(null);
                if (selectedService && !selectedService.id.startsWith("__studio_")) {
                  void loadScheduler(selectedService.id, selectedDate, false);
                }
              }}
            />
          ) : (
            <CustomerAppointmentsPortal
              storeSlug={vendor.slug}
              apiBaseUrl={apiBase}
              theme={config.theme}
              onSelectAppointment={(code) => {
                setActiveManageToken(readStoredManageToken(code));
                setActiveBookingCode(code);
              }}
            />
          )}
        </section>
      )}

      {/* =====================================================================
          MAIN EDITORIAL BOOKING EXPERIENCE (MATCHING REFERENCE LAYOUT)
         ===================================================================== */}
      {!activeBookingCode && portalTab === "book" && (
        <>
          {/* -----------------------------------------------------------------
              BAND 1: FULL-BLEED SPLIT EDITORIAL HERO BANNER
             ----------------------------------------------------------------- */}
          <section className="w-full relative overflow-hidden" style={heroBandStyle}>
            <div className="max-w-6xl mx-auto px-5 @md:px-10 pt-6 @lg:pt-10 pb-12 @lg:pb-20">
              {/* Top Quick Utility Strip: Studio Sample Notice + My Appointments + Find Code */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
                <div className="flex items-center gap-2">
                  <span
                    className="text-[10px] font-extrabold uppercase tracking-[0.2em] px-3 py-1 rounded-full border"
                    style={{
                      borderColor: `${accent}35`,
                      backgroundColor: `${accent}12`,
                      color: palette.textPrimary,
                    }}
                  >
                    {selectedService?.category || "Online Scheduling"}
                  </span>
                  {isUsingStudioSample && (
                    <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-800">
                      Studio Sample Preview
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPortalTab("my-appointments")}
                    className="px-3.5 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer transition-opacity hover:opacity-80"
                    style={{
                      borderColor: palette.borderSubtle,
                      backgroundColor: palette.cardSurfaceBg,
                      color: palette.textPrimary,
                    }}
                  >
                    My Appointments
                  </button>
                  {!showLookupBar ? (
                    <button
                      type="button"
                      onClick={() => setShowLookupBar(true)}
                      className="px-3.5 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer transition-opacity hover:opacity-80"
                      style={{
                        borderColor: palette.borderSubtle,
                        backgroundColor: palette.cardSurfaceBg,
                        color: palette.textPrimary,
                      }}
                    >
                      Track #APT Code
                    </button>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const code = lookupInput.trim().toUpperCase();
                        if (code) {
                          setActiveManageToken(readStoredManageToken(code));
                          setActiveBookingCode(code);
                        }
                      }}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        value={lookupInput}
                        onChange={(e) =>
                          setLookupInput(e.target.value.toUpperCase())
                        }
                        placeholder="APT-XXXXXX"
                        className="px-3 py-1.5 rounded-full border text-[11px] font-mono font-bold w-28"
                        style={{
                          borderColor: palette.borderSubtle,
                          backgroundColor: palette.cardSurfaceBg,
                          color: palette.textPrimary,
                        }}
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-full text-[11px] font-extrabold text-white cursor-pointer"
                        style={{ backgroundColor: accent }}
                      >
                        Find
                      </button>
                    </form>
                  )}
                </div>
              </div>

              {/* Hero 2-Column Split */}
              <div className="grid @lg:grid-cols-12 gap-8 @lg:gap-10 items-center">
                {/* Left Editorial Copy + Pill CTA + 3 Line Icons */}
                <div className="@lg:col-span-6 space-y-6">
                  <div className="space-y-3">
                    <h1
                      className="text-3xl @sm:text-4xl @lg:text-[44px] font-black leading-[1.12] tracking-tight"
                      style={{ ...headingFont, color: palette.textPrimary }}
                    >
                      {selectedService
                        ? selectedService.name
                        : config.copy.heroTitle ||
                          `Book Your Session with ${vendor.businessName}`}
                    </h1>
                    <p
                      className="text-sm @sm:text-base max-w-md leading-relaxed"
                      style={{ color: palette.textSecondary }}
                    >
                      {selectedService?.description ||
                        config.copy.heroDescription ||
                        `Reserve a dedicated appointment slot with ${vendor.businessName}. Real-time availability, instant confirmation, and calendar sync.`}
                    </p>
                  </div>

                  {/* Pill CTA matching reference button */}
                  <div>
                    <button
                      type="button"
                      onClick={() =>
                        appointmentCardRef.current?.scrollIntoView({
                          behavior: "smooth",
                          block: "center",
                        })
                      }
                      className="inline-flex items-center gap-3 px-6 py-3 rounded-full text-xs font-extrabold text-white shadow-md cursor-pointer transition-transform hover:-translate-y-0.5"
                      style={{ backgroundColor: accent }}
                    >
                      <span className="w-5 h-5 rounded-full bg-white/20 inline-flex items-center justify-center">
                        <svg
                          className="w-3 h-3"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.4}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                      </span>
                      <span>
                        {selectedService
                          ? `Appointments · ${selectedService.priceFormatted}`
                          : "Book Appointment"}
                      </span>
                      <span aria-hidden="true">›</span>
                    </button>
                  </div>

                  {/* 3 Minimalist Line-Art Feature Icons Row (bottom-left of Hero) */}
                  <div className="pt-4 @lg:pt-6 flex items-center gap-8 @sm:gap-12">
                    <div className="flex flex-col items-center text-center gap-1.5">
                      <div
                        className="w-10 h-10 rounded-full border flex items-center justify-center"
                        style={{
                          borderColor: `${palette.textPrimary}30`,
                          color: palette.textPrimary,
                        }}
                      >
                        <svg
                          className="w-5 h-5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={1.7}
                          viewBox="0 0 24 24"
                        >
                          <circle cx="12" cy="12" r="9" />
                          <path
                            strokeLinecap="round"
                            d="M3.6 9h16.8M3.6 15h16.8M12 3a14.5 14.5 0 010 18M12 3a14.5 14.5 0 000 18"
                          />
                        </svg>
                      </div>
                      <span
                        className="text-[11px] font-bold"
                        style={{ color: palette.textPrimary }}
                      >
                        {displayServices.length > 0
                          ? `${displayServices.length} ${displayServices.length === 1 ? "Service" : "Services"}`
                          : "Bespoke"}
                      </span>
                    </div>

                    <div className="flex flex-col items-center text-center gap-1.5">
                      <div
                        className="w-10 h-10 rounded-full border flex items-center justify-center"
                        style={{
                          borderColor: `${palette.textPrimary}30`,
                          color: palette.textPrimary,
                        }}
                      >
                        <svg
                          className="w-5 h-5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={1.7}
                          viewBox="0 0 24 24"
                        >
                          <rect x="5" y="3" width="14" height="18" rx="2.5" />
                          <path strokeLinecap="round" d="M9 7h6M9 11h6M12 17h.01" />
                        </svg>
                      </div>
                      <span
                        className="text-[11px] font-bold"
                        style={{ color: palette.textPrimary }}
                      >
                        {selectedService
                          ? `${selectedService.durationMinutes}m Slot`
                          : "Instant"}
                      </span>
                    </div>

                    <div className="flex flex-col items-center text-center gap-1.5">
                      <div
                        className="w-10 h-10 rounded-full border flex items-center justify-center"
                        style={{
                          borderColor: `${palette.textPrimary}30`,
                          color: palette.textPrimary,
                        }}
                      >
                        <svg
                          className="w-5 h-5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={1.7}
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 21s-6-5.2-6-10a6 6 0 1112 0c0 4.8-6 10-6 10z"
                          />
                          <circle cx="12" cy="11" r="2.2" />
                        </svg>
                      </div>
                      <span
                        className="text-[11px] font-bold"
                        style={{ color: palette.textPrimary }}
                      >
                        {selectedService
                          ? formatLocationBadge(selectedService.locationType)
                          : vendor.baseCity || "Studio"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right Editorial Hero Visual */}
                <div className="@lg:col-span-6">
                  <div
                    className={`relative aspect-[4/3] @lg:aspect-[5/4] max-h-[410px] w-full overflow-hidden ${cardRadius} shadow-lg`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={heroImageSrc}
                      alt={selectedService?.name || vendor.businessName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* -----------------------------------------------------------------
              BAND 2: INTERACTIVE MONTH CALENDAR (LEFT) + OVERLAPPING FLOATING
                      "APPOINTMENTS" FORM CARD (RIGHT, @lg:-mt-24)
             ----------------------------------------------------------------- */}
          <section className="max-w-6xl mx-auto px-5 @md:px-10 py-10 @lg:py-14">
            <div className="grid @lg:grid-cols-12 gap-10 @lg:gap-12 items-start">
              {/* LEFT COLUMN: Service Filter Pills + Month Calendar (S M T W T F S) + Live Slot Matrix */}
              <div className="@lg:col-span-6 space-y-6">
                <div className="space-y-2">
                  <div
                    className="inline-flex items-center gap-1.5 text-xs font-bold"
                    style={{ color: accent }}
                  >
                    <span>Live Availability</span>
                    <span aria-hidden="true">♥</span>
                  </div>
                  <h2
                    className="text-2xl @sm:text-3xl font-black tracking-tight"
                    style={{ ...headingFont, color: palette.textPrimary }}
                  >
                    Select Your Preferred Day
                  </h2>
                  <p
                    className="text-xs @sm:text-sm leading-relaxed max-w-md"
                    style={{ color: palette.textSecondary }}
                  >
                    {selectedService
                      ? `Each ${selectedService.durationMinutes}-minute session${selectedService.bufferMinutes > 0 ? ` includes a ${selectedService.bufferMinutes}-minute prep buffer` : ""}.${selectedService.minNoticeHours ? ` Minimum ${selectedService.minNoticeHours}h advance notice.` : ""}${selectedService.cancelCutoffHours ? ` Free reschedule up to ${selectedService.cancelCutoffHours}h before start.` : ""}`
                      : `Choose an open date on the calendar below to view real-time appointment slots with ${vendor.businessName}.`}
                  </p>
                </div>

                {/* Service Category & Search Strip (when multiple services exist) */}
                {displayServices.length > 1 && (
                  <div className="space-y-2.5">
                    {serviceCategories.length > 1 && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {["ALL", ...serviceCategories].map((cat) => {
                          const active = serviceCategory === cat;
                          return (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setServiceCategory(cat)}
                              className="px-3 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition-all"
                              style={{
                                borderColor: active
                                  ? accent
                                  : palette.borderSubtle,
                                backgroundColor: active
                                  ? accent
                                  : "transparent",
                                color: active
                                  ? "#ffffff"
                                  : palette.textSecondary,
                              }}
                            >
                              {cat === "ALL" ? "All Services" : cat}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {displayServices.length > 3 && (
                      <input
                        type="search"
                        value={serviceSearch}
                        onChange={(e) => setServiceSearch(e.target.value)}
                        placeholder="Filter services by name..."
                        className="w-full max-w-xs px-3.5 py-2 rounded-xl border text-xs bg-transparent"
                        style={{
                          borderColor: palette.borderSubtle,
                          color: palette.textPrimary,
                        }}
                      />
                    )}
                  </div>
                )}

                {/* Interactive Month Calendar Grid (S M T W T F S) */}
                <div className="max-w-md space-y-4">
                  <div className="flex items-center justify-between">
                    <span
                      className="text-sm font-extrabold"
                      style={{ color: palette.textPrimary }}
                    >
                      {calendarTitle}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarMonth((m) => shiftYearMonth(m, -1))
                        }
                        disabled={calendarMonth <= todayIso.slice(0, 7)}
                        className="w-8 h-8 rounded-full border text-xs font-bold flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                        style={{
                          borderColor: palette.borderSubtle,
                          color: palette.textPrimary,
                        }}
                        aria-label="Previous month"
                      >
                        ‹
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarMonth((m) => shiftYearMonth(m, 1))
                        }
                        className="w-8 h-8 rounded-full border text-xs font-bold flex items-center justify-center cursor-pointer"
                        style={{
                          borderColor: palette.borderSubtle,
                          color: palette.textPrimary,
                        }}
                        aria-label="Next month"
                      >
                        ›
                      </button>
                    </div>
                  </div>

                  {/* Weekday Header Row matching reference: S: M T W T F S */}
                  <div className="grid grid-cols-7 gap-1 text-center">
                    {["S", "M", "T", "W", "T", "F", "S"].map((dow, idx) => (
                      <div
                        key={`${dow}-${idx}`}
                        className="py-1.5 text-xs font-black tracking-wide"
                        style={{ color: palette.textPrimary }}
                      >
                        {idx === 0 ? "S:" : dow}
                      </div>
                    ))}
                  </div>

                  {/* Day Numbers Grid */}
                  <div className="grid grid-cols-7 gap-y-1.5 gap-x-1 text-center">
                    {calendarCells.map((cell) => {
                      const isPastOrBeyond =
                        cell.iso < todayIso || cell.iso > maxBookableIso;
                      const isSelected = cell.iso === selectedDate;
                      const isToday = cell.iso === todayIso;
                      const isSunday =
                        new Date(`${cell.iso}T00:00:00Z`).getUTCDay() === 0;

                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          disabled={isPastOrBeyond}
                          onClick={() => handleSelectDate(cell.iso)}
                          className={`mx-auto w-9 h-9 rounded-full text-xs font-bold flex items-center justify-center transition-all ${
                            isPastOrBeyond
                              ? "opacity-30 cursor-not-allowed"
                              : "cursor-pointer hover:opacity-85"
                          }`}
                          style={{
                            backgroundColor: isSelected
                              ? `${accent}26`
                              : "transparent",
                            color: isSelected
                              ? accent
                              : !cell.inCurrentMonth
                                ? palette.textMuted
                                : isToday || isSunday
                                  ? accent
                                  : palette.textPrimary,
                            boxShadow: isSelected
                              ? `inset 0 0 0 1.5px ${accent}`
                              : isToday
                                ? `inset 0 0 0 1px ${accent}55`
                                : undefined,
                          }}
                        >
                          {cell.day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Clickable Time Slot Pills for Selected Date */}
                <div className="space-y-2.5 pt-2 max-w-md">
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className="font-extrabold"
                      style={{ color: palette.textPrimary }}
                    >
                      Open Times on {selectedDate}
                    </span>
                    {schedule?.openWindow && schedule.isOpen && (
                      <span style={{ color: palette.textMuted }}>
                        {formatHumanTimeRange(
                          schedule.openWindow.startTime,
                          schedule.openWindow.endTime,
                        )}
                      </span>
                    )}
                  </div>

                  {loadingScheduler || loadingSlots ? (
                    <div className="grid grid-cols-3 gap-2 animate-pulse">
                      <div className="h-9 rounded-xl bg-gray-200/60" />
                      <div className="h-9 rounded-xl bg-gray-200/60" />
                      <div className="h-9 rounded-xl bg-gray-200/60" />
                    </div>
                  ) : services.length === 0 && !isStudioMode ? (
                    <p
                      className="text-xs p-3.5 rounded-xl border"
                      style={{
                        borderColor: palette.borderSubtle,
                        backgroundColor: palette.sectionAltBg,
                        color: palette.textSecondary,
                      }}
                    >
                      Custom appointment hours — submit your preferred date in
                      the card to coordinate directly with{" "}
                      {vendor.businessName}.
                    </p>
                  ) : schedule && !schedule.isOpen ? (
                    <p
                      className="text-xs p-3.5 rounded-xl border font-semibold"
                      style={{
                        borderColor: palette.borderSubtle,
                        backgroundColor: palette.sectionAltBg,
                        color: palette.textSecondary,
                      }}
                    >
                      {schedule.closedReason ||
                        `${vendor.businessName} is closed on ${selectedDate}. Select another date on the calendar.`}
                    </p>
                  ) : effectiveSlots.length === 0 ? (
                    <p
                      className="text-xs p-3.5 rounded-xl border"
                      style={{
                        borderColor: palette.borderSubtle,
                        backgroundColor: palette.sectionAltBg,
                        color: palette.textSecondary,
                      }}
                    >
                      No open slots remain on {selectedDate}. Try another
                      highlighted date.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {effectiveSlots.map((slot) => {
                        const chosen = selectedSlot === slot.startTime;
                        return (
                          <button
                            key={slot.startTime}
                            type="button"
                            disabled={!slot.available}
                            onClick={() => {
                              setSelectedSlot(slot.startTime);
                              setFormError(null);
                            }}
                            className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                              !slot.available
                                ? "opacity-35 line-through cursor-not-allowed"
                                : "cursor-pointer"
                            }`}
                            style={{
                              borderColor: chosen
                                ? accent
                                : palette.borderSubtle,
                              backgroundColor: chosen ? accent : "transparent",
                              color: chosen ? "#ffffff" : palette.textPrimary,
                            }}
                          >
                            <span>{formatHumanTime(slot.startTime)}</span>
                            {slot.capacity > 1 && slot.available && (
                              <span className="ml-1 text-[10px] opacity-80">
                                ({slot.remaining})
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN: FLOATING OVERLAPPING "APPOINTMENTS" CARD */}
              <div
                ref={appointmentCardRef}
                className="@lg:col-span-6 @lg:-mt-28 relative z-20"
              >
                <form
                  onSubmit={handleBookAppointment}
                  className={`${cardRadius} border-2 p-6 @sm:p-8 shadow-xl space-y-4 max-w-md @lg:ml-auto`}
                  style={{
                    backgroundColor: palette.cardSurfaceBg,
                    borderColor: floatingCardBorder,
                    color: palette.textPrimary,
                  }}
                >
                  <div className="text-center space-y-1 pb-1">
                    <h3
                      className="text-xl @sm:text-2xl font-black tracking-tight"
                      style={{ ...headingFont, color: palette.textPrimary }}
                    >
                      Appointments
                    </h3>
                    <p
                      className="text-xs leading-relaxed max-w-xs mx-auto"
                      style={{ color: palette.textSecondary }}
                    >
                      {selectedService
                        ? `${selectedService.durationMinutes} mins · ${formatLocationBadge(selectedService.locationType)} · ${selectedService.priceFormatted}`
                        : `Reserve your preferred date and session with ${vendor.businessName}.`}
                    </p>
                  </div>

                  {/* Field 1: Service Selector */}
                  {displayServices.length > 0 && (
                    <div
                      className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border"
                      style={{ borderColor: palette.borderSubtle }}
                    >
                      <svg
                        className="w-4 h-4 shrink-0 opacity-60"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth={1.8}
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"
                        />
                      </svg>
                      <select
                        value={selectedService?.id || ""}
                        onChange={(e) => handleSelectService(e.target.value)}
                        aria-label="Select service"
                        className="w-full text-xs font-semibold bg-transparent focus:outline-none cursor-pointer"
                        style={{ color: palette.textPrimary }}
                      >
                        {filteredServices.map((svc) => (
                          <option
                            key={svc.id}
                            value={svc.id}
                            className="text-gray-900 bg-white"
                          >
                            {svc.name} — {svc.priceFormatted} (
                            {svc.durationMinutes}m)
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* Field 2: Customer Full Name */}
                  <div
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border"
                    style={{ borderColor: palette.borderSubtle }}
                  >
                    <svg
                      className="w-4 h-4 shrink-0 opacity-60"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                      />
                    </svg>
                    <input
                      required={services.length > 0}
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Full name *"
                      className="w-full text-xs font-medium bg-transparent focus:outline-none"
                      style={{ color: palette.textPrimary }}
                    />
                  </div>

                  {/* Field 3: WhatsApp / Phone Number */}
                  <div
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border"
                    style={{ borderColor: palette.borderSubtle }}
                  >
                    <svg
                      className="w-4 h-4 shrink-0 opacity-60"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                      />
                    </svg>
                    <input
                      required={services.length > 0}
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Phone / WhatsApp (+234...) *"
                      className="w-full text-xs font-medium bg-transparent focus:outline-none"
                      style={{ color: palette.textPrimary }}
                    />
                  </div>

                  {/* Field 4: Email Address */}
                  <div
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border"
                    style={{ borderColor: palette.borderSubtle }}
                  >
                    <svg
                      className="w-4 h-4 shrink-0 opacity-60"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="Email address (for .ics calendar invite)"
                      className="w-full text-xs font-medium bg-transparent focus:outline-none"
                      style={{ color: palette.textPrimary }}
                    />
                  </div>

                  {/* Field 5: Appointment Date (synced with Left Month Calendar) */}
                  <div
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border"
                    style={{ borderColor: palette.borderSubtle }}
                  >
                    <svg
                      className="w-4 h-4 shrink-0 opacity-60"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.8}
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                    <input
                      type="date"
                      min={todayIso}
                      max={maxBookableIso}
                      value={selectedDate}
                      onChange={(e) => handleSelectDate(e.target.value)}
                      aria-label="Appointment date"
                      className="w-full text-xs font-semibold bg-transparent focus:outline-none"
                      style={{ color: palette.textPrimary }}
                    />
                  </div>

                  {/* Side-by-Side Dropdowns matching reference ("Time Slot" & "Guests") */}
                  <div className="grid grid-cols-2 gap-3 pt-0.5">
                    <div className="space-y-1">
                      <label
                        className="block text-[11px] font-extrabold"
                        style={{ color: palette.textPrimary }}
                      >
                        Time Slot
                      </label>
                      <select
                        value={selectedSlot}
                        onChange={(e) => {
                          setSelectedSlot(e.target.value);
                          setFormError(null);
                        }}
                        className="w-full px-3 py-2.5 rounded-xl border text-xs font-semibold bg-transparent focus:outline-none cursor-pointer"
                        style={{
                          borderColor: palette.borderSubtle,
                          color: palette.textPrimary,
                        }}
                      >
                        {availableSlots.length === 0 ? (
                          <option value="" className="text-gray-900 bg-white">
                            {services.length === 0 && !isStudioMode
                              ? "Flexible time"
                              : "No slots"}
                          </option>
                        ) : (
                          availableSlots.map((slot) => (
                            <option
                              key={slot.startTime}
                              value={slot.startTime}
                              className="text-gray-900 bg-white"
                            >
                              {formatHumanTime(slot.startTime)}
                            </option>
                          ))
                        )}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label
                        className="block text-[11px] font-extrabold"
                        style={{ color: palette.textPrimary }}
                      >
                        Guests / Spots
                      </label>
                      <select
                        value={partySize}
                        onChange={(e) =>
                          setPartySize(Math.max(1, Number(e.target.value) || 1))
                        }
                        className="w-full px-3 py-2.5 rounded-xl border text-xs font-semibold bg-transparent focus:outline-none cursor-pointer"
                        style={{
                          borderColor: palette.borderSubtle,
                          color: palette.textPrimary,
                        }}
                      >
                        {Array.from(
                          {
                            length: Math.max(
                              1,
                              Math.min(12, selectedService?.slotCapacity || 1),
                            ),
                          },
                          (_, idx) => idx + 1,
                        ).map((num) => (
                          <option
                            key={num}
                            value={num}
                            className="text-gray-900 bg-white"
                          >
                            {num} {num === 1 ? "Guest" : "Guests"}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Field 7: Notes / Special Requests */}
                  <div
                    className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border"
                    style={{ borderColor: palette.borderSubtle }}
                  >
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Special requests or notes (optional)"
                      className="w-full text-xs font-medium bg-transparent focus:outline-none"
                      style={{ color: palette.textPrimary }}
                    />
                  </div>

                  {/* Commitment Deposit & Policy Summary Pill */}
                  {selectedService && (
                    <div
                      className="p-3 rounded-xl border text-[11px] space-y-1"
                      style={{
                        borderColor: palette.borderSubtle,
                        backgroundColor: palette.sectionAltBg,
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <span style={{ color: palette.textSecondary }}>
                          Service Total{partySize > 1 ? ` (×${partySize})` : ""}
                        </span>
                        <span className="font-extrabold">
                          {totalPriceNaira > 0
                            ? `₦${totalPriceNaira.toLocaleString()}`
                            : "Free"}
                        </span>
                      </div>
                      {totalDepositNaira > 0 && (
                        <>
                          <div className="flex items-center justify-between">
                            <span
                              className="font-extrabold"
                              style={{ color: accent }}
                            >
                              Commitment Deposit Due Now
                            </span>
                            <span
                              className="font-black"
                              style={{ color: accent }}
                            >
                              ₦{totalDepositNaira.toLocaleString()}
                            </span>
                          </div>
                          <div
                            className="flex items-center justify-between"
                            style={{ color: palette.textMuted }}
                          >
                            <span>
                              Balance at Visit (held{" "}
                              {selectedService.depositHoldMinutes}m)
                            </span>
                            <span>₦{balanceDueNaira.toLocaleString()}</span>
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  {services.length > 0 && (
                    <label
                      className="flex items-start gap-2 text-[11px] cursor-pointer"
                      style={{ color: palette.textSecondary }}
                    >
                      <input
                        type="checkbox"
                        checked={agreedTerms}
                        onChange={(e) => setAgreedTerms(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>
                        I agree to {vendor.businessName}&apos;s scheduling
                        {totalDepositNaira > 0
                          ? ` & ₦${totalDepositNaira.toLocaleString()} commitment deposit`
                          : ""}
                        {selectedService?.cancelCutoffHours
                          ? ` (${selectedService.cancelCutoffHours}h cancellation cutoff)`
                          : ""}{" "}
                        terms.
                      </span>
                    </label>
                  )}

                  {formError && (
                    <p className="text-xs font-semibold text-red-600">
                      {formError}
                    </p>
                  )}

                  {/* Full-width Primary "Book Now" Button */}
                  <button
                    type="submit"
                    disabled={
                      submitting ||
                      (services.length > 0 && !selectedSlot)
                    }
                    className={`w-full py-3.5 px-5 ${buttonRadius} text-xs font-extrabold text-white cursor-pointer transition-opacity hover:opacity-95 disabled:opacity-50`}
                    style={{ backgroundColor: accent }}
                  >
                    {submitting
                      ? "Reserving Slot..."
                      : services.length === 0 && !isStudioMode
                        ? "Request Appointment via WhatsApp"
                        : totalDepositNaira > 0
                          ? `Book Now · Pay ₦${totalDepositNaira.toLocaleString()} Deposit`
                          : "Book Now"}
                  </button>
                </form>
              </div>
            </div>
          </section>

          {/* -----------------------------------------------------------------
              BAND 3: LOWER EDITORIAL SHOWCASE (CIRCULAR IMAGE LEFT +
                      CURATED SERVICES & CIRCULAR HIGHLIGHTS RIGHT)
             ----------------------------------------------------------------- */}
          <section className="max-w-6xl mx-auto px-5 @md:px-10 py-10 @lg:py-16">
            <div className="grid @lg:grid-cols-12 gap-10 items-center">
              {/* Left Circular Framed Visual + Gallery Thumbnails */}
              <div className="@lg:col-span-5 flex flex-col items-center gap-4">
                <div
                  className="w-60 h-60 @sm:w-72 @sm:h-72 rounded-full overflow-hidden shadow-lg border-4"
                  style={{ borderColor: `${accent}25` }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={circleShowcaseImageSrc}
                    alt={selectedService?.name || vendor.businessName}
                    loading="lazy"
                    decoding="async"
                    className="w-full h-full object-cover"
                  />
                </div>

                {selectedService && selectedService.imageGallery.length > 1 && (
                  <div className="flex items-center gap-2">
                    {selectedService.imageGallery.slice(0, 5).map((img) => {
                      const active = activeGalleryImage === img;
                      return (
                        <button
                          key={img}
                          type="button"
                          onClick={() => setActiveGalleryImage(img)}
                          className="w-11 h-11 rounded-full overflow-hidden border-2 cursor-pointer transition-transform hover:scale-105"
                          style={{
                            borderColor: active ? accent : palette.borderSubtle,
                          }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={resolveStorefrontImageUrl(img)}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right Editorial Copy + 2-Column Circular Feature / Service Items + 3 Action Circles */}
              <div className="@lg:col-span-7 space-y-6">
                <div className="space-y-2.5">
                  <div
                    className="inline-flex items-center gap-1.5 text-xs font-bold"
                    style={{ color: accent }}
                  >
                    <span>Curated Studio Services</span>
                    <span aria-hidden="true">♥</span>
                  </div>
                  <h2
                    className="text-2xl @sm:text-3xl font-black tracking-tight"
                    style={{ ...headingFont, color: palette.textPrimary }}
                  >
                    {displayServices.length > 1
                      ? `Explore ${vendor.businessName} Sessions`
                      : `Tailored Care at ${vendor.businessName}`}
                  </h2>
                  <p
                    className="text-xs @sm:text-sm leading-relaxed max-w-xl"
                    style={{ color: palette.textSecondary }}
                  >
                    {selectedService?.locationDetails
                      ? `Location: ${selectedService.locationDetails}. `
                      : ""}
                    Every booking comes with instant reference tracking, downloadable
                    calendar invites (.ics), and verified self-service rescheduling.
                  </p>
                </div>

                {/* 2-Column Circular Avatar Cards (Services Switcher or Studio Guarantees) */}
                {displayServices.length > 1 ? (
                  <div className="grid @sm:grid-cols-2 gap-4">
                    {filteredServices.slice(0, 4).map((svc) => {
                      const isCurrent = selectedService?.id === svc.id;
                      const thumb =
                        resolveStorefrontImageUrl(svc.imageUrl) ||
                        DEFAULT_EDITORIAL_HERO_IMAGE;
                      return (
                        <button
                          key={svc.id}
                          type="button"
                          onClick={() => {
                            handleSelectService(svc.id);
                            appointmentCardRef.current?.scrollIntoView({
                              behavior: "smooth",
                              block: "center",
                            });
                          }}
                          className="flex items-start gap-3.5 p-3 rounded-2xl border text-left cursor-pointer transition-all hover:opacity-90"
                          style={{
                            borderColor: isCurrent
                              ? accent
                              : palette.borderSubtle,
                            backgroundColor: isCurrent
                              ? `${accent}10`
                              : "transparent",
                          }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={thumb}
                            alt={svc.name}
                            loading="lazy"
                            decoding="async"
                            className="w-12 h-12 rounded-full object-cover shrink-0 border"
                            style={{ borderColor: palette.borderSubtle }}
                          />
                          <div className="min-w-0">
                            <div
                              className="text-sm font-extrabold truncate"
                              style={{ color: palette.textPrimary }}
                            >
                              {svc.name}
                            </div>
                            <div
                              className="text-xs mt-0.5"
                              style={{ color: palette.textSecondary }}
                            >
                              {svc.priceFormatted} · {svc.durationMinutes}m
                            </div>
                            {svc.requiresDeposit && (
                              <div
                                className="text-[11px] font-bold mt-0.5"
                                style={{ color: accent }}
                              >
                                {svc.depositFormatted} deposit
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="grid @sm:grid-cols-2 gap-5">
                    <div className="flex items-start gap-3.5">
                      <div
                        className="w-12 h-12 rounded-full shrink-0 flex items-center justify-center font-black text-sm"
                        style={{
                          backgroundColor: `${accent}18`,
                          color: accent,
                        }}
                      >
                        ✓
                      </div>
                      <div>
                        <div
                          className="text-sm font-extrabold"
                          style={{ color: palette.textPrimary }}
                        >
                          Protected Slot Hold
                        </div>
                        <p
                          className="text-xs mt-0.5 leading-relaxed"
                          style={{ color: palette.textSecondary }}
                        >
                          Real-time capacity locks prevent double-booking and
                          protect your commitment fee.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3.5">
                      <div
                        className="w-12 h-12 rounded-full shrink-0 flex items-center justify-center font-black text-sm"
                        style={{
                          backgroundColor: `${accent}18`,
                          color: accent,
                        }}
                      >
                        📅
                      </div>
                      <div>
                        <div
                          className="text-sm font-extrabold"
                          style={{ color: palette.textPrimary }}
                        >
                          One-Click Calendar &amp; OTP Manage
                        </div>
                        <p
                          className="text-xs mt-0.5 leading-relaxed"
                          style={{ color: palette.textSecondary }}
                        >
                          Add your session to Apple/Google Calendar (.ics) or
                          reschedule anytime via OTP.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3 Small Dark/Accent Action Circles matching bottom-right of reference */}
                <div className="flex items-center gap-2.5 pt-1">
                  {vendor.whatsappPhone && (
                    <a
                      href={`https://wa.me/${vendor.whatsappPhone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hi ${vendor.businessName}, I have a question about booking an appointment.`)}`}
                      target="_blank"
                      rel="noreferrer"
                      title="Chat on WhatsApp"
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold transition-opacity hover:opacity-85"
                      style={{ backgroundColor: accent }}
                    >
                      💬
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => setPortalTab("my-appointments")}
                    title="My Appointments"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold cursor-pointer transition-opacity hover:opacity-85"
                    style={{ backgroundColor: accent }}
                  >
                    👤
                  </button>
                  <button
                    type="button"
                    onClick={onBrowseCatalog}
                    title="Browse Store Catalog"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold cursor-pointer transition-opacity hover:opacity-85"
                    style={{ backgroundColor: accent }}
                  >
                    🛍
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* -----------------------------------------------------------------
              BAND 4 (OPTIONAL): ADVANCE PRODUCT PRE-ORDERS (WHEN PRESENT)
             ----------------------------------------------------------------- */}
          {bookableProducts.length > 0 && (
            <section
              className="max-w-6xl mx-auto px-5 @md:px-10 py-10 border-t"
              style={{ borderColor: palette.borderSubtle }}
            >
              <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
                <div>
                  <span
                    className="text-[10px] font-extrabold uppercase tracking-widest"
                    style={{ color: accent }}
                  >
                    Product Pre-Orders · Escrow Deposit
                  </span>
                  <h3
                    className="text-xl @md:text-2xl font-black mt-0.5"
                    style={{ ...headingFont, color: palette.textPrimary }}
                  >
                    Advance Product Pre-Orders
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={onBrowseCatalog}
                  className="text-xs font-extrabold underline cursor-pointer"
                  style={{ color: accent }}
                >
                  View Full Shop →
                </button>
              </div>

              <div className="grid grid-cols-2 @lg:grid-cols-3 gap-4">
                {bookableProducts.slice(0, 6).map((product) => (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => onOpenProduct(product)}
                    className={`text-left ${cardRadius} border overflow-hidden cursor-pointer transition-transform hover:-translate-y-0.5`}
                    style={{
                      borderColor: palette.borderSubtle,
                      backgroundColor: palette.cardSurfaceBg,
                    }}
                  >
                    <div className="aspect-[4/5] bg-gray-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={
                          resolveStorefrontImageUrl(product.primaryImageUrl) ||
                          DEFAULT_EDITORIAL_HERO_IMAGE
                        }
                        alt={product.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-3.5">
                      <p
                        className="text-sm font-bold line-clamp-1"
                        style={{ color: palette.textPrimary }}
                      >
                        {product.name}
                      </p>
                      <p
                        className="text-xs mt-1"
                        style={{ color: palette.textSecondary }}
                      >
                        From {product.basePriceFormatted}
                      </p>
                      <p
                        className="text-[11px] font-extrabold mt-2"
                        style={{ color: accent }}
                      >
                        Pre-Order with Deposit →
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
