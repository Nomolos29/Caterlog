import crypto from "node:crypto";
import { prisma } from "@caterlog/database";

export interface CachedPlatformSettings {
  maintenanceMode: boolean;
  pauseNewSignups: boolean;
  pausePayouts: boolean;
  pauseWhatsappBot: boolean;
  platformFeeBps: number;
}

const DEFAULT_SETTINGS: CachedPlatformSettings = {
  maintenanceMode: false,
  pauseNewSignups: false,
  pausePayouts: false,
  pauseWhatsappBot: false,
  platformFeeBps: 150,
};

let cachedSettings: CachedPlatformSettings | null = null;
let cachedAtMs = 0;
const SETTINGS_CACHE_TTL_MS = 45_000; // 45 seconds cache

/**
 * Fetches global Super Admin kill-switches from `PlatformSetting` (id = "default"),
 * cached for 45 seconds.
 */
export async function getPlatformSettings(forceRefresh = false): Promise<CachedPlatformSettings> {
  const now = Date.now();
  if (!forceRefresh && cachedSettings && now - cachedAtMs < SETTINGS_CACHE_TTL_MS) {
    return cachedSettings;
  }
  try {
    const row = await prisma.platformSetting.findUnique({
      where: { id: "default" },
    });
    cachedSettings = row
      ? {
          maintenanceMode: Boolean(row.maintenanceMode),
          pauseNewSignups: Boolean(row.pauseNewSignups),
          pausePayouts: Boolean(row.pausePayouts),
          pauseWhatsappBot: Boolean(row.pauseWhatsappBot),
          platformFeeBps: row.platformFeeBps ?? 150,
        }
      : { ...DEFAULT_SETTINGS };
    cachedAtMs = now;
    return cachedSettings;
  } catch {
    return cachedSettings ?? { ...DEFAULT_SETTINGS };
  }
}

export function hashKycIdentity(rawId: string): string {
  return crypto
    .createHash("sha256")
    .update(rawId.trim().toLowerCase())
    .digest("hex");
}

function buildPhoneVariants(phone?: string | null): string[] {
  if (!phone) return [];
  const trimmed = phone.trim().replace(/\s+/g, "");
  if (!trimmed) return [];
  const digits = trimmed.replace(/\D/g, "");
  const variants = new Set<string>([trimmed]);
  if (digits) {
    variants.add(digits);
    variants.add(`+${digits}`);
    if (digits.startsWith("0") && digits.length === 11) {
      variants.add(`234${digits.slice(1)}`);
      variants.add(`+234${digits.slice(1)}`);
    } else if (digits.startsWith("234") && digits.length === 13) {
      variants.add(`0${digits.slice(3)}`);
    }
  }
  return Array.from(variants);
}

/**
 * Checks `PlatformBlacklist` for permanent bans & anti-re-registration matching
 * email, phone, kycIdentityHash, cacNumber, or bankAccountNum.
 */
export async function checkPlatformBlacklist(input: {
  email?: string | null;
  phone?: string | null;
  kycIdentityHash?: string | null;
  cacNumber?: string | null;
  bankAccountNum?: string | null;
}): Promise<{ blacklisted: boolean; reason?: string }> {
  const orConditions: Array<Record<string, unknown>> = [];

  if (input.email?.trim()) {
    orConditions.push({ email: { equals: input.email.trim().toLowerCase(), mode: "insensitive" } });
  }
  const phoneVariants = buildPhoneVariants(input.phone);
  if (phoneVariants.length > 0) {
    orConditions.push({ phone: { in: phoneVariants } });
  }
  if (input.kycIdentityHash?.trim()) {
    orConditions.push({ kycIdentityHash: input.kycIdentityHash.trim() });
  }
  if (input.cacNumber?.trim()) {
    orConditions.push({
      cacNumber: { equals: input.cacNumber.trim(), mode: "insensitive" },
    });
  }
  if (input.bankAccountNum?.trim()) {
    orConditions.push({ bankAccountNum: input.bankAccountNum.trim() });
  }

  if (orConditions.length === 0) return { blacklisted: false };

  try {
    const match = await prisma.platformBlacklist.findFirst({
      where: { OR: orConditions as never },
    });
    if (match) {
      return { blacklisted: true, reason: match.reason };
    }
  } catch {
    // Non-fatal in non-DB environments
  }
  return { blacklisted: false };
}

/**
 * Enforces both GLOBAL and per-VENDOR WhatsApp buyer blocks immediately
 * via `BlockedWhatsappUser`.
 */
export async function isWhatsappPhoneBlocked(
  incomingPhone: string,
  vendorId?: string | null
): Promise<boolean> {
  const phoneVariants = buildPhoneVariants(incomingPhone);
  if (phoneVariants.length === 0) return false;
  try {
    const scopeOr: Array<Record<string, unknown>> = [{ scope: "GLOBAL" }];
    if (vendorId) {
      scopeOr.push({ scope: "VENDOR", vendorId });
    }
    const blocked = await prisma.blockedWhatsappUser.findFirst({
      where: {
        phone: { in: phoneVariants },
        OR: scopeOr as never,
      },
    });
    return Boolean(blocked);
  } catch {
    return false;
  }
}

export interface VendorAdminFlags {
  storePaused: boolean;
  conservatorshipActive: boolean;
  conservatorshipReason: string | null;
  trustLevel: number;
}

/**
 * Reads live Super Admin enforcement flags directly from `Vendor` in PostgreSQL.
 */
export async function getVendorAdminFlags(input: {
  vendorId?: string;
  slug?: string;
}): Promise<VendorAdminFlags | null> {
  if (!input.vendorId && !input.slug) return null;
  try {
    const vendor = await prisma.vendor.findFirst({
      where: input.vendorId ? { id: input.vendorId } : { slug: input.slug },
      select: {
        storePaused: true,
        conservatorshipActive: true,
        conservatorshipReason: true,
        trustLevel: true,
      },
    });
    if (!vendor) return null;
    return {
      storePaused: Boolean(vendor.storePaused),
      conservatorshipActive: Boolean(vendor.conservatorshipActive),
      conservatorshipReason: vendor.conservatorshipReason ?? null,
      trustLevel: Number(vendor.trustLevel ?? 0),
    };
  } catch {
    return null;
  }
}

/**
 * Queries live `VendorNotification` rows directly from Neon PostgreSQL so
 * Super Admin broadcasts (`ANNOUNCEMENT`), KYC, payout, dispute, and security
 * alerts appear in real time without waiting for engine cache expiry.
 */
export async function getLiveVendorNotifications(vendorId: string) {
  if (!vendorId) return [];
  try {
    const rows = await prisma.vendorNotification.findMany({
      where: {
        vendorId,
        isDismissed: false,
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return rows.map((r) => ({
      id: r.id,
      notificationKey: r.notificationKey,
      title: r.title,
      message: r.message,
      category: r.category,
      isRead: r.isRead,
      isDismissed: r.isDismissed,
      linkText: r.linkText ?? undefined,
      targetView: r.targetView ?? undefined,
      targetRef: r.targetRef ?? undefined,
      createdAt: r.createdAt.toISOString(),
    }));
  } catch {
    return [];
  }
}
