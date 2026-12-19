import crypto from "node:crypto";
import { prisma } from "@caterlog/database";
import type { EnvLike } from "@caterlog/integrations";
import { CaterlogStage1Engine } from "../runtime-engine.ts";
import { PrismaPersistenceStore } from "../persistence/prisma.ts";
import type { RuntimeSupplierProfile } from "../runtime-types.ts";
import { checkPlatformBlacklist, computeDynamicTierPricing, getPlatformSettings } from "../admin-controls.ts";

export type ProductionPlatformRole = "reseller" | "starter" | "growth" | "pro";

export const INACTIVITY_STANDBY_MS = 15 * 60 * 1000; // 15 minutes idle -> 6-digit Standby Lock
export const STANDBY_HARD_LIMIT_MS = 2 * 60 * 60 * 1000; // 2 hours idle/standby -> Full re-login required
export const SESSION_ABSOLUTE_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours hard absolute session lifetime
export const SESSION_COOKIE_MAX_AGE_SECONDS = 8 * 3600; // 8 hours

export interface AuthenticatedTenantContext {
  sessionId: string;
  userId: string | null;
  email: string;
  fullName: string;
  vendorId: string;
  vendorSlug: string;
  businessName: string;
  role: ProductionPlatformRole;
  expiresAt: string;
  lastActiveAt?: string;
  standbyLocked?: boolean;
  standbyExpiresAt?: string;
  hasSecurityPin?: boolean;
  securityPinEnabled?: boolean;
  inactivityStandbyMs?: number;
  standbyHardLimitMs?: number;
}

/* -------------------------------------------------------------------------- */
/* Post-Quantum Symmetric Cryptography & Anti-AI Penetration Defense          */
/* (Memory-hard scrypt 512-bit key + 256-bit salt, SHA3-512 512-bit tokens,   */
/* constant-time verification & progressive exponential backoff)              */
/* -------------------------------------------------------------------------- */

const SCRYPT_N = 32768;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64; // 512-bit derived key -> 256-bit post-quantum security (Grover-resistant)
const SCRYPT_MAXMEM = 64 * 1024 * 1024;

// Precomputed dummy hash for constant-time authentication against user-enumeration timing attacks
const DUMMY_PASSWORD_HASH = `scrypt-v2$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${"0".repeat(64)}$${"0".repeat(128)}`;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(32).toString("hex"); // 256-bit CSPRNG salt
  const derived = crypto
    .scryptSync(password, salt, SCRYPT_KEYLEN, {
      N: SCRYPT_N,
      r: SCRYPT_R,
      p: SCRYPT_P,
      maxmem: SCRYPT_MAXMEM,
    })
    .toString("hex");
  return `scrypt-v2$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derived}`;
}

export function needsPasswordRehash(storedHash: string): boolean {
  return !storedHash.startsWith(`scrypt-v2$${SCRYPT_N}$`);
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 6 || (parts[0] !== "scrypt" && parts[0] !== "scrypt-v2")) {
    return false;
  }
  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  const salt = parts[4]!;
  const expectedHex = parts[5]!;
  try {
    const derived = crypto.scryptSync(password, salt, expectedHex.length / 2, {
      N,
      r,
      p,
      maxmem: SCRYPT_MAXMEM,
    });
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function generateRawSessionToken(): string {
  // 512-bit CSPRNG entropy (256-bit post-quantum symmetric security)
  return `cl_pq_${crypto.randomBytes(64).toString("hex")}`;
}

export function hashSessionToken(rawToken: string): string {
  // NIST FIPS 202 SHA3-512 (512-bit digest -> 256-bit post-quantum collision/preimage resistance)
  return crypto.createHash("sha3-512").update(rawToken).digest("hex");
}

function hashLegacySessionToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

/* -------------------------------------------------------------------------- */
/* Anti-AI Progressive Sliding-Window Rate Limiter                            */
/* -------------------------------------------------------------------------- */

const rateLimitBuckets = new Map<
  string,
  { count: number; resetAt: number; strikes: number }
>();

export function checkAuthRateLimit(
  key: string,
  maxAttempts = 15,
  windowMs = 15 * 60 * 1000
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  // Prevent unbounded memory growth from distributed bot scans
  if (rateLimitBuckets.size > 20_000) {
    for (const [k, v] of rateLimitBuckets.entries()) {
      if (v.resetAt <= now) rateLimitBuckets.delete(k);
    }
  }

  const existing = rateLimitBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const prevStrikes = existing && now - existing.resetAt < windowMs * 4 ? existing.strikes : 0;
    rateLimitBuckets.set(key, {
      count: 1,
      resetAt: now + windowMs,
      strikes: prevStrikes,
    });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (existing.count >= maxAttempts) {
    // Exponential penalty on repeated automated penetration retries (up to 4x window)
    existing.strikes = Math.min(4, existing.strikes + 1);
    const penaltyMs = windowMs * Math.pow(2, existing.strikes - 1);
    if (existing.resetAt < now + penaltyMs) {
      existing.resetAt = now + Math.min(penaltyMs, 60 * 60 * 1000);
    }
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

/* -------------------------------------------------------------------------- */
/* Role & Slug Normalization Helpers                                          */
/* -------------------------------------------------------------------------- */

export function normalizePlatformRole(raw?: string): ProductionPlatformRole {
  const val = (raw || "").trim().toLowerCase();
  if (val === "reseller" || val === "dropshipper") return "reseller";
  if (val === "starter" || val === "solo" || val === "solo_brand" || val === "brand") {
    return "starter";
  }
  if (val === "pro" || val === "supplier" || val === "wholesale") return "pro";
  return "growth";
}

export function getOnboardingLandingRoute(role: ProductionPlatformRole): {
  view: string;
  subTab?: string;
} {
  if (role === "reseller") {
    return { view: "network", subTab: "find-suppliers" };
  }
  if (role === "pro") {
    return { view: "market-boost", subTab: "setup" };
  }
  return { view: "products" };
}

export function normalizeSlug(raw: string): string {
  const clean = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  return clean || `store-${crypto.randomBytes(3).toString("hex")}`;
}

export function buildSessionCookieHeader(
  rawToken: string,
  isSecureRequest: boolean,
  maxAgeSeconds = SESSION_COOKIE_MAX_AGE_SECONDS
): string {
  if (isSecureRequest) {
    return `caterlog_session=${rawToken}; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=${maxAgeSeconds}`;
  }
  return `caterlog_session=${rawToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}`;
}

export function buildClearSessionCookieHeader(isSecureRequest: boolean): string {
  if (isSecureRequest) {
    return "caterlog_session=; Path=/; HttpOnly; Secure; SameSite=None; Max-Age=0";
  }
  return "caterlog_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0";
}

/* -------------------------------------------------------------------------- */
/* PostgreSQL Registration, Login, Session Verification & Revocation          */
/* -------------------------------------------------------------------------- */

export async function registerUserWithVendor(input: {
  email: string;
  password: string;
  fullName?: string;
  businessName: string;
  slug?: string;
  role?: string;
  baseState?: string;
  baseCity?: string;
  phone?: string;
  userAgent?: string;
  ipAddress?: string;
}): Promise<{
  sessionToken: string;
  context: AuthenticatedTenantContext;
  onboardingLanding: { view: string; subTab?: string };
}> {
  const settings = await getPlatformSettings();
  if (settings.pauseNewSignups) {
    throw Object.assign(
      new Error("Signups temporarily paused. Please try again shortly."),
      { status: 503 }
    );
  }

  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw Object.assign(new Error("Please enter a valid email address."), { status: 400 });
  }

  const blacklistHit = await checkPlatformBlacklist({
    email,
    phone: input.phone,
  });
  if (blacklistHit.blacklisted) {
    throw Object.assign(
      new Error("This account cannot be registered on Caterlog due to a platform policy restriction."),
      { status: 403 }
    );
  }
  if (!input.password || input.password.length < 8) {
    throw Object.assign(
      new Error("Password must be at least 8 characters long."),
      { status: 400 }
    );
  }
  const businessName = input.businessName.trim();
  if (businessName.length < 2) {
    throw Object.assign(
      new Error("Please enter your business or store name (at least 2 characters)."),
      { status: 400 }
    );
  }

  const existingUser = await prisma.accountUser.findUnique({ where: { email } });
  if (existingUser) {
    throw Object.assign(
      new Error("An account with this email already exists. Please sign in instead."),
      { status: 409 }
    );
  }

  const role = normalizePlatformRole(input.role);
  const fullName = input.fullName?.trim() || businessName;
  const baseState = input.baseState?.trim() || "Lagos";
  const baseCity = input.baseCity?.trim() || "Ikeja";
  const cleanPhone = input.phone?.trim()
    ? input.phone.trim().replace(/\s+/g, "")
    : null;

  if (cleanPhone) {
    const existingPhoneVendor = await prisma.vendor.findUnique({
      where: { whatsappPhone: cleanPhone },
    });
    if (existingPhoneVendor) {
      throw Object.assign(
        new Error("This phone number is already linked to another store."),
        { status: 409 }
      );
    }
  }

  let slug = normalizeSlug(input.slug || businessName);
  const slugConflict = await prisma.vendor.findUnique({ where: { slug } });
  if (slugConflict) {
    slug = `${slug.slice(0, 24)}-${crypto.randomBytes(2).toString("hex")}`;
  }

  const passwordHash = hashPassword(input.password);
  const rawToken = generateRawSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_ABSOLUTE_TTL_MS);

  const initialTierId =
    role === "reseller"
      ? "RESELLER"
      : role === "starter"
      ? "STARTER"
      : role === "pro"
      ? "PRO"
      : "GROWTH";
  const platformSettings = await getPlatformSettings().catch(() => null);
  const initialPricing = platformSettings
    ? computeDynamicTierPricing(initialTierId, "MONTHLY", platformSettings)
    : {
        amountUsd:
          initialTierId === "RESELLER"
            ? 5
            : initialTierId === "STARTER"
            ? 10
            : initialTierId === "PRO"
            ? 20
            : 15,
        amountNaira:
          (initialTierId === "RESELLER"
            ? 5
            : initialTierId === "STARTER"
            ? 10
            : initialTierId === "PRO"
            ? 20
            : 15) * 1650,
      };
  const nextBillingDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const initialStorefrontConfig = {
    __vendorExtendedState: {
      subscription: {
        planId: initialTierId,
        billingCycle: "MONTHLY",
        status: "ACTIVE",
        priceUsd: initialPricing.amountUsd,
        priceNaira: initialPricing.amountNaira,
        autoRenew: true,
        nextBillingDate,
        startedAt: now.toISOString(),
        platformFeeBps: platformSettings?.platformFeeBps ?? 150,
      },
    },
  };

  const created = await prisma.$transaction(async (tx) => {
    const vendor = await tx.vendor.create({
      data: {
        slug,
        businessName,
        role,
        whatsappPhone: cleanPhone,
        baseState,
        baseCity,
        copilotMode: "COPILOT",
        copilotIdleSeconds: 60,
        reservationTtlMinutes: 15,
        storefrontConfig: initialStorefrontConfig as any,
      },
    });

    // Seed a default local shipping zone matching the merchant's base state so checkout works immediately
    await tx.shippingZone.create({
      data: {
        vendorId: vendor.id,
        code: 1,
        name: `${baseState} Local Delivery`,
        feeKobo: 250000n,
        isActive: true,
      },
    });

    await tx.teamMember.create({
      data: {
        vendorId: vendor.id,
        name: fullName,
        email,
        phone: cleanPhone || "",
        role: "Owner",
        status: "Active",
        canManageOrders: true,
        canManageInventory: true,
        canViewPayouts: true,
        canProcessRefunds: true,
        canOverrideCopilot: true,
      },
    });

    const user = await tx.accountUser.create({
      data: {
        email,
        passwordHash,
        fullName,
        phone: cleanPhone,
        primaryVendorId: vendor.id,
        lastLoginAt: now,
        lastActivityAt: now,
        accountStatus: "ACTIVE",
      },
    });

    const session = await tx.vendorAuthSession.create({
      data: {
        vendorId: vendor.id,
        userId: user.id,
        token: tokenHash,
        email,
        phone: cleanPhone,
        role,
        userAgent: input.userAgent?.slice(0, 250),
        ipAddress: input.ipAddress?.slice(0, 64),
        usedAt: now,
        expiresAt,
      },
    });

    return { vendor, user, session };
  });

  const context: AuthenticatedTenantContext = {
    sessionId: created.session.id,
    userId: created.user.id,
    email: created.user.email,
    fullName: created.user.fullName,
    vendorId: created.vendor.id,
    vendorSlug: created.vendor.slug,
    businessName: created.vendor.businessName,
    role,
    expiresAt: expiresAt.toISOString(),
  };

  return {
    sessionToken: rawToken,
    context,
    onboardingLanding: getOnboardingLandingRoute(role),
  };
}

export async function loginUserWithPassword(input: {
  email: string;
  password: string;
  userAgent?: string;
  ipAddress?: string;
}): Promise<{
  sessionToken: string;
  context: AuthenticatedTenantContext;
}> {
  const email = input.email.trim().toLowerCase();
  if (!email || !input.password) {
    throw Object.assign(new Error("Email and password are required."), { status: 400 });
  }

  const user = await prisma.accountUser.findUnique({
    where: { email },
    include: { primaryVendor: true },
  });

  if (!user || !user.primaryVendor) {
    // Constant-time dummy scrypt work to defeat AI/automated account-enumeration timing attacks
    verifyPassword(input.password, DUMMY_PASSWORD_HASH);
    throw Object.assign(new Error("Invalid email or password."), { status: 401 });
  }

  if (user.accountStatus === "BANNED" || user.accountStatus === "DELETED") {
    throw Object.assign(
      new Error(
        user.accountStatus === "BANNED"
          ? "This account has been permanently suspended from Caterlog."
          : "This account is no longer active."
      ),
      { status: 403 }
    );
  }

  if (user.primaryVendor.conservatorshipActive) {
    throw Object.assign(
      new Error(
        "This store is currently under Caterlog Operations review. Owner access is temporarily suspended — contact support@caterlog.store."
      ),
      { status: 403 }
    );
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    const mins = Math.max(1, Math.ceil((user.lockedUntil.getTime() - Date.now()) / 60000));
    throw Object.assign(
      new Error(
        `Too many failed login attempts. Account locked for ${mins} minute(s).`
      ),
      { status: 429 }
    );
  }

  const valid = verifyPassword(input.password, user.passwordHash);
  if (!valid) {
    const nextAttempts = (user.failedLoginAttempts || 0) + 1;
    const lockedUntil =
      nextAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
    await prisma.accountUser.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: nextAttempts,
        lockedUntil,
      },
    });
    throw Object.assign(
      new Error(
        lockedUntil
          ? "Too many failed login attempts. Account temporarily locked for 15 minutes."
          : "Invalid email or password."
      ),
      { status: lockedUntil ? 429 : 401 }
    );
  }

  const rawToken = generateRawSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_ABSOLUTE_TTL_MS);
  const role = normalizePlatformRole(user.primaryVendor.role);

  const session = await prisma.$transaction(async (tx) => {
    const upgradedHash = needsPasswordRehash(user.passwordHash)
      ? hashPassword(input.password)
      : undefined;
    const isReactivatingDormant = user.accountStatus === "DORMANT";
    await tx.accountUser.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: 0,
        lockedUntil: null,
        lastLoginAt: now,
        lastActivityAt: now,
        ...(isReactivatingDormant
          ? { accountStatus: "ACTIVE", dormantAt: null }
          : {}),
        ...(upgradedHash ? { passwordHash: upgradedHash } : {}),
      },
    });

    if (isReactivatingDormant && user.primaryVendor!.storePaused) {
      await tx.vendor.update({
        where: { id: user.primaryVendor!.id },
        data: { storePaused: false },
      });
    }

    return tx.vendorAuthSession.create({
      data: {
        vendorId: user.primaryVendor!.id,
        userId: user.id,
        token: tokenHash,
        email: user.email,
        phone: user.phone,
        role,
        userAgent: input.userAgent?.slice(0, 250),
        ipAddress: input.ipAddress?.slice(0, 64),
        usedAt: now,
        expiresAt,
      },
    });
  });

  return {
    sessionToken: rawToken,
    context: {
      sessionId: session.id,
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      vendorId: user.primaryVendor.id,
      vendorSlug: user.primaryVendor.slug,
      businessName: user.primaryVendor.businessName,
      role,
      expiresAt: expiresAt.toISOString(),
    },
  };
}

