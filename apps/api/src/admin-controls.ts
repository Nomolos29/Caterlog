import crypto from "node:crypto";
import { prisma } from "@caterlog/database";

export interface CachedPlatformSettings {
  maintenanceMode: boolean;
  pauseNewSignups: boolean;
  pausePayouts: boolean;
  pauseWhatsappBot: boolean;
  platformFeeBps: number;
  ngnUsdtRate: number;
  fxBufferPercent: number;
  resellerTierUsd: number;
  standardTierUsd: number;
  growthTierUsd: number;
  proConciergeTierUsd: number;
}

const DEFAULT_SETTINGS: CachedPlatformSettings = {
  maintenanceMode: false,
  pauseNewSignups: false,
  pausePayouts: false,
  pauseWhatsappBot: false,
  platformFeeBps: 150,
  ngnUsdtRate: 1620,
  fxBufferPercent: 2.5,
  resellerTierUsd: 5,
  standardTierUsd: 10,
  growthTierUsd: 15,
  proConciergeTierUsd: 20,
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
          ngnUsdtRate: Number(row.ngnUsdtRate ?? 1620),
          fxBufferPercent: Number(row.fxBufferPercent ?? 2.5),
          resellerTierUsd: Number(row.resellerTierUsd ?? 5),
          standardTierUsd: Number(row.standardTierUsd ?? 10),
          growthTierUsd: Number(row.growthTierUsd ?? 15),
          proConciergeTierUsd: Number(row.proConciergeTierUsd ?? 20),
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

export function computeDynamicTierPricing(
  planId: string,
  billingCycle: "MONTHLY" | "ANNUALLY",
  settings: CachedPlatformSettings
): { amountUsd: number; amountNaira: number; amountNgnKobo: bigint; effectiveFxRate: number } {
  const key = planId.toUpperCase();
  const baseUsd =
    key === "RESELLER"
      ? settings.resellerTierUsd
      : key === "STARTER" || key === "STANDARD" || key === "FREE"
        ? settings.standardTierUsd
        : key === "PRO" || key === "SCALE" || key === "CONCIERGE"
          ? settings.proConciergeTierUsd
          : settings.growthTierUsd;
  const amountUsd = billingCycle === "ANNUALLY" ? Number((baseUsd * 10).toFixed(2)) : baseUsd;
  const effectiveFxRate = Number(
    (settings.ngnUsdtRate * (1 + settings.fxBufferPercent / 100)).toFixed(2)
  );
  const amountNaira = Math.round(amountUsd * effectiveFxRate);
  return {
    amountUsd,
    amountNaira,
    amountNgnKobo: BigInt(amountNaira) * 100n,
    effectiveFxRate,
  };
}

/**
 * Persists a real `SubscriptionInvoice` row into Neon PostgreSQL whenever a merchant
 * pays/upgrades their plan — feeding live MRR/ARR into Super Admin Command Center & Treasury.
 */
export async function recordSubscriptionInvoiceDb(input: {
  vendorId: string;
  accountUserId?: string | null;
  tier: string;
  billingCycle: "MONTHLY" | "ANNUALLY";
  gatewayRef?: string;
}): Promise<void> {
  try {
    const settings = await getPlatformSettings();
    const pricing = computeDynamicTierPricing(input.tier, input.billingCycle, settings);
    const now = new Date();
    const periodMs =
      input.billingCycle === "ANNUALLY"
        ? 365 * 24 * 60 * 60 * 1000
        : 30 * 24 * 60 * 60 * 1000;
    const periodEnd = new Date(now.getTime() + periodMs);
    const gatewayRef =
      input.gatewayRef?.trim() ||
      `SUB-${input.tier.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`;

    await prisma.subscriptionInvoice.create({
      data: {
        id: crypto.randomUUID(),
        vendorId: input.vendorId,
        accountUserId: input.accountUserId ?? null,
        tier: input.tier.toUpperCase(),
        amountUsd: pricing.amountUsd,
        amountNgnKobo: pricing.amountNgnKobo,
        fxRate: pricing.effectiveFxRate,
        status: "PAID",
        gatewayRef,
        periodStart: now,
        periodEnd,
        paidAt: now,
      },
    });
  } catch (err) {
    console.warn("[admin-sync] Non-fatal SubscriptionInvoice insert notice:", err);
  }
}

/**
 * Updates `Vendor.lastWebhookAt` on incoming Meta webhooks for WhatsApp health telemetry.
 */
export async function touchVendorWebhookHealthDb(vendorId: string): Promise<void> {
  if (!vendorId) return;
  await prisma.vendor
    .update({
      where: { id: vendorId },
      data: { lastWebhookAt: new Date(), whatsappStatus: "CONNECTED" },
    })
    .catch(() => {});
}

/**
 * Marks `Vendor.whatsappStatus = "TOKEN_EXPIRED"` when Meta returns HTTP 401 or error code 190.
 */
export async function markVendorWhatsappTokenExpiredDb(vendorId: string): Promise<void> {
  if (!vendorId) return;
  await prisma.vendor
    .update({
      where: { id: vendorId },
      data: { whatsappStatus: "TOKEN_EXPIRED" },
    })
    .catch(() => {});
}

/**
 * Persists uploaded CAC & Government ID document URLs onto the vendor's latest `VendorKycSubmission`.
 */
export async function saveKycDocumentUrlsDb(
  vendorId: string,
  docs: { cacDocumentUrl?: string; idDocumentUrl?: string }
): Promise<void> {
  if (!vendorId || (!docs.cacDocumentUrl && !docs.idDocumentUrl)) return;
  try {
    const latest = await prisma.vendorKycSubmission.findFirst({
      where: { vendorId },
      orderBy: { submittedAt: "desc" },
    });
    if (latest) {
      await prisma.vendorKycSubmission.update({
        where: { id: latest.id },
        data: {
          ...(docs.cacDocumentUrl ? { cacDocumentUrl: docs.cacDocumentUrl } : {}),
          ...(docs.idDocumentUrl ? { idDocumentUrl: docs.idDocumentUrl } : {}),
        },
      });
    }
  } catch (err) {
    console.warn("[admin-sync] Non-fatal KYC doc URL sync notice:", err);
  }
}

/**
 * Records mirrored dropship SKUs into `ResellerProductListing` so the Super Admin
 * Impersonation workspace automatically locks supplier inventory on those SKUs.
 */
export async function syncResellerProductListingsDb(input: {
  resellerVendorId: string;
  resellerUserId?: string | null;
  supplierVendorId: string;
  mirroredProducts: Array<{
    skuCode: string;
    name: string;
    basePriceKobo: bigint;
    customFields?: Record<string, string>;
  }>;
}): Promise<void> {
  if (!input.supplierVendorId || input.mirroredProducts.length === 0) return;
  try {
    const supplierProducts = await prisma.product.findMany({
      where: { vendorId: input.supplierVendorId },
      select: { id: true, skuCode: true, name: true, basePriceKobo: true },
    });
    const bySku = new Map(supplierProducts.map((sp) => [sp.skuCode.toUpperCase(), sp]));
    const now = new Date();

    for (const mp of input.mirroredProducts) {
      const origSku = (mp.customFields?.supplierSku || mp.skuCode).toUpperCase();
      const sp = bySku.get(origSku);
      if (!sp) continue;
      const vendorCostKobo = mp.customFields?.wholesalePriceNaira
        ? BigInt(Math.round(Number(mp.customFields.wholesalePriceNaira) * 100))
        : sp.basePriceKobo;
      const resellerPriceKobo = mp.basePriceKobo;
      const markupKobo =
        resellerPriceKobo > vendorCostKobo ? resellerPriceKobo - vendorCostKobo : 0n;

      await prisma.resellerProductListing.upsert({
        where: {
          vendorId_productId_skuCode: {
            vendorId: input.supplierVendorId,
            productId: sp.id,
            skuCode: mp.skuCode,
          },
        },
        update: {
          resellerVendorId: input.resellerVendorId,
          resellerUserId: input.resellerUserId ?? null,
          productName: mp.name,
          vendorCostKobo,
          resellerPriceKobo,
          markupKobo,
          isActive: true,
          updatedAt: now,
        },
        create: {
          id: crypto.randomUUID(),
          resellerVendorId: input.resellerVendorId,
          resellerUserId: input.resellerUserId ?? null,
          vendorId: input.supplierVendorId,
          productId: sp.id,
          skuCode: mp.skuCode,
          productName: mp.name,
          vendorCostKobo,
          resellerPriceKobo,
          markupKobo,
          isActive: true,
          updatedAt: now,
        },
      });
    }
  } catch (err) {
    console.warn("[admin-sync] Non-fatal ResellerProductListing sync notice:", err);
  }
}