const standbyPinFailures = new Map<string, number>();

function isWeakSixDigitPin(pin: string): boolean {
  if (/^(\d)\1{5}$/.test(pin)) return true; // 000000 .. 999999
  const blocked = new Set([
    "123456",
    "654321",
    "012345",
    "543210",
    "121212",
    "112233",
    "101010",
    "123123",
  ]);
  return blocked.has(pin);
}

function extractVendorPinState(storefrontConfig: unknown): {
  pinHash: string | null;
  pinEnabled: boolean;
  pinSetAt: string | null;
  pinResetTokenHash: string | null;
  pinResetExpiresAt: string | null;
  totpEnabled: boolean;
} {
  if (!storefrontConfig || typeof storefrontConfig !== "object" || Array.isArray(storefrontConfig)) {
    return {
      pinHash: null,
      pinEnabled: false,
      pinSetAt: null,
      pinResetTokenHash: null,
      pinResetExpiresAt: null,
      totpEnabled: false,
    };
  }
  const ext = (storefrontConfig as Record<string, unknown>).__vendorExtendedState;
  if (!ext || typeof ext !== "object" || Array.isArray(ext)) {
    return {
      pinHash: null,
      pinEnabled: false,
      pinSetAt: null,
      pinResetTokenHash: null,
      pinResetExpiresAt: null,
      totpEnabled: false,
    };
  }
  const rec = ext as Record<string, unknown>;
  const pinHash =
    typeof rec.standbyPinHash === "string" && rec.standbyPinHash.length > 0
      ? rec.standbyPinHash
      : typeof rec.transactionPinHash === "string" && rec.transactionPinHash.length > 0
      ? rec.transactionPinHash
      : null;
  const pinEnabled = pinHash
    ? rec.standbyPinEnabled === undefined
      ? true
      : Boolean(rec.standbyPinEnabled)
    : false;
  return {
    pinHash,
    pinEnabled,
    pinSetAt: typeof rec.pinSetAt === "string" ? rec.pinSetAt : null,
    pinResetTokenHash:
      typeof rec.pinResetTokenHash === "string" ? rec.pinResetTokenHash : null,
    pinResetExpiresAt:
      typeof rec.pinResetExpiresAt === "string" ? rec.pinResetExpiresAt : null,
    totpEnabled: Boolean(rec.totpEnabled || rec.googleAuthEnabled || rec.totpSecret),
  };
}

function extractVendorPinHash(storefrontConfig: unknown): string | null {
  return extractVendorPinState(storefrontConfig).pinHash;
}

async function mutateVendorExtendedState(
  vendorId: string,
  mutator: (ext: Record<string, unknown>) => void
): Promise<Record<string, unknown>> {
  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId },
    select: { storefrontConfig: true },
  });
  const existingCfg =
    vendor?.storefrontConfig &&
    typeof vendor.storefrontConfig === "object" &&
    !Array.isArray(vendor.storefrontConfig)
      ? { ...(vendor.storefrontConfig as Record<string, unknown>) }
      : {};
  const existingExt =
    existingCfg.__vendorExtendedState &&
    typeof existingCfg.__vendorExtendedState === "object" &&
    !Array.isArray(existingCfg.__vendorExtendedState)
      ? { ...(existingCfg.__vendorExtendedState as Record<string, unknown>) }
      : {};
  mutator(existingExt);
  existingCfg.__vendorExtendedState = existingExt;
  await prisma.vendor.update({
    where: { id: vendorId },
    data: {
      storefrontConfig: existingCfg as unknown as Parameters<
        typeof prisma.vendor.update
      >[0]["data"]["storefrontConfig"],
    },
  });
  return existingExt;
}

function maskEmailAddress(email: string): string {
  const [user, domain] = email.split("@");
  if (!user || !domain) return email;
  return `${user.slice(0, 2)}${"•".repeat(Math.max(3, user.length - 2))}@${domain}`;
}

export async function getSecurityPinStatus(vendorId: string, email: string) {
  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId },
    select: { storefrontConfig: true },
  });
  const st = extractVendorPinState(vendor?.storefrontConfig);
  return {
    hasPin: Boolean(st.pinHash),
    pinEnabled: st.pinEnabled,
    pinSetAt: st.pinSetAt,
    totpEnabled: st.totpEnabled,
    emailMasked: maskEmailAddress(email),
  };
}

export async function createSecurityPin(input: {
  vendorId: string;
  userId: string | null;
  newPin: string;
  password?: string;
  resetToken?: string;
}): Promise<{ ok: true; hasPin: true; pinEnabled: true; pinSetAt: string }> {
  const cleanPin = (input.newPin || "").trim().replace(/\D/g, "");
  if (cleanPin.length !== 6) {
    throw Object.assign(new Error("Security PIN must be exactly 6 digits."), { status: 400 });
  }
  if (isWeakSixDigitPin(cleanPin)) {
    throw Object.assign(
      new Error("Please choose a stronger 6-digit PIN (avoid repeating or sequential digits like 000000 or 123456)."),
      { status: 400 }
    );
  }

  const vendor = await prisma.vendor.findUnique({
    where: { id: input.vendorId },
    select: { storefrontConfig: true },
  });
  const pinState = extractVendorPinState(vendor?.storefrontConfig);

  let verified = false;
  if (input.resetToken && pinState.pinResetTokenHash && pinState.pinResetExpiresAt) {
    const expMs = new Date(pinState.pinResetExpiresAt).getTime();
    if (Date.now() <= expMs && hashSessionToken(input.resetToken) === pinState.pinResetTokenHash) {
      verified = true;
    }
  }
  if (!verified && input.password && input.userId) {
    const user = await prisma.accountUser.findUnique({ where: { id: input.userId } });
    if (user && verifyPassword(input.password, user.passwordHash)) {
      verified = true;
    }
  }
  if (!verified) {
    throw Object.assign(
      new Error("Please verify your account password or complete OTP / Google Authenticator verification first."),
      { status: 403 }
    );
  }

  const nowIso = new Date().toISOString();
  const newPinHash = hashPassword(cleanPin);
  await mutateVendorExtendedState(input.vendorId, (ext) => {
    ext.standbyPinHash = newPinHash;
    ext.standbyPinEnabled = true;
    ext.pinSetAt = nowIso;
    delete ext.pinResetTokenHash;
    delete ext.pinResetExpiresAt;
  });

  return { ok: true, hasPin: true, pinEnabled: true, pinSetAt: nowIso };
}

export async function deactivateSecurityPin(input: {
  vendorId: string;
  currentPin: string;
}): Promise<{ ok: true; hasPin: true; pinEnabled: false }> {
  const cleanPin = (input.currentPin || "").trim().replace(/\D/g, "");
  if (cleanPin.length !== 6) {
    throw Object.assign(new Error("Enter your current 6-digit PIN to deactivate."), { status: 400 });
  }
  const vendor = await prisma.vendor.findUnique({
    where: { id: input.vendorId },
    select: { storefrontConfig: true },
  });
  const pinState = extractVendorPinState(vendor?.storefrontConfig);
  if (!pinState.pinHash) {
    throw Object.assign(new Error("No 6-digit security PIN is set on this account."), { status: 400 });
  }
  if (!verifySixDigitPinHash(cleanPin, pinState.pinHash)) {
    throw Object.assign(new Error("Incorrect 6-digit PIN. Use 'Forgot PIN?' if you need to reset it."), {
      status: 403,
    });
  }
  await mutateVendorExtendedState(input.vendorId, (ext) => {
    ext.standbyPinEnabled = false;
  });
  return { ok: true, hasPin: true, pinEnabled: false };
}

export async function activateSecurityPin(input: {
  vendorId: string;
  currentPin?: string;
  resetToken?: string;
  newPin?: string;
}): Promise<{ ok: true; hasPin: true; pinEnabled: true }> {
  const vendor = await prisma.vendor.findUnique({
    where: { id: input.vendorId },
    select: { storefrontConfig: true },
  });
  const pinState = extractVendorPinState(vendor?.storefrontConfig);

  if (input.resetToken && input.newPin) {
    const cleanNew = input.newPin.trim().replace(/\D/g, "");
    if (cleanNew.length !== 6 || isWeakSixDigitPin(cleanNew)) {
      throw Object.assign(new Error("Choose a strong 6-digit security PIN."), { status: 400 });
    }
    if (
      !pinState.pinResetTokenHash ||
      !pinState.pinResetExpiresAt ||
      Date.now() > new Date(pinState.pinResetExpiresAt).getTime() ||
      hashSessionToken(input.resetToken) !== pinState.pinResetTokenHash
    ) {
      throw Object.assign(
        new Error("Verification token expired. Please verify via Email OTP or Google Authenticator again."),
        { status: 403 }
      );
    }
    const nowIso = new Date().toISOString();
    const newHash = hashPassword(cleanNew);
    await mutateVendorExtendedState(input.vendorId, (ext) => {
      ext.standbyPinHash = newHash;
      ext.standbyPinEnabled = true;
      ext.pinSetAt = nowIso;
      delete ext.pinResetTokenHash;
      delete ext.pinResetExpiresAt;
    });
    return { ok: true, hasPin: true, pinEnabled: true };
  }

  if (!pinState.pinHash) {
    throw Object.assign(new Error("No security PIN exists yet. Please create a new 6-digit PIN."), {
      status: 400,
    });
  }
  const cleanCurrent = (input.currentPin || "").trim().replace(/\D/g, "");
  if (cleanCurrent.length !== 6 || !verifySixDigitPinHash(cleanCurrent, pinState.pinHash)) {
    throw Object.assign(
      new Error("Incorrect 6-digit PIN. Forgot your PIN? Use Email OTP or Google Authenticator to reset it."),
      { status: 403 }
    );
  }
  await mutateVendorExtendedState(input.vendorId, (ext) => {
    ext.standbyPinEnabled = true;
  });
  return { ok: true, hasPin: true, pinEnabled: true };
}

export async function changeSecurityPin(input: {
  vendorId: string;
  currentPin: string;
  newPin: string;
}): Promise<{ ok: true; hasPin: true; pinEnabled: true; pinSetAt: string }> {
  const cleanCurrent = (input.currentPin || "").trim().replace(/\D/g, "");
  const cleanNew = (input.newPin || "").trim().replace(/\D/g, "");
  if (cleanCurrent.length !== 6 || cleanNew.length !== 6) {
    throw Object.assign(new Error("Both current and new PINs must be 6 digits."), { status: 400 });
  }
  if (cleanCurrent === cleanNew) {
    throw Object.assign(new Error("New PIN must be different from your current PIN."), { status: 400 });
  }
  if (isWeakSixDigitPin(cleanNew)) {
    throw Object.assign(
      new Error("Please choose a stronger 6-digit PIN (avoid repeating or sequential digits)."),
      { status: 400 }
    );
  }
  const vendor = await prisma.vendor.findUnique({
    where: { id: input.vendorId },
    select: { storefrontConfig: true },
  });
  const pinState = extractVendorPinState(vendor?.storefrontConfig);
  if (!pinState.pinHash) {
    throw Object.assign(new Error("No existing PIN found. Please create one first."), { status: 400 });
  }
  if (!verifySixDigitPinHash(cleanCurrent, pinState.pinHash)) {
    throw Object.assign(new Error("Current 6-digit PIN is incorrect."), { status: 403 });
  }
  const nowIso = new Date().toISOString();
  const nextHash = hashPassword(cleanNew);
  await mutateVendorExtendedState(input.vendorId, (ext) => {
    ext.standbyPinHash = nextHash;
    ext.standbyPinEnabled = true;
    ext.pinSetAt = nowIso;
  });
  return { ok: true, hasPin: true, pinEnabled: true, pinSetAt: nowIso };
}

export async function requestSecurityPinResetOtp(input: {
  vendorId: string;
  email: string;
  businessName: string;
}): Promise<{ ok: true; emailMasked: string; expiresInSeconds: number }> {
  const email = input.email.trim().toLowerCase();
  if (!email) {
    throw Object.assign(new Error("No verified email address found on this account."), { status: 400 });
  }
  const rawCode = String(crypto.randomInt(100000, 999999));
  const codeHash = hashSessionToken(`pinreset:${email}:${rawCode}`);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.otpVerification.create({
    data: {
      vendorId: input.vendorId,
      phone: email,
      code: codeHash,
      purpose: "PIN_RESET",
      expiresAt,
    },
  });

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const fromEmail = process.env.EMAIL_FROM?.trim() || "Caterlog Security <no-reply@caterlog.store>";
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        subject: "Your Caterlog 6-Digit PIN Reset Verification Code",
        html: `<p>Hi ${input.businessName},</p><p>Use this 6-digit verification code to reset your Caterlog Security PIN:</p><h2 style="letter-spacing:4px;font-family:monospace;">${rawCode}</h2><p>This code expires in 10 minutes. If you did not request this, secure your account immediately.</p>`,
      }),
    }).catch((err) => console.warn("[auth:pin-reset-otp] Resend dispatch error:", err));
  } else {
    console.info(`[auth:pin-reset-otp] PIN reset OTP for ${email}: ${rawCode}`);
  }

  return {
    ok: true,
    emailMasked: maskEmailAddress(email),
    expiresInSeconds: 10 * 60,
  };
}

export async function verifySecurityPinResetChannel(input: {
  vendorId: string;
  email: string;
  channel: "EMAIL_OTP" | "GOOGLE_AUTH";
  code: string;
  verifyTotp?: (code: string) => boolean;
}): Promise<{ verified: true; resetToken: string; expiresAt: string }> {
  const cleanCode = (input.code || "").trim().replace(/\D/g, "");
  if (cleanCode.length !== 6) {
    throw Object.assign(new Error("Please enter a valid 6-digit verification code."), { status: 400 });
  }

  if (input.channel === "GOOGLE_AUTH") {
    if (!input.verifyTotp || !input.verifyTotp(cleanCode)) {
      throw Object.assign(
        new Error("Invalid 6-digit Google Authenticator code. Ensure your device clock is synced and try again."),
        { status: 403 }
      );
    }
  } else {
    const email = input.email.trim().toLowerCase();
    const expectedHash = hashSessionToken(`pinreset:${email}:${cleanCode}`);
    const latestOtp = await prisma.otpVerification.findFirst({
      where: {
        phone: email,
        purpose: "PIN_RESET",
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });
    if (!latestOtp || latestOtp.code !== expectedHash) {
      throw Object.assign(
        new Error("Invalid or expired Email OTP code. Please request a fresh code."),
        { status: 403 }
      );
    }
    await prisma.otpVerification.update({
      where: { id: latestOtp.id },
      data: { consumedAt: new Date() },
    });
  }

  const resetToken = crypto.randomBytes(24).toString("hex");
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  await mutateVendorExtendedState(input.vendorId, (ext) => {
    ext.pinResetTokenHash = hashSessionToken(resetToken);
    ext.pinResetExpiresAt = expiresAt;
  });

  return { verified: true, resetToken, expiresAt };
}

export async function confirmSecurityPinReset(input: {
  vendorId: string;
  rawSessionToken?: string;
  resetToken: string;
  newPin: string;
  unlockStandby?: boolean;
}): Promise<{ ok: true; hasPin: true; pinEnabled: true; unlocked: boolean }> {
  const cleanPin = (input.newPin || "").trim().replace(/\D/g, "");
  if (cleanPin.length !== 6) {
    throw Object.assign(new Error("New Security PIN must be exactly 6 digits."), { status: 400 });
  }
  if (isWeakSixDigitPin(cleanPin)) {
    throw Object.assign(
      new Error("Please choose a stronger 6-digit PIN (avoid repeating or sequential digits)."),
      { status: 400 }
    );
  }
  const vendor = await prisma.vendor.findUnique({
    where: { id: input.vendorId },
    select: { storefrontConfig: true },
  });
  const pinState = extractVendorPinState(vendor?.storefrontConfig);
  if (
    !input.resetToken ||
    !pinState.pinResetTokenHash ||
    !pinState.pinResetExpiresAt ||
    Date.now() > new Date(pinState.pinResetExpiresAt).getTime() ||
    hashSessionToken(input.resetToken) !== pinState.pinResetTokenHash
  ) {
    throw Object.assign(
      new Error("PIN reset session expired. Please verify via Email OTP or Google Authenticator again."),
      { status: 403 }
    );
  }

  const now = new Date();
  const newHash = hashPassword(cleanPin);
  await mutateVendorExtendedState(input.vendorId, (ext) => {
    ext.standbyPinHash = newHash;
    ext.standbyPinEnabled = true;
    ext.pinSetAt = now.toISOString();
    delete ext.pinResetTokenHash;
    delete ext.pinResetExpiresAt;
  });

  let unlocked = false;
  if (input.unlockStandby && input.rawSessionToken) {
    const tokenHash = hashSessionToken(input.rawSessionToken);
    const legacyHash = hashLegacySessionToken(input.rawSessionToken);
    const updated = await prisma.vendorAuthSession.updateMany({
      where: {
        OR: [{ token: tokenHash }, { token: legacyHash }],
        revokedAt: null,
      },
      data: { usedAt: now },
    });
    unlocked = updated.count > 0;
  }

  return { ok: true, hasPin: true, pinEnabled: true, unlocked };
}

export async function verifyVendorSecurityPin(input: {
  vendorId: string;
  pin?: string;
}): Promise<{ verified: true }> {
  const vendor = await prisma.vendor.findUnique({
    where: { id: input.vendorId },
    select: { storefrontConfig: true },
  });
  if (!vendor) {
    throw Object.assign(new Error("Vendor account not found."), {
      status: 404,
    });
  }
  const pinState = extractVendorPinState(vendor.storefrontConfig);
  if (!pinState.pinHash) {
    throw Object.assign(
      new Error(
        "No 6-digit Security PIN is configured yet. Create your Security PIN first under Security & Protection.",
      ),
      { status: 400 },
    );
  }
  const cleanPin = String(input.pin ?? "").trim();
  if (!/^\d{6}$/.test(cleanPin)) {
    throw Object.assign(
      new Error("Enter your 6-digit Security PIN to confirm this change."),
      { status: 400 },
    );
  }
  const ok = verifySixDigitPinHash(cleanPin, pinState.pinHash);
  if (!ok) {
    throw Object.assign(
      new Error("Incorrect 6-digit Security PIN. Setting was not updated."),
      { status: 403 },
    );
  }
  return { verified: true };
}

function verifySixDigitPinHash(pin: string, storedHash: string): boolean {
  if (storedHash.startsWith("scrypt-v2$") || storedHash.startsWith("scrypt$")) {
    return verifyPassword(pin, storedHash);
  }
  // Legacy SHA-256 transactionPinHash compatibility
  const sha = crypto.createHash("sha256").update(pin).digest("hex");
  try {
    const a = Buffer.from(sha, "hex");
    const b = Buffer.from(storedHash, "hex");
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function resolveAuthenticatedSession(
  rawToken: string,
  options?: { touchActivity?: boolean }
): Promise<AuthenticatedTenantContext | null> {
  if (!rawToken || rawToken.length < 16) return null;
  const tokenHash = hashSessionToken(rawToken);
  const legacyHash = hashLegacySessionToken(rawToken);

  const session = await prisma.vendorAuthSession.findFirst({
    where: {
      OR: [{ token: tokenHash }, { token: legacyHash }],
    },
    include: {
      vendor: true,
      user: true,
    },
  });

  if (!session || !session.vendor) return null;
  if (session.revokedAt) return null;

  const now = new Date();
  // Immediately terminate sessions for BANNED, DELETED, or conservatorship accounts
  if (
    session.user?.accountStatus === "BANNED" ||
    session.user?.accountStatus === "DELETED" ||
    session.vendor.conservatorshipActive
  ) {
    await prisma.vendorAuthSession
      .update({ where: { id: session.id }, data: { revokedAt: now } })
      .catch(() => {});
    return null;
  }
  const lastActiveAt = session.usedAt ?? session.createdAt;
  const idleMs = Math.max(0, now.getTime() - lastActiveAt.getTime());

  // Tier 2: Hard session expiry OR standby hard limit exceeded (e.g. > 2 hours idle or tab from yesterday)
  if (session.expiresAt <= now || idleMs > STANDBY_HARD_LIMIT_MS) {
    await prisma.vendorAuthSession
      .update({ where: { id: session.id }, data: { revokedAt: now } })
      .catch(() => {});
    standbyPinFailures.delete(session.id);
    return null;
  }

  // Tier 1: Inactivity Standby Lock (>= 15 minutes idle requires 6-digit security passcode when enabled)
  const pinState = extractVendorPinState(session.vendor.storefrontConfig);
  const hasSecurityPin = Boolean(pinState.pinHash);
  const securityPinEnabled = pinState.pinEnabled;
  const standbyLocked = idleMs >= INACTIVITY_STANDBY_MS && (securityPinEnabled || !hasSecurityPin);
  const standbyExpiresAt = new Date(lastActiveAt.getTime() + STANDBY_HARD_LIMIT_MS);

  // Throttle activity heartbeat writes to PostgreSQL (at most once per 60s when active)
  if (options?.touchActivity !== false && !standbyLocked && idleMs >= 60_000) {
    await prisma.vendorAuthSession
      .update({ where: { id: session.id }, data: { usedAt: now } })
      .catch(() => {});
    if (session.userId) {
      await prisma.accountUser
        .update({ where: { id: session.userId }, data: { lastActivityAt: now } })
        .catch(() => {});
    }
  }

  return {
    sessionId: session.id,
    userId: session.userId,
    email: session.user?.email || session.email || "",
    fullName: session.user?.fullName || session.vendor.businessName,
    vendorId: session.vendor.id,
    vendorSlug: session.vendor.slug,
    businessName: session.vendor.businessName,
    role: normalizePlatformRole(session.vendor.role),
    expiresAt: session.expiresAt.toISOString(),
    lastActiveAt: lastActiveAt.toISOString(),
    standbyLocked,
    standbyExpiresAt: standbyExpiresAt.toISOString(),
    hasSecurityPin,
    securityPinEnabled,
    inactivityStandbyMs: INACTIVITY_STANDBY_MS,
    standbyHardLimitMs: STANDBY_HARD_LIMIT_MS,
  };
}

export async function lockSessionToStandby(rawToken: string): Promise<{
  locked: boolean;
  standbyExpiresAt?: string;
}> {
  if (!rawToken || rawToken.length < 16) return { locked: false };
  const tokenHash = hashSessionToken(rawToken);
  const legacyHash = hashLegacySessionToken(rawToken);
  const session = await prisma.vendorAuthSession.findFirst({
    where: {
      OR: [{ token: tokenHash }, { token: legacyHash }],
      revokedAt: null,
    },
  });
  if (!session || session.expiresAt <= new Date()) return { locked: false };

  const lockedUsedAt = new Date(Date.now() - INACTIVITY_STANDBY_MS - 1_000);
  await prisma.vendorAuthSession.update({
    where: { id: session.id },
    data: { usedAt: lockedUsedAt },
  });
  return {
    locked: true,
    standbyExpiresAt: new Date(lockedUsedAt.getTime() + STANDBY_HARD_LIMIT_MS).toISOString(),
  };
}

export async function unlockStandbySession(
  rawToken: string,
  input: { pin: string; password?: string }
): Promise<{
  unlocked: true;
  context: AuthenticatedTenantContext;
}> {
  if (!rawToken || rawToken.length < 16) {
    throw Object.assign(new Error("Session expired. Please sign in again."), { status: 401 });
  }
  const cleanPin = (input.pin || "").trim().replace(/\D/g, "");
  if (cleanPin.length !== 6) {
    throw Object.assign(new Error("Please enter a valid 6-digit security passcode."), {
      status: 400,
    });
  }

  const tokenHash = hashSessionToken(rawToken);
  const legacyHash = hashLegacySessionToken(rawToken);
  const session = await prisma.vendorAuthSession.findFirst({
    where: { OR: [{ token: tokenHash }, { token: legacyHash }] },
    include: { vendor: true, user: true },
  });

  const now = new Date();
  if (!session || !session.vendor || session.revokedAt || session.expiresAt <= now) {
    throw Object.assign(new Error("Your session has expired. Please sign in again."), {
      status: 401,
    });
  }

  const lastActiveAt = session.usedAt ?? session.createdAt;
  if (now.getTime() - lastActiveAt.getTime() > STANDBY_HARD_LIMIT_MS) {
    await prisma.vendorAuthSession
      .update({ where: { id: session.id }, data: { revokedAt: now } })
      .catch(() => {});
    standbyPinFailures.delete(session.id);
    throw Object.assign(
      new Error("Standby time limit exceeded. Please sign in with your password."),
      { status: 401 }
    );
  }

  const storedPinHash = extractVendorPinHash(session.vendor.storefrontConfig);

  if (storedPinHash) {
    const pinOk = verifySixDigitPinHash(cleanPin, storedPinHash);
    if (!pinOk) {
      const fails = (standbyPinFailures.get(session.id) ?? 0) + 1;
      if (fails >= 5) {
        standbyPinFailures.delete(session.id);
        await prisma.vendorAuthSession
          .update({ where: { id: session.id }, data: { revokedAt: now } })
          .catch(() => {});
        throw Object.assign(
          new Error("Too many incorrect passcode attempts. Session locked — please sign in again."),
          { status: 401 }
        );
      }
      standbyPinFailures.set(session.id, fails);
      throw Object.assign(
        new Error(`Incorrect 6-digit passcode. ${5 - fails} attempt${5 - fails === 1 ? "" : "s"} remaining.`),
        { status: 403 }
      );
    }
  } else {
    // First-time 6-digit passcode setup during standby unlock: verify account password once
    if (!input.password || !session.user || !verifyPassword(input.password, session.user.passwordHash)) {
      throw Object.assign(
        new Error("Enter your account password to create and activate your 6-digit security passcode."),
        { status: 403 }
      );
    }
    const newPinHash = hashPassword(cleanPin);
    const existingCfg =
      session.vendor.storefrontConfig &&
      typeof session.vendor.storefrontConfig === "object" &&
      !Array.isArray(session.vendor.storefrontConfig)
        ? { ...(session.vendor.storefrontConfig as Record<string, unknown>) }
        : {};
    const existingExt =
      existingCfg.__vendorExtendedState &&
      typeof existingCfg.__vendorExtendedState === "object" &&
      !Array.isArray(existingCfg.__vendorExtendedState)
        ? { ...(existingCfg.__vendorExtendedState as Record<string, unknown>) }
        : {};
    existingExt.standbyPinHash = newPinHash;
    existingExt.pinSetAt = now.toISOString();
    existingCfg.__vendorExtendedState = existingExt;

    await prisma.vendor.update({
      where: { id: session.vendor.id },
      data: { storefrontConfig: existingCfg as unknown as Parameters<typeof prisma.vendor.update>[0]["data"]["storefrontConfig"] },
    });
  }

  standbyPinFailures.delete(session.id);
  await prisma.vendorAuthSession.update({
    where: { id: session.id },
    data: { usedAt: now },
  });

  return {
    unlocked: true,
    context: {
      sessionId: session.id,
      userId: session.userId,
      email: session.user?.email || session.email || "",
      fullName: session.user?.fullName || session.vendor.businessName,
      vendorId: session.vendor.id,
      vendorSlug: session.vendor.slug,
      businessName: session.vendor.businessName,
      role: normalizePlatformRole(session.vendor.role),
      expiresAt: session.expiresAt.toISOString(),
      lastActiveAt: now.toISOString(),
      standbyLocked: false,
      standbyExpiresAt: new Date(now.getTime() + STANDBY_HARD_LIMIT_MS).toISOString(),
      hasSecurityPin: true,
      inactivityStandbyMs: INACTIVITY_STANDBY_MS,
      standbyHardLimitMs: STANDBY_HARD_LIMIT_MS,
    },
  };
}

export async function revokeAuthSession(rawToken: string): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hashSessionToken(rawToken);
  const legacyHash = hashLegacySessionToken(rawToken);
  await prisma.vendorAuthSession
    .updateMany({
      where: {
        OR: [{ token: tokenHash }, { token: legacyHash }],
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    })
    .catch(() => {});
}

export async function requestPasswordResetCode(emailInput: string): Promise<{
  ok: true;
  message: string;
  expiresInSeconds: number;
  devResetCode?: string;
}> {
  const settings = await getPlatformSettings();
  if (settings.pauseNewSignups) {
    throw Object.assign(
      new Error("Signups temporarily paused. Please try again shortly."),
      { status: 503 }
    );
  }

  const email = emailInput.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw Object.assign(new Error("Please enter a valid email address."), { status: 400 });
  }

  const blacklistHit = await checkPlatformBlacklist({ email });
  if (blacklistHit.blacklisted) {
    throw Object.assign(
      new Error("This email address cannot be registered on Caterlog."),
      { status: 403 }
    );
  }

  const user = await prisma.accountUser.findUnique({ where: { email } });
  const genericResponse = {
    ok: true as const,
    message:
      "If an account exists for that email address, a 6-digit password reset code has been sent.",
    expiresInSeconds: 15 * 60,
  };

  if (!user) {
    return genericResponse;
  }

  const rawCode = String(crypto.randomInt(100000, 999999));
  const codeHash = hashSessionToken(`pwreset:${email}:${rawCode}`);
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

  await prisma.otpVerification.create({
    data: {
      vendorId: user.primaryVendorId,
      phone: email,
      code: codeHash,
      purpose: "PASSWORD_RESET",
      expiresAt,
    },
  });

  // If Resend email API key is configured, dispatch real password reset email
  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const fromEmail = process.env.EMAIL_FROM?.trim() || "Caterlog Security <no-reply@caterlog.store>";
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        subject: "Your Caterlog Password Reset Code",
        html: `<p>Hi ${user.fullName},</p><p>Use this 6-digit code to reset your Caterlog password:</p><h2 style="letter-spacing:4px;font-family:monospace;">${rawCode}</h2><p>This code expires in 15 minutes. If you did not request this, ignore this email.</p>`,
      }),
    }).catch((err) => console.warn("[auth:forgot-password] Resend dispatch error:", err));
    return genericResponse;
  }

  // NEVER leak devResetCode in production
  if (process.env.NODE_ENV === "production") {
    console.error(
      "[auth:forgot-password] RESEND_API_KEY is not configured in production; password reset email was not dispatched."
    );
    return genericResponse;
  }

  // Local non-production dev convenience only
  return {
    ...genericResponse,
    devResetCode: rawCode,
  };
}

export async function requestSignupEmailVerification(
  emailInput: string,
  fullName?: string
): Promise<{
  ok: true;
  message: string;
  expiresInSeconds: number;
  devVerifyCode?: string;
}> {
  const settings = await getPlatformSettings();
  if (settings.pauseNewSignups) {
    throw Object.assign(
      new Error("Signups temporarily paused. Please try again shortly."),
      { status: 503 }
    );
  }

  const email = emailInput.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw Object.assign(new Error("Please enter a valid email address."), { status: 400 });
  }

  const blacklistHit = await checkPlatformBlacklist({ email });
  if (blacklistHit.blacklisted) {
    throw Object.assign(
      new Error("This email address cannot be registered on Caterlog."),
      { status: 403 }
    );
  }

  const existingUser = await prisma.accountUser.findUnique({ where: { email } });
  if (existingUser) {
    throw Object.assign(
      new Error("An account with this email already exists. Please sign in instead."),
      { status: 409 }
    );
  }

  const rawCode = String(crypto.randomInt(100000, 999999));
  const codeHash = hashSessionToken(`emailverify:${email}:${rawCode}`);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.otpVerification.create({
    data: {
      vendorId: null,
      phone: email,
      code: codeHash,
      purpose: "EMAIL_VERIFY",
      expiresAt,
    },
  });

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    const fromEmail =
      process.env.EMAIL_FROM?.trim() || "Caterlog Security <no-reply@caterlog.store>";
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        subject: "Verify your Caterlog email address",
        html: `<p>Hi ${fullName?.trim() || "there"},</p><p>Enter this 6-digit verification code to complete your Caterlog signup:</p><h2 style="letter-spacing:4px;font-family:monospace;">${rawCode}</h2><p>This code expires in 10 minutes.</p>`,
      }),
    }).catch((err) => console.warn("[auth:verify-email] Resend dispatch error:", err));

    return {
      ok: true,
      message: `We sent a 6-digit verification code to ${email}.`,
      expiresInSeconds: 10 * 60,
    };
  }

  if (process.env.NODE_ENV === "production") {
    console.error(
      "[auth:verify-email] RESEND_API_KEY is not configured in production; verification email was not dispatched."
    );
    throw Object.assign(
      new Error("Email verification service is temporarily unavailable. Please contact support."),
      { status: 503 }
    );
  }

  return {
    ok: true,
    message: `Verification code generated for ${email}.`,
    expiresInSeconds: 10 * 60,
    devVerifyCode: rawCode,
  };
}

export async function confirmSignupEmailVerification(input: {
  email: string;
  code: string;
}): Promise<{ ok: true; verified: true }> {
  const email = input.email.trim().toLowerCase();
  const cleanCode = input.code.trim().replace(/\D/g, "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw Object.assign(new Error("Please enter a valid email address."), { status: 400 });
  }
  if (cleanCode.length !== 6) {
    throw Object.assign(new Error("Please enter the 6-digit verification code."), { status: 400 });
  }

  const codeHash = hashSessionToken(`emailverify:${email}:${cleanCode}`);
  const otp = await prisma.otpVerification.findFirst({
    where: {
      phone: email,
      code: codeHash,
      purpose: "EMAIL_VERIFY",
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!otp) {
    throw Object.assign(new Error("Invalid or expired verification code."), { status: 400 });
  }

  await prisma.otpVerification.update({
    where: { id: otp.id },
    data: { consumedAt: new Date() },
  });

  return { ok: true, verified: true };
}

export async function confirmPasswordReset(input: {
  email: string;
  code: string;
  newPassword: string;
}): Promise<{ ok: true; message: string }> {
  const email = input.email.trim().toLowerCase();
  const cleanCode = input.code.trim().replace(/\D/g, "");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw Object.assign(new Error("Please enter a valid email address."), { status: 400 });
  }
  if (cleanCode.length !== 6) {
    throw Object.assign(new Error("Please enter the 6-digit reset code."), { status: 400 });
  }
  if (!input.newPassword || input.newPassword.length < 8) {
    throw Object.assign(
      new Error("New password must be at least 8 characters long."),
      { status: 400 }
    );
  }

  const user = await prisma.accountUser.findUnique({ where: { email } });
  if (!user) {
    throw Object.assign(new Error("Invalid or expired reset code."), { status: 400 });
  }

  const latestOtp = await prisma.otpVerification.findFirst({
    where: {
      phone: email,
      purpose: "PASSWORD_RESET",
      consumedAt: null,
      expiresAt: { gt: new Date() },
    },
    orderBy: { createdAt: "desc" },
  });

  if (!latestOtp) {
    throw Object.assign(
      new Error("Reset code has expired or was already used. Please request a new code."),
      { status: 400 }
    );
  }

  const expectedHash = hashSessionToken(`pwreset:${email}:${cleanCode}`);
  if (latestOtp.code !== expectedHash) {
    throw Object.assign(new Error("Incorrect 6-digit reset code."), { status: 400 });
  }

  const nextPasswordHash = hashPassword(input.newPassword);

  await prisma.$transaction(async (tx) => {
    await tx.otpVerification.update({
      where: { id: latestOtp.id },
      data: { consumedAt: new Date() },
    });
    await tx.accountUser.update({
      where: { id: user.id },
      data: {
        passwordHash: nextPasswordHash,
        failedLoginAttempts: 0,
        lockedUntil: null,
      },
    });
    // Revoke all active sessions on password reset (strict production security)
    await tx.vendorAuthSession.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  });

  return {
    ok: true,
    message: "Your password has been reset successfully. Please sign in with your new password.",
  };
}

/* -------------------------------------------------------------------------- */
/* Cross-Tenant Published Wholesale Supplier Directory (Live PostgreSQL)      */
/* -------------------------------------------------------------------------- */

export async function listPublishedNetworkSuppliers(
  excludeVendorId?: string
): Promise<RuntimeSupplierProfile[]> {
  try {
    // 1. All published Market Boost listings
    const listings = await prisma.marketBoostListing.findMany({
      where: {
        isPublished: true,
        ...(excludeVendorId ? { vendorId: { not: excludeVendorId } } : {}),
      },
      include: {
        vendor: {
          include: {
            products: {
              where: { isActive: true },
              orderBy: { createdAt: "desc" },
              take: 50,
            },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 100,
    });

    // 2. ALL active Growth & Pro/Concierge vendors are also mirrorable suppliers automatically!
    const growthAndProVendors = await prisma.vendor.findMany({
      where: {
        role: { in: ["growth", "pro", "supplier", "vendor", "concierge"] },
        storePaused: false,
        conservatorshipActive: false,
        ...(excludeVendorId ? { id: { not: excludeVendorId } } : {}),
      },
      include: {
        marketBoostListing: true,
        products: {
          where: { isActive: true },
          orderBy: { createdAt: "desc" },
          take: 50,
        },
      },
      orderBy: { updatedAt: "desc" },
      take: 100,
    });

    const mapProducts = (
      products: typeof listings[number]["vendor"]["products"],
      fallbackCategory: string
    ) =>
      products
        .filter((p) => {
          const cf =
            p.customFields && typeof p.customFields === "object" && !Array.isArray(p.customFields)
              ? (p.customFields as Record<string, string>)
              : {};
          // Only expose own inventory (not already-mirrored items)
          return !cf.supplierSku;
        })
        .map((p) => {
          const cf =
            p.customFields && typeof p.customFields === "object" && !Array.isArray(p.customFields)
              ? (p.customFields as Record<string, string>)
              : {};
          let resolvedImg = p.primaryImageUrl || "";
          if (!resolvedImg || resolvedImg.includes("/api/v1/media/")) {
            if (cf.galleryUrls) {
              try {
                const arr = JSON.parse(cf.galleryUrls);
                if (Array.isArray(arr) && typeof arr[0] === "string") {
                  resolvedImg = arr[0];
                }
              } catch {}
            }
          }
          const ws = cf.wholesalePriceNaira ? Number(cf.wholesalePriceNaira) : 0;
          const retail = Math.round(Number(p.basePriceKobo) / 100);
          return {
            sku: p.skuCode,
            name: p.name,
            wholesalePriceNaira: ws > 0 ? ws : retail,
            suggestedRetailNaira:
              ws > 0 ? Math.max(retail, Math.round(ws * 1.25)) : Math.round(retail * 1.25),
            stock: Math.max(0, p.stockTotal - p.stockReserved),
            moq: cf.bookingMoq ? Math.max(1, Number(cf.bookingMoq) || 1) : 1,
            category: p.category || fallbackCategory || "General",
            imageUrl: resolvedImg || undefined,
            isBookable: cf.isBookable === "true",
            bookingDepositPercent: cf.bookingDepositPercent
              ? Number(cf.bookingDepositPercent)
              : 30,
            bookingLeadTimeDays: cf.bookingLeadTimeDays ? Number(cf.bookingLeadTimeDays) : 7,
            bookingAllowedTiers: cf.bookingAllowedTiers || "ALL",
          };
        });

    const byVendorId = new Map<string, RuntimeSupplierProfile>();

    for (const l of listings) {
      if (l.vendor.storePaused || l.vendor.conservatorshipActive) continue;
      const mirroredSet = new Set(
        Array.isArray(l.mirroredProductSkus)
          ? (l.mirroredProductSkus as string[]).map((s) => s.toUpperCase())
          : []
      );
      const eligibleProducts =
        mirroredSet.size > 0
          ? l.vendor.products.filter((p) => mirroredSet.has(p.skuCode.toUpperCase()))
          : l.vendor.products;

      byVendorId.set(l.vendor.id, {
        id: l.vendor.id,
        slug: l.vendor.slug,
        name: l.businessName || l.vendor.businessName,
        verified: l.vendor.verificationStatus === "VERIFIED",
        cacNumber: l.vendor.cacNumber || "Registered",
        category: l.category || "General Wholesale",
        location: `${l.baseCity || l.vendor.baseCity || "Ikeja"}, ${l.baseState || l.vendor.baseState || "Lagos"}`,
        state: l.baseState || l.vendor.baseState || "Lagos",
        shippingScope:
          (l.shippingScope as "LOCAL_STATE" | "SELECTED_STATES" | "NATIONWIDE") ||
          "NATIONWIDE",
        allowInterstate: l.allowInterstate ?? true,
        coveredStates: Array.isArray(l.coveredStates)
          ? (l.coveredStates as string[])
          : [l.baseState || "Lagos"],
        coveredLgas: Array.isArray(l.coveredLgas) ? (l.coveredLgas as string[]) : [],
        warehouseAddress: `${l.baseCity || "Ikeja"}, ${l.baseState || "Lagos"}`,
        phone: l.vendor.whatsappPhone || "",
        whatsapp: (l.vendor.whatsappPhone || "").replace(/\D/g, ""),
        rating: 4.9,
        totalFulfilled: 0,
        subAccountCode: l.vendor.monnifySubAccountCode || "",
        leadTime: l.fulfillmentMethod || "24h dispatch",
        cutoffTime: "2:00 PM WAT",
        wholesaleTerms: [
          `MOQ: ${l.moq || "1 unit"}`,
          l.deliveryNote || "Instant Monnify split settlement",
        ],
        catalogProducts: mapProducts(eligibleProducts, l.category || "General"),
      });
    }

    for (const v of growthAndProVendors) {
      if (byVendorId.has(v.id)) continue;
      const catalogProducts = mapProducts(v.products, "General");
      if (catalogProducts.length === 0) continue;
      const mb = v.marketBoostListing;
      const baseCity = mb?.baseCity || v.baseCity || "Ikeja";
      const baseState = mb?.baseState || v.baseState || "Lagos";
      byVendorId.set(v.id, {
        id: v.id,
        slug: v.slug,
        name: mb?.businessName || v.businessName,
        verified: v.verificationStatus === "VERIFIED",
        cacNumber: v.cacNumber || "Registered",
        category: mb?.category || catalogProducts[0]?.category || "General Wholesale",
        location: `${baseCity}, ${baseState}`,
        state: baseState,
        shippingScope:
          (mb?.shippingScope as "LOCAL_STATE" | "SELECTED_STATES" | "NATIONWIDE") ||
          "NATIONWIDE",
        allowInterstate: mb?.allowInterstate ?? true,
        coveredStates: Array.isArray(mb?.coveredStates)
          ? (mb.coveredStates as string[])
          : [baseState],
        coveredLgas: Array.isArray(mb?.coveredLgas) ? (mb.coveredLgas as string[]) : [],
        warehouseAddress: `${baseCity}, ${baseState}`,
        phone: v.whatsappPhone || "",
        whatsapp: (v.whatsappPhone || "").replace(/\D/g, ""),
        rating: 4.9,
        totalFulfilled: 0,
        subAccountCode: v.monnifySubAccountCode || "",
        leadTime: mb?.fulfillmentMethod || "24h dispatch",
        cutoffTime: "2:00 PM WAT",
        wholesaleTerms: [
          `MOQ: ${mb?.moq || "1 unit"}`,
          mb?.deliveryNote || "Instant Monnify split settlement",
        ],
        catalogProducts,
      });
    }

    return Array.from(byVendorId.values());
  } catch (err) {
    console.warn("[TenantRegistry] Failed to load published suppliers:", err);
    return [];
  }
}

export async function propagateSupplierProductUpdateToResellers(
  supplierVendorId: string,
  supplierSlug: string,
  skuCode: string,
  updates: {
    name?: string;
    primaryImageUrl?: string;
    galleryUrls?: string;
    stockTotal?: number;
    stockReserved?: number;
  },
  tenantPool?: TenantEnginePool
): Promise<number> {
  try {
    const cleanSku = skuCode.trim().toUpperCase();
    // Find all downstream reseller vendors mirroring this supplier
    const mirrors = await prisma.resellerCatalogMirror.findMany({
      where: {
        OR: [
          { supplierId: supplierVendorId },
          { supplier: { vendorId: supplierVendorId } },
          { supplier: { slug: supplierSlug } },
        ],
      },
      include: { resellerVendor: true },
    });
    if (mirrors.length === 0) return 0;

    let updatedCount = 0;
    const resellerIds = Array.from(new Set(mirrors.map((m) => m.resellerVendorId)));
    const resellerProducts = await prisma.product.findMany({
      where: { vendorId: { in: resellerIds } },
    });

    for (const rp of resellerProducts) {
      const cf =
        rp.customFields && typeof rp.customFields === "object" && !Array.isArray(rp.customFields)
          ? { ...(rp.customFields as Record<string, string>) }
          : {};
      const matchesSku =
        (cf.supplierSku || "").toUpperCase() === cleanSku ||
        (cf.supplierSlug === supplierSlug && rp.skuCode.toUpperCase().includes(cleanSku));
      if (!matchesSku) continue;

      if (updates.galleryUrls) {
        cf.galleryUrls = updates.galleryUrls;
      } else if (updates.primaryImageUrl) {
        cf.galleryUrls = JSON.stringify([updates.primaryImageUrl]);
      }

      await prisma.product.update({
        where: { id: rp.id },
        data: {
          ...(updates.primaryImageUrl ? { primaryImageUrl: updates.primaryImageUrl } : {}),
          ...(updates.stockTotal !== undefined ? { stockTotal: updates.stockTotal } : {}),
          ...(updates.stockReserved !== undefined ? { stockReserved: updates.stockReserved } : {}),
          customFields: cf,
        },
      });
      updatedCount += 1;
    }

    if (tenantPool && updatedCount > 0) {
      for (const m of mirrors) {
        if (m.resellerVendor?.slug) {
          tenantPool.invalidateSlug(m.resellerVendor.slug);
        }
      }
    }
    return updatedCount;
  } catch (err) {
    console.warn("[TenantSync] Failed to propagate supplier product update:", err);
    return 0;
  }
}

export async function findVendorSlugByWhatsApp(
  phoneNumberId?: string,
  displayPhone?: string
): Promise<string | null> {
  try {
    const cleanId = (phoneNumberId || "").trim();
    const digits = (displayPhone || "").replace(/\D/g, "");
    const tail10 = digits.length >= 10 ? digits.slice(-10) : digits;

    const orClauses: Array<Record<string, unknown>> = [];
    if (cleanId && cleanId !== "105992837465001") {
      orClauses.push({ whatsappPhoneId: cleanId });
    }
    if (tail10 && tail10.length >= 7) {
      orClauses.push({ whatsappPhone: { endsWith: tail10 } });
    }

    if (orClauses.length > 0) {
      const matched = await prisma.vendor.findFirst({
        where: { OR: orClauses as any },
        select: { slug: true },
        orderBy: { updatedAt: "desc" },
      });
      if (matched?.slug) return matched.slug;
    }

    // Fallback: most recently updated vendor with a linked WhatsApp number
    const fallback = await prisma.vendor.findFirst({
      where: { whatsappPhone: { not: null } },
      select: { slug: true },
      orderBy: { updatedAt: "desc" },
    });
    return fallback?.slug ?? null;
  } catch (err) {
    console.warn("[WhatsAppLookup] Non-fatal lookup error:", err);
    return null;
  }
}

export async function findVendorSlugByOrderShortCode(
  shortCode: string
): Promise<string | null> {
  try {
    const clean = shortCode.trim();
    if (!clean) return null;
    const order = await prisma.order.findFirst({
      where: {
        shortCode: { equals: clean, mode: "insensitive" },
      },
      select: {
        vendor: { select: { slug: true } },
      },
    });
    return order?.vendor?.slug ?? null;
  } catch (err) {
    console.warn("[TenantLookup] Non-fatal order lookup error:", err);
    return null;
  }
}

export async function syncMirroredOrderStockWithSupplier(
  resellerVendorId: string,
  orderedItems: Array<{ productSku: string; quantity: number; variantSku?: string }>,
  tenantPool?: TenantEnginePool,
  orderMeta?: {
    shortCode: string;
    customerName: string;
    customerPhone: string;
    deliveryAddress?: string;
    shippingZoneName?: string;
    status: "PENDING_PAYMENT" | "PAID" | "EXPIRED";
    totalAmountKobo: bigint;
    shippingFeeKobo?: bigint;
    supplierShareKobo: bigint;
    resellerShareKobo: bigint;
    platformFeeKobo: bigint;
    resellerBusinessName?: string;
    phase: "RESERVE" | "PAID" | "RELEASE";
  }
): Promise<void> {
  try {
    if (!orderedItems || orderedItems.length === 0) return;
    const resellerProducts = await prisma.product.findMany({
      where: {
        vendorId: resellerVendorId,
        skuCode: { in: orderedItems.map((i) => i.productSku) },
      },
    });

    const syncedSuppliers = new Map<
      string,
      {
        supplierVendorId: string;
        supplierSlug: string;
        wholesaleSubtotalKobo: bigint;
        totalQty: number;
        items: Array<{
          productId: string;
          productNameSnap: string;
          quantity: number;
          unitPriceKobo: bigint;
          lineTotalKobo: bigint;
        }>;
      }
    >();

    for (const item of orderedItems) {
      const rp = resellerProducts.find(
        (p) => p.skuCode.toUpperCase() === item.productSku.toUpperCase()
      );
      if (!rp) continue;
      const cf =
        rp.customFields && typeof rp.customFields === "object" && !Array.isArray(rp.customFields)
          ? (rp.customFields as Record<string, string>)
          : {};
      if (!cf.supplierSlug || !cf.supplierSku) continue;

      const supplierVendor = await prisma.vendor.findUnique({
        where: { slug: cf.supplierSlug },
      });
      if (!supplierVendor) continue;

      const supplierProduct = await prisma.product.findFirst({
        where: {
          vendorId: supplierVendor.id,
          skuCode: { equals: cf.supplierSku, mode: "insensitive" },
        },
      });
      if (!supplierProduct) continue;

      const qty = Math.max(1, item.quantity);
      const phase = orderMeta?.phase ?? "RESERVE";
      let nextTotal = supplierProduct.stockTotal;
      let nextReserved = supplierProduct.stockReserved;

      if (phase === "RESERVE") {
        nextReserved = supplierProduct.stockReserved + qty;
      } else if (phase === "PAID") {
        nextTotal = Math.max(0, supplierProduct.stockTotal - qty);
        nextReserved = Math.max(0, supplierProduct.stockReserved - qty);
      } else if (phase === "RELEASE") {
        nextReserved = Math.max(0, supplierProduct.stockReserved - qty);
      }

      await prisma.product.update({
        where: { id: supplierProduct.id },
        data: {
          stockTotal: nextTotal,
          stockReserved: nextReserved,
        },
      });

      // Propagate the supplier's updated stock to ALL resellers mirroring this SKU
      await propagateSupplierProductUpdateToResellers(
        supplierVendor.id,
        supplierVendor.slug,
        supplierProduct.skuCode,
        {
          stockTotal: nextTotal,
          stockReserved: nextReserved,
        },
        tenantPool
      );
      tenantPool?.invalidateSlug(supplierVendor.slug);

      const wholesaleNaira = Number(cf.wholesalePriceNaira ?? 0);
      const unitWholesaleKobo =
        Number.isFinite(wholesaleNaira) && wholesaleNaira > 0
          ? BigInt(Math.round(wholesaleNaira * 100))
          : supplierProduct.basePriceKobo;
      const lineWholesaleKobo = unitWholesaleKobo * BigInt(qty);

      const prevSup = syncedSuppliers.get(supplierVendor.id);
      if (prevSup) {
        prevSup.totalQty += qty;
        prevSup.wholesaleSubtotalKobo += lineWholesaleKobo;
        prevSup.items.push({
          productId: supplierProduct.id,
          productNameSnap: supplierProduct.name,
          quantity: qty,
          unitPriceKobo: unitWholesaleKobo,
          lineTotalKobo: lineWholesaleKobo,
        });
      } else {
        syncedSuppliers.set(supplierVendor.id, {
          supplierVendorId: supplierVendor.id,
          supplierSlug: supplierVendor.slug,
          wholesaleSubtotalKobo: lineWholesaleKobo,
          totalQty: qty,
          items: [
            {
              productId: supplierProduct.id,
              productNameSnap: supplierProduct.name,
              quantity: qty,
              unitPriceKobo: unitWholesaleKobo,
              lineTotalKobo: lineWholesaleKobo,
            },
          ],
        });
      }
    }

    // Mirror the dropship order & exact per-supplier wholesale settlement onto each upstream Supplier's ledger
    if (orderMeta && syncedSuppliers.size > 0) {
      const supplierCount = BigInt(syncedSuppliers.size);
      const totalShippingKobo = orderMeta.shippingFeeKobo ?? 0n;
      const perSupplierShippingKobo = totalShippingKobo / supplierCount;
      const perResellerShare = orderMeta.resellerShareKobo / supplierCount;
      const perPlatformFee = orderMeta.platformFeeKobo / supplierCount;

      for (const sup of syncedSuppliers.values()) {
        const linkedShortCode = `DS-${orderMeta.shortCode}`;
        const existingLinked = await prisma.order.findFirst({
          where: {
            vendorId: sup.supplierVendorId,
            shortCode: linkedShortCode,
          },
        });

        const supplierTotalSettlementKobo =
          sup.wholesaleSubtotalKobo + perSupplierShippingKobo;
        const nextStatus =
          orderMeta.status === "PAID"
            ? "PAID"
            : orderMeta.status === "EXPIRED"
            ? "EXPIRED"
            : "PENDING_PAYMENT";
        const nextSplitStatus =
          orderMeta.status === "PAID" ? "SETTLED" : "PENDING";

        if (existingLinked) {
          await prisma.order.update({
            where: { id: existingLinked.id },
            data: {
              status: nextStatus as any,
              subtotalKobo: sup.wholesaleSubtotalKobo,
              shippingFeeKobo: perSupplierShippingKobo,
              totalAmountKobo: supplierTotalSettlementKobo,
              amountPaidKobo:
                orderMeta.status === "PAID"
                  ? supplierTotalSettlementKobo
                  : existingLinked.amountPaidKobo,
              paidAt: orderMeta.status === "PAID" ? new Date() : existingLinked.paidAt,
              supplierShareKobo: supplierTotalSettlementKobo,
              resellerShareKobo: perResellerShare,
              platformFeeKobo: perPlatformFee,
              splitSettlementStatus: nextSplitStatus,
            },
          });
        } else {
          const supplierCustomer = await prisma.customer.upsert({
            where: {
              vendorId_whatsappPhone: {
                vendorId: sup.supplierVendorId,
                whatsappPhone: orderMeta.customerPhone,
              },
            },
            update: {
              name: `${orderMeta.customerName} (via ${orderMeta.resellerBusinessName || "Reseller"})`,
            },
            create: {
              vendorId: sup.supplierVendorId,
              whatsappPhone: orderMeta.customerPhone,
              name: `${orderMeta.customerName} (via ${orderMeta.resellerBusinessName || "Reseller"})`,
            },
          });
          await prisma.order.create({
            data: {
              vendorId: sup.supplierVendorId,
              customerId: supplierCustomer.id,
              shortCode: linkedShortCode,
              subtotalKobo: sup.wholesaleSubtotalKobo,
              shippingFeeKobo: perSupplierShippingKobo,
              discountAmountKobo: 0n,
              totalAmountKobo: supplierTotalSettlementKobo,
              amountPaidKobo:
                orderMeta.status === "PAID" ? supplierTotalSettlementKobo : 0n,
              status: nextStatus as any,
              channel: "WEB_STOREFRONT" as any,
              deliveryAddress: orderMeta.deliveryAddress,
              isDropship: true,
              supplierShareKobo: supplierTotalSettlementKobo,
              resellerShareKobo: perResellerShare,
              platformFeeKobo: perPlatformFee,
              splitSettlementStatus: nextSplitStatus,
              paidAt: orderMeta.status === "PAID" ? new Date() : null,
              items: {
                create: sup.items,
              },
            },
          });
        }

        // Send a real-time VendorNotification to the supplier so fulfillment appears immediately in their bell
        if (orderMeta.phase === "RESERVE" || orderMeta.phase === "PAID") {
          const notifKey = `dropship-${linkedShortCode}-${orderMeta.phase.toLowerCase()}`;
          const formattedShare = `₦${(Number(supplierTotalSettlementKobo) / 100).toLocaleString("en-NG")}`;
          await prisma.vendorNotification
            .upsert({
              where: {
                vendorId_notificationKey: {
                  vendorId: sup.supplierVendorId,
                  notificationKey: notifKey,
                },
              },
              create: {
                vendorId: sup.supplierVendorId,
                notificationKey: notifKey,
                title:
                  orderMeta.phase === "PAID"
                    ? `Dropship Order ${linkedShortCode} Paid & Ready to Ship`
                    : `New Dropship Order ${linkedShortCode} Reserved`,
                message:
                  orderMeta.phase === "PAID"
                    ? `${orderMeta.resellerBusinessName || "A reseller"} settled ${formattedShare} (${sup.totalQty} item(s)) for ${orderMeta.customerName}. Dispatch from your Orders tab to auto-update the reseller & buyer.`
                    : `${orderMeta.resellerBusinessName || "A reseller"} reserved ${sup.totalQty} mirrored item(s) (${formattedShare} wholesale + shipping). Awaiting buyer payment.`,
                category: "ORDERS",
                targetView: "orders",
                targetRef: linkedShortCode,
                linkText: "View Dropship Order",
                isRead: false,
                isDismissed: false,
              },
              update: {
                isRead: false,
                isDismissed: false,
              },
            })
            .catch(() => {});
        }
        tenantPool?.invalidateSlug(sup.supplierSlug);
      }
    }
  } catch (err) {
    console.warn("[TenantSync] Non-fatal mirrored stock/order sync error:", err);
  }
}

/**
 * When a Supplier dispatches or delivers a mirrored dropship fulfillment order (`DS-<shortCode>`),
 * automatically propagate the shipment status, rider phone, and dispatch timestamp back to the
 * Reseller's original order (`<shortCode>`) and alert the Reseller in real time.
 */
export async function propagateDropshipShipmentToReseller(
  supplierShortCode: string,
  update: {
    status: "OUT_FOR_DELIVERY" | "FULFILLED";
    riderPhone?: string;
    dispatchedAt?: Date;
  },
  tenantPool?: TenantEnginePool
): Promise<void> {
  try {
    const clean = supplierShortCode.trim().toUpperCase();
    if (!clean.startsWith("DS-")) return;
    const origShortCode = clean.slice(3);
    if (!origShortCode) return;

    const resellerOrder = await prisma.order.findFirst({
      where: {
        shortCode: { equals: origShortCode, mode: "insensitive" },
        isDropship: true,
      },
      include: {
        vendor: { select: { id: true, slug: true } },
      },
    });
    if (!resellerOrder) return;

    await prisma.order.update({
      where: { id: resellerOrder.id },
      data: {
        status: update.status as any,
        riderPhone: update.riderPhone ?? resellerOrder.riderPhone,
        dispatchedAt: update.dispatchedAt ?? new Date(),
      },
    });

    await prisma.vendorNotification
      .upsert({
        where: {
          vendorId_notificationKey: {
            vendorId: resellerOrder.vendorId,
            notificationKey: `dropship-ship-${origShortCode}-${update.status.toLowerCase()}`,
          },
        },
        create: {
          vendorId: resellerOrder.vendorId,
          notificationKey: `dropship-ship-${origShortCode}-${update.status.toLowerCase()}`,
          title:
            update.status === "FULFILLED"
              ? `Supplier Delivered Order ${origShortCode}`
              : `Supplier Dispatched Order ${origShortCode}`,
          message:
            update.status === "FULFILLED"
              ? `Your supplier marked mirrored order ${origShortCode} as delivered. Your net margin settlement is now eligible for release.`
              : `Your supplier dispatched mirrored order ${origShortCode}${update.riderPhone ? ` (Rider: ${update.riderPhone})` : ""}. Your storefront tracking page has been updated automatically.`,
          category: "ORDERS",
          targetView: "orders",
          targetRef: origShortCode,
          linkText: "Track Order",
          isRead: false,
          isDismissed: false,
        },
        update: {
          isRead: false,
          isDismissed: false,
        },
      })
      .catch(() => {});

    if (resellerOrder.vendor?.slug) {
      tenantPool?.invalidateSlug(resellerOrder.vendor.slug);
    }
  } catch (err) {
    console.warn("[TenantSync] Non-fatal dropship shipment propagation error:", err);
  }
}

export async function refreshMirroredProductsFromSuppliers(
  engine: CaterlogStage1Engine
): Promise<void> {
  try {
    const mirrored = engine.products.filter(
      (p) => p.customFields?.supplierSlug && p.customFields?.supplierSku
    );
    if (mirrored.length === 0) return;

    const supplierSlugs = Array.from(
      new Set(mirrored.map((p) => p.customFields!.supplierSlug!))
    );
    const supplierVendors = await prisma.vendor.findMany({
      where: { slug: { in: supplierSlugs } },
      include: { products: true, shippingZones: true },
    });
    const bySlug = new Map(supplierVendors.map((v) => [v.slug, v]));

    for (const p of mirrored) {
      const sv = bySlug.get(p.customFields!.supplierSlug!);
      if (!sv) continue;
      const targetSku = p.customFields!.supplierSku!.toUpperCase();
      const sp = sv.products.find((x) => x.skuCode.toUpperCase() === targetSku);
      if (!sp) continue;

      // Check whether the upstream supplier's 1-week subscription grace period has expired.
      // When expired: preserve the mirrored product (zero data loss) but pause live checkout
      // availability until the supplier reactivates, then auto-resume automatically.
      const svConfig =
        sv.storefrontConfig &&
        typeof sv.storefrontConfig === "object" &&
        !Array.isArray(sv.storefrontConfig)
          ? (sv.storefrontConfig as Record<string, unknown>)
          : undefined;
      const svExt =
        svConfig?.__vendorExtendedState &&
        typeof svConfig.__vendorExtendedState === "object" &&
        !Array.isArray(svConfig.__vendorExtendedState)
          ? (svConfig.__vendorExtendedState as Record<string, unknown>)
          : undefined;
      const svSub =
        svExt?.subscription &&
        typeof svExt.subscription === "object" &&
        !Array.isArray(svExt.subscription)
          ? (svExt.subscription as {
              gracePeriodExhausted?: boolean;
              status?: string;
              gracePeriodEndsAt?: string;
            })
          : undefined;
      const supplierGraceExpired =
        Boolean(svSub?.gracePeriodExhausted) ||
        (svSub?.status === "CANCELLED" &&
          Boolean(svSub?.gracePeriodEndsAt) &&
          Date.now() > new Date(svSub.gracePeriodEndsAt!).getTime());

      const cf =
        sp.customFields && typeof sp.customFields === "object" && !Array.isArray(sp.customFields)
          ? (sp.customFields as Record<string, string>)
          : {};
      let resolvedImg = sp.primaryImageUrl || "";
      if (!resolvedImg || resolvedImg.includes("/api/v1/media/")) {
        if (cf.galleryUrls) {
          try {
            const arr = JSON.parse(cf.galleryUrls);
            if (Array.isArray(arr) && typeof arr[0] === "string") {
              resolvedImg = arr[0];
            }
          } catch {}
        }
      }

      if (supplierGraceExpired) {
        p.stockTotal = 0;
        p.stockReserved = 0;
        p.customFields = {
          ...(p.customFields ?? {}),
          supplierPaused: "true",
          supplierPauseReason:
            "Upstream supplier subscription paused — auto-resumes upon reactivation",
        };
      } else {
        p.stockTotal = sp.stockTotal;
        p.stockReserved = sp.stockReserved;
        if (p.customFields?.supplierPaused) {
          const nextCf = { ...p.customFields };
          delete nextCf.supplierPaused;
          delete nextCf.supplierPauseReason;
          p.customFields = nextCf;
        }
      }

      if (resolvedImg) {
        p.primaryImageUrl = resolvedImg;
        p.customFields = {
          ...(p.customFields ?? {}),
          galleryUrls: JSON.stringify([resolvedImg]),
        };
      }
    }

    // Mirror upstream suppliers' active shipping zones onto the reseller's checkout coverage
    const supplierZones: import("../runtime-types.ts").RuntimeShippingZone[] = [];
    const seenZoneNames = new Set<string>();
    let nextCode = 1;
    for (const sv of supplierVendors) {
      const activeZones = (sv.shippingZones ?? []).filter((z) => z.isActive);
      for (const z of activeZones) {
        const key = z.name.trim().toLowerCase();
        if (!key || seenZoneNames.has(key)) continue;
        seenZoneNames.add(key);
        supplierZones.push({
          id: z.id,
          code: nextCode++,
          name: z.name,
          feeKobo: z.feeKobo,
          isActive: true,
        });
      }
    }
    if (supplierZones.length > 0) {
      // Replace/sync reseller checkout zones with the upstream supplier's live coverage
      engine.shippingZones = supplierZones;
    }
  } catch (err) {
    console.warn("[TenantSync] Non-fatal mirrored product refresh error:", err);
  }
}

export async function listDownstreamResellersForSupplier(
  supplierVendorId: string,
  supplierSlug: string
): Promise<import("../runtime-types.ts").RuntimeResellerMirror[]> {
  try {
    const mirrors = await prisma.resellerCatalogMirror.findMany({
      where: {
        OR: [
          { supplierId: supplierVendorId },
          { supplier: { vendorId: supplierVendorId } },
          { supplier: { slug: supplierSlug } },
        ],
      },
      include: {
        resellerVendor: true,
        supplier: true,
      },
      orderBy: { lastSyncedAt: "desc" },
      take: 200,
    });

    const byResellerId = new Map<
      string,
      import("../runtime-types.ts").RuntimeResellerMirror
    >();

    for (const m of mirrors) {
      byResellerId.set(m.resellerVendorId, {
        id: m.id,
        resellerVendorId: m.resellerVendorId,
        supplierId: m.supplierId,
        supplierSlug: m.resellerVendor?.slug || m.supplier?.slug || undefined,
        supplierName:
          m.resellerVendor?.businessName || m.supplier?.name || "Connected Reseller",
        mirroredProductSkus: Array.isArray(m.mirroredProductSkus)
          ? (m.mirroredProductSkus as string[])
          : [],
        defaultMarkupBps: m.defaultMarkupBps,
        status: m.status === "PAUSED" ? "PAUSED" : "ACTIVE",
        lastSyncedAt: m.lastSyncedAt,
      });
    }

    // Also detect resellers from mirrored Product rows (`customFields.supplierSlug === supplierSlug`)
    // so mirrors created prior to SupplierProfile auto-upsert still show up in real time.
    const otherProducts = await prisma.product.findMany({
      where: {
        vendorId: { not: supplierVendorId },
      },
      include: { vendor: true },
      take: 500,
    });

    for (const prod of otherProducts) {
      const cf =
        prod.customFields &&
        typeof prod.customFields === "object" &&
        !Array.isArray(prod.customFields)
          ? (prod.customFields as Record<string, string>)
          : {};
      if (!cf.supplierSlug || cf.supplierSlug.toLowerCase() !== supplierSlug.toLowerCase()) {
        continue;
      }
      const existing = byResellerId.get(prod.vendorId);
      const sku = cf.supplierSku || prod.skuCode;
      if (existing) {
        if (!existing.mirroredProductSkus.includes(sku)) {
          existing.mirroredProductSkus.push(sku);
        }
      } else {
        byResellerId.set(prod.vendorId, {
          id: `derived-${prod.vendorId}-${supplierVendorId}`,
          resellerVendorId: prod.vendorId,
          supplierId: supplierVendorId,
          supplierSlug: prod.vendor?.slug || undefined,
          supplierName: prod.vendor?.businessName || "Connected Reseller",
          mirroredProductSkus: [sku],
          defaultMarkupBps: 2000,
          status: "ACTIVE",
          lastSyncedAt: prod.updatedAt,
        });
      }
    }

    return Array.from(byResellerId.values());
  } catch (err) {
    console.warn("[TenantRegistry] Failed to load downstream resellers:", err);
    return [];
  }
}

/* -------------------------------------------------------------------------- */
/* Multi-Tenant LRU Engine Pool (Isolated Per-Vendor State for 100k Users)    */
/* -------------------------------------------------------------------------- */

export class TenantEnginePool {
  private readonly env: EnvLike;
  private readonly maxEntries: number;
  private readonly pool = new Map<
    string,
    { engine: CaterlogStage1Engine; lastAccessMs: number; lastSyncMs: number }
  >();
  private readonly inflightLoads = new Map<string, Promise<CaterlogStage1Engine>>();

  constructor(env: EnvLike = process.env, maxEntries = 200) {
    this.env = env;
    this.maxEntries = maxEntries;
  }

  public async getOrLoadBySlug(
    vendorSlug: string,
    forceRefreshSuppliers = false,
    fastWebhookMode = false
  ): Promise<CaterlogStage1Engine | null> {
    const cleanSlug = vendorSlug.trim().toLowerCase();
    if (!cleanSlug) return null;

    const cached = this.pool.get(cleanSlug);
    if (cached) {
      const nowMs = Date.now();
      cached.lastAccessMs = nowMs;
      if (!fastWebhookMode) {
        // Sync fresh PostgreSQL state at most once every 45s (or immediately on forceRefresh / write invalidation)
        // to keep serverless Lambdas fresh while preventing excessive Neon network transfer.
        if (forceRefreshSuppliers || nowMs - cached.lastSyncMs >= 45_000) {
          await cached.engine.syncFromDatabase().catch(() => {});
          cached.lastSyncMs = Date.now();
          await cached.engine.expireOverdueOrders().catch(() => {});
          await refreshMirroredProductsFromSuppliers(cached.engine);
        }
      }
      if (forceRefreshSuppliers && !fastWebhookMode) {
        const [liveSuppliers, downstreamResellers] = await Promise.all([
          listPublishedNetworkSuppliers(cached.engine.vendor.id),
          listDownstreamResellersForSupplier(
            cached.engine.vendor.id,
            cached.engine.vendor.slug
          ),
        ]);
        cached.engine.suppliers = liveSuppliers;
        if (cached.engine.vendor.role === "pro" || downstreamResellers.length > 0) {
          const downstreamIds = new Set(downstreamResellers.map((d) => d.resellerVendorId));
          cached.engine.resellerMirrors = [
            ...downstreamResellers,
            ...cached.engine.resellerMirrors.filter(
              (m) =>
                m.resellerVendorId === cached.engine.vendor.id &&
                !downstreamIds.has(m.resellerVendorId)
            ),
          ];
        }
      }
      return cached.engine;
    }

    const pending = this.inflightLoads.get(cleanSlug);
    if (pending) return pending;

    const loader = (async () => {
      const dbVendor = await prisma.vendor.findUnique({ where: { slug: cleanSlug } });
      if (!dbVendor) return null;

      const engine = new CaterlogStage1Engine(this.env);
      const store = new PrismaPersistenceStore(cleanSlug);
      await engine.attachPersistence(store, cleanSlug);

      // Always expire overdue pending orders & refresh mirrored stock; skip global directory scans in fast webhook mode
      await engine.expireOverdueOrders().catch(() => {});
      await refreshMirroredProductsFromSuppliers(engine);
      if (!fastWebhookMode) {
        const [liveSuppliers, downstreamResellers] = await Promise.all([
          listPublishedNetworkSuppliers(engine.vendor.id),
          listDownstreamResellersForSupplier(engine.vendor.id, engine.vendor.slug),
        ]);
        engine.suppliers = liveSuppliers;
        if (downstreamResellers.length > 0) {
          engine.resellerMirrors = [
            ...downstreamResellers,
            ...engine.resellerMirrors.filter(
              (m) => !downstreamResellers.some((d) => d.id === m.id)
            ),
          ];
        }
      }

      // Evict oldest tenant if pool is full
      if (this.pool.size >= this.maxEntries) {
        let oldestKey: string | null = null;
        let oldestTs = Infinity;
        for (const [k, v] of this.pool.entries()) {
          if (v.lastAccessMs < oldestTs) {
            oldestTs = v.lastAccessMs;
            oldestKey = k;
          }
        }
        if (oldestKey) {
          this.pool.delete(oldestKey);
        }
      }

      const loadedAt = Date.now();
      this.pool.set(cleanSlug, { engine, lastAccessMs: loadedAt, lastSyncMs: loadedAt });
      return engine;
    })();

    const wrapped = loader.then((res) => {
      this.inflightLoads.delete(cleanSlug);
      return res as CaterlogStage1Engine;
    });
    this.inflightLoads.set(cleanSlug, wrapped);
    return loader;
  }

  public invalidateSlug(vendorSlug: string): void {
    this.pool.delete(vendorSlug.trim().toLowerCase());
  }
}

export interface PublicStorefrontSearchResult {
  slug: string;
  businessName: string;
  role: string;
  verificationStatus: string;
  baseState: string;
  baseCity: string;
  productCount: number;
  vacationModeEnabled: boolean;
}

/**
 * Real-time public storefront directory search (strictly public fields only — never leaks
 * emails, phones, bank details, or internal IDs).
 */
export async function searchPublicStorefronts(
  query: string,
  limit = 8
): Promise<PublicStorefrontSearchResult[]> {
  try {
    const clean = query.trim().slice(0, 64);
    const safeLimit = Math.min(20, Math.max(1, limit));

    const vendors = await prisma.vendor.findMany({
      where: clean
        ? {
            OR: [
              { slug: { contains: clean, mode: "insensitive" } },
              { businessName: { contains: clean, mode: "insensitive" } },
              { baseCity: { contains: clean, mode: "insensitive" } },
              { baseState: { contains: clean, mode: "insensitive" } },
            ],
          }
        : undefined,
      select: {
        slug: true,
        businessName: true,
        role: true,
        verificationStatus: true,
        baseState: true,
        baseCity: true,
        storefrontConfig: true,
        _count: { select: { products: true } },
      },
      orderBy: [{ updatedAt: "desc" }],
      take: safeLimit,
    });

    return vendors
      .filter((v) => v.slug && v.businessName)
      .map((v) => {
        const sf =
          v.storefrontConfig &&
          typeof v.storefrontConfig === "object" &&
          !Array.isArray(v.storefrontConfig)
            ? (v.storefrontConfig as Record<string, unknown>)
            : {};
        return {
          slug: v.slug,
          businessName: v.businessName,
          role: v.role,
          verificationStatus: v.verificationStatus,
          baseState: v.baseState || "Lagos",
          baseCity: v.baseCity || "Ikeja",
          productCount: v._count?.products ?? 0,
          vacationModeEnabled: Boolean(sf.vacationModeEnabled),
        };
      });
  } catch (err) {
    console.warn("[StorefrontSearch] Non-fatal search error:", err);
    return [];
  }
}

/* -------------------------------------------------------------------------- */
/* PostgreSQL-Backed Omnichannel Cart Hold & Delete-Impact Service            */
/* (Serverless-safe across Vendor Storefront, All Resellers & WhatsApp/Social)*/
/* -------------------------------------------------------------------------- */

const CART_HOLD_TTL_MS = 10 * 60 * 1000; // 10-minute active shopping grace window
let cartHoldTableReady = false;

async function ensureActiveCartHoldTable(): Promise<void> {
  if (cartHoldTableReady) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "ActiveCartHold" (
        "id" UUID NOT NULL DEFAULT gen_random_uuid(),
        "sessionKey" TEXT NOT NULL,
        "channel" TEXT NOT NULL DEFAULT 'WEB_STOREFRONT',
        "storeVendorId" UUID NOT NULL,
        "storeVendorSlug" TEXT NOT NULL,
        "canonicalProductId" UUID NOT NULL,
        "productSku" TEXT NOT NULL,
        "variantKey" TEXT NOT NULL DEFAULT '',
        "quantity" INTEGER NOT NULL,
        "expiresAt" TIMESTAMP(3) NOT NULL,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT "ActiveCartHold_pkey" PRIMARY KEY ("id")
      );
    `);
    await prisma.$executeRawUnsafe(`
      CREATE UNIQUE INDEX IF NOT EXISTS "ActiveCartHold_sessionKey_canonicalProductId_variantKey_key"
        ON "ActiveCartHold" ("sessionKey", "canonicalProductId", "variantKey");
    `);
    await prisma.$executeRawUnsafe(`
      CREATE INDEX IF NOT EXISTS "ActiveCartHold_canonicalProductId_expiresAt_idx"
        ON "ActiveCartHold" ("canonicalProductId", "expiresAt");
    `);
    cartHoldTableReady = true;
  } catch (err) {
    console.warn("[CartHold] Table auto-init notice:", err);
  }
}

/**
 * Resolves each product's canonical Product.id (the upstream Supplier's Product.id for
 * mirrored reseller items, or the Vendor's own Product.id for direct items) so Vendor,
 * all Resellers, and WhatsApp/Socials lock the exact same shared inventory pool.
 */
export async function resolveCanonicalProductIdMap(
  products: Array<{
    id: string;
    skuCode: string;
    customFields?: Record<string, string>;
  }>
): Promise<Map<string, string>> {
  const byProductId = new Map<string, string>();
  const mirrored = products.filter(
    (p) => p.customFields?.supplierSlug && p.customFields?.supplierSku
  );
  for (const p of products) {
    byProductId.set(p.id, p.id);
  }
  if (mirrored.length === 0) return byProductId;

  try {
    const supplierSlugs = Array.from(
      new Set(mirrored.map((p) => p.customFields!.supplierSlug!))
    );
    const suppliers = await prisma.vendor.findMany({
      where: { slug: { in: supplierSlugs } },
      select: {
        slug: true,
        products: { select: { id: true, skuCode: true } },
      },
    });
    const bySlug = new Map(suppliers.map((s) => [s.slug, s.products]));
    for (const p of mirrored) {
      const spList = bySlug.get(p.customFields!.supplierSlug!);
      const targetSku = p.customFields!.supplierSku!.toUpperCase();
      const matched = spList?.find((sp) => sp.skuCode.toUpperCase() === targetSku);
      if (matched) {
        byProductId.set(p.id, matched.id);
      }
    }
  } catch (err) {
    console.warn("[CartHold] Non-fatal canonical lookup error:", err);
  }
  return byProductId;
}

export async function getHeldQuantitiesByOtherSessionsDb(
  canonicalProductIds: string[],
  excludeSessionKey?: string
): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (canonicalProductIds.length === 0) return map;
  try {
    await ensureActiveCartHoldTable();
    const now = new Date();
    const holds = await prisma.activeCartHold.findMany({
      where: {
        canonicalProductId: { in: canonicalProductIds },
        expiresAt: { gt: now },
        ...(excludeSessionKey ? { NOT: { sessionKey: excludeSessionKey } } : {}),
      },
      select: { canonicalProductId: true, quantity: true },
    });
    for (const h of holds) {
      map.set(h.canonicalProductId, (map.get(h.canonicalProductId) ?? 0) + h.quantity);
    }
  } catch (err) {
    console.warn("[CartHold] Non-fatal hold read error:", err);
  }
  return map;
}

export async function syncShopperCartHoldsDb(params: {
  engine: CaterlogStage1Engine;
  sessionKey: string;
  channel: "WEB_STOREFRONT" | "WHATSAPP" | "INSTAGRAM" | "FACEBOOK";
  items: Array<{ productSku: string; quantity: number; variantKey?: string }>;
}): Promise<{
  removedSkus: string[];
  adjustedItems: Array<{ productSku: string; allowedQuantity: number; reason?: string }>;
  stockMap: Record<string, { stockAvailable: number; stockTotal: number; stockReserved: number }>;
}> {
  const { engine, sessionKey, channel, items } = params;
  const cleanSession = sessionKey.trim().slice(0, 96);
  const removedSkus: string[] = [];
  const adjustedItems: Array<{ productSku: string; allowedQuantity: number; reason?: string }> = [];
  const stockMap: Record<string, { stockAvailable: number; stockTotal: number; stockReserved: number }> = {};

  try {
    await ensureActiveCartHoldTable();
    const now = new Date();
    // Prune expired holds across all channels
    await prisma.activeCartHold.deleteMany({ where: { expiresAt: { lte: now } } });

    const canonicalMap = await resolveCanonicalProductIdMap(engine.products);
    const allCanonicalIds = Array.from(new Set(canonicalMap.values()));
    const otherHolds = await getHeldQuantitiesByOtherSessionsDb(allCanonicalIds, cleanSession);

    // Clear previous holds for this session on this storefront before writing current cart
    await prisma.activeCartHold.deleteMany({
      where: {
        sessionKey: cleanSession,
        storeVendorId: engine.vendor.id,
      },
    });

    const expiresAt = new Date(Date.now() + CART_HOLD_TTL_MS);

    for (const raw of items) {
      const sku = (raw.productSku || "").trim().toUpperCase();
      const qty = Math.max(0, Math.round(Number(raw.quantity) || 0));
      const variantKey = (raw.variantKey || "").trim();
      if (!sku || qty <= 0) continue;

      const prod = engine.products.find((p) => p.skuCode.toUpperCase() === sku);
      if (!prod) {
        removedSkus.push(sku);
        continue;
      }

      const canonicalId = canonicalMap.get(prod.id) ?? prod.id;
      const rawAvail = Math.max(0, prod.stockTotal - prod.stockReserved);
      const heldByOthers = otherHolds.get(canonicalId) ?? 0;
      const effectiveAvail = Math.max(0, rawAvail - heldByOthers);

      if (effectiveAvail <= 0) {
        removedSkus.push(sku);
        adjustedItems.push({
          productSku: sku,
          allowedQuantity: 0,
          reason: `"${prod.name}" is currently out of stock or held in another shopper's cart.`,
        });
        continue;
      }

      const allowed = Math.min(qty, effectiveAvail);
      if (allowed < qty) {
        adjustedItems.push({
          productSku: sku,
          allowedQuantity: allowed,
          reason: `Only ${allowed} unit(s) of "${prod.name}" are currently available.`,
        });
      }

      await prisma.activeCartHold.upsert({
        where: {
          sessionKey_canonicalProductId_variantKey: {
            sessionKey: cleanSession,
            canonicalProductId: canonicalId,
            variantKey,
          },
        },
        update: {
          quantity: allowed,
          expiresAt,
          channel,
          storeVendorId: engine.vendor.id,
          storeVendorSlug: engine.vendor.slug,
          productSku: prod.skuCode,
        },
        create: {
          sessionKey: cleanSession,
          channel,
          storeVendorId: engine.vendor.id,
          storeVendorSlug: engine.vendor.slug,
          canonicalProductId: canonicalId,
          productSku: prod.skuCode,
          variantKey,
          quantity: allowed,
          expiresAt,
        },
      });
    }

    for (const p of engine.products) {
      const cid = canonicalMap.get(p.id) ?? p.id;
      const heldByOthers = otherHolds.get(cid) ?? 0;
      stockMap[p.id] = {
        stockAvailable: Math.max(0, p.stockTotal - p.stockReserved - heldByOthers),
        stockTotal: p.stockTotal,
        stockReserved: p.stockReserved,
      };
    }
  } catch (err) {
    console.warn("[CartHold] Non-fatal sync error:", err);
  }

  return { removedSkus, adjustedItems, stockMap };
}

export async function releaseShopperCartHoldsDb(
  sessionKey: string,
  storeVendorId?: string
): Promise<void> {
  if (!sessionKey?.trim()) return;
  try {
    await ensureActiveCartHoldTable();
    await prisma.activeCartHold.deleteMany({
      where: {
        sessionKey: sessionKey.trim().slice(0, 96),
        ...(storeVendorId ? { storeVendorId } : {}),
      },
    });
  } catch (err) {
    console.warn("[CartHold] Non-fatal release error:", err);
  }
}

export async function getActiveCartImpactForProductDb(
  vendorId: string,
  vendorSlug: string,
  skuCode: string,
  engine?: CaterlogStage1Engine
): Promise<{ activeCartCount: number; totalUnitsHeld: number }> {
  const cleanSku = skuCode.trim().toUpperCase();
  const sessions = new Set<string>();
  let totalUnitsHeld = 0;

  try {
    await ensureActiveCartHoldTable();
    const now = new Date();
    const dbProd = await prisma.product.findFirst({
      where: { vendorId, skuCode: { equals: cleanSku, mode: "insensitive" } },
      select: { id: true },
    });
    if (dbProd) {
      const holds = await prisma.activeCartHold.findMany({
        where: {
          canonicalProductId: dbProd.id,
          expiresAt: { gt: now },
        },
        select: { sessionKey: true, quantity: true },
      });
      for (const h of holds) {
        sessions.add(h.sessionKey);
        totalUnitsHeld += h.quantity;
      }
    }
  } catch (err) {
    console.warn("[CartHold] Non-fatal cart impact query error:", err);
  }

  // Also include any in-memory social buyer sessions on this engine
  if (engine) {
    for (const bs of engine.buyerSessions.values()) {
      const matchedItem = bs.cart?.find(
        (c) => (c.productSku || "").toUpperCase() === cleanSku
      );
      if (matchedItem && !sessions.has(`wa:${bs.buyerPhone}`)) {
        sessions.add(`wa:${bs.buyerPhone}`);
        totalUnitsHeld += Math.max(1, matchedItem.quantity || 1);
      }
    }
  }

  return {
    activeCartCount: sessions.size,
    totalUnitsHeld,
  };
}

export async function purgeCartHoldsAndMirrorsForDeletedProduct(
  vendorSlug: string,
  skuCode: string,
  tenantPool?: TenantEnginePool
): Promise<number> {
  const cleanSlug = vendorSlug.trim().toLowerCase();
  const cleanSku = skuCode.trim().toUpperCase();
  let purged = 0;

  try {
    await ensureActiveCartHoldTable();
    const ownerVendor = await prisma.vendor.findUnique({
      where: { slug: cleanSlug },
      select: { id: true },
    });
    if (ownerVendor) {
      const deletedHolds = await prisma.activeCartHold.deleteMany({
        where: {
          OR: [
            { storeVendorId: ownerVendor.id, productSku: { equals: cleanSku, mode: "insensitive" } },
            { productSku: { equals: cleanSku, mode: "insensitive" }, storeVendorSlug: cleanSlug },
          ],
        },
      });
      purged += deletedHolds.count;
    }

    // Remove mirrored copies on downstream resellers in PostgreSQL + their cart holds
    const allMirrored = await prisma.product.findMany({
      where: { NOT: { vendor: { slug: cleanSlug } } },
      include: { vendor: { select: { slug: true } } },
    });
    for (const mp of allMirrored) {
      const cf =
        mp.customFields && typeof mp.customFields === "object" && !Array.isArray(mp.customFields)
          ? (mp.customFields as Record<string, string>)
          : {};
      if (
        (cf.supplierSlug || "").toLowerCase() === cleanSlug &&
        (cf.supplierSku || "").toUpperCase() === cleanSku
      ) {
        await prisma.activeCartHold.deleteMany({
          where: { canonicalProductId: mp.id },
        }).catch(() => {});
        await prisma.product.delete({ where: { id: mp.id } }).catch(() => {});
        if (mp.vendor?.slug) tenantPool?.invalidateSlug(mp.vendor.slug);
        purged += 1;
      }
    }
  } catch (err) {
    console.warn("[DeleteGuard] Non-fatal mirror/hold cleanup error:", err);
  }

  return purged;
}
