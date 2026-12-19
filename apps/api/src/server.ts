import http from "node:http";
import { existsSync } from "node:fs";
import { URL } from "node:url";
import {
  formatNaira,
  nairaToKobo,
  parseVendorWhatsAppCommand,
} from "@caterlog/commerce-core";
import { isTerritoryDeliverable } from "@caterlog/shared";
import { prisma } from "@caterlog/database";
import { CaterlogStage1Engine } from "./runtime-engine.ts";
import { captureServerError, logAuditEvent } from "./telemetry.ts";
import {
  checkPlatformBlacklist,
  computeDynamicTierPricing,
  getLiveVendorNotifications,
  getPlatformSettings,
  getVendorAdminFlags,
  hashKycIdentity,
  isWhatsappPhoneBlocked,
  markVendorWhatsappTokenExpiredDb,
  recordSubscriptionInvoiceDb,
  saveKycDocumentUrlsDb,
  syncResellerProductListingsDb,
  touchVendorWebhookHealthDb,
} from "./admin-controls.ts";
import type { StaffPermissionKey, VendorSession } from "./runtime-types.ts";
import { createEngineFromEnv } from "./bootstrap.ts";
import { renderDynamicProductOgSvg } from "./og-card.ts";
import { mediaStore } from "./media/media-store.ts";
import { createDefaultSocialPluginRegistry } from "@caterlog/integrations";
import {
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
  checkAuthRateLimit,
  confirmPasswordReset,
  confirmSignupEmailVerification,
  findVendorSlugByOrderShortCode,
  findVendorSlugByWhatsApp,
  getActiveCartImpactForProductDb,
  getHeldQuantitiesByOtherSessionsDb,
  listPublishedNetworkSuppliers,
  lockSessionToStandby,
  loginUserWithPassword,
  propagateSupplierProductUpdateToResellers,
  purgeCartHoldsAndMirrorsForDeletedProduct,
  refreshMirroredProductsFromSuppliers,
  registerUserWithVendor,
  releaseShopperCartHoldsDb,
  requestPasswordResetCode,
  requestSignupEmailVerification,
  resolveAuthenticatedSession,
  resolveCanonicalProductIdMap,
  revokeAuthSession,
  searchPublicStorefronts,
  syncMirroredOrderStockWithSupplier,
  propagateDropshipShipmentToReseller,
  syncShopperCartHoldsDb,
  TenantEnginePool,
  unlockStandbySession,
  getSecurityPinStatus,
  createSecurityPin,
  deactivateSecurityPin,
  activateSecurityPin,
  changeSecurityPin,
  requestSecurityPinResetOtp,
  verifySecurityPinResetChannel,
  confirmSecurityPinReset,
  verifyVendorSecurityPin,
} from "./auth/production-auth.ts";
import {
  buildAppointmentIcsCalendarDb,
  cancelPublicAppointmentDb,
  checkPublicAppointmentRateLimit,
  createServiceAppointmentDb,
  deleteVendorDateOverrideDb,
  deleteVendorServiceDb,
  getPublicAppointmentByCode,
  getPublicStorefrontScheduler,
  getVendorSchedulerBundleDb,
  listCustomerAppointmentsDb,
  payPublicAppointmentDepositDb,
  requestPublicCustomerAppointmentOtp,
  reschedulePublicAppointmentDb,
  saveVendorAvailabilityDb,
  updateVendorAppointmentDb,
  upsertVendorDateOverrideDb,
  upsertVendorServiceDb,
  verifyPublicCustomerAppointmentOtp,
} from "./appointments-service.ts";
import {
  getVendorMarketingState,
  addMarketingSubscriber,
  removeMarketingSubscriber,
  sendMarketingBroadcast,
  upsertLeadCaptureForm,
  deleteLeadCaptureForm,
  getPublicLeadCaptureForm,
  submitPublicLeadCaptureForm,
  updateLeadSubmissionStatus,
  saveBarAndPopupConfig,
  createCampaignLink,
  deleteCampaignLink,
  recordPublicCampaignHit,
  recordCampaignOrderConversion,
  computeMarketingCartDiscountKobo,
  saveUpsellOffer,
  deleteUpsellOffer,
  saveProductCombo,
  deleteProductCombo,
  saveAutoQuantityDiscount,
  deleteAutoQuantityDiscount,
  resolveActiveStorefrontBannerAndPopup,
  upsertMarketingBanner,
  deleteMarketingBanner,
  upsertMarketingPopup,
  deleteMarketingPopup,
  toggleMarketingItemActive,
  getVendorCategories,
  upsertVendorCategory,
  deleteVendorCategory,
  type LeadPipelineStatus,
} from "./marketing-crm.ts";
import {
  checkNeonAuthStatus,
  checkNeonPostgresPool,
  downloadObjectFromNeonBucket,
  getNeonBucketPresignedUrl,
  invokeNeonFunction,
  resolveNeonFunctionUrl,
  sealNeonLiveQuery,
  uploadObjectToNeonBucket,
  verifyNeonAuthToken,
} from "./neon/services.ts";

// Load environment file cleanly:
// - Explicit `ENV_FILE` always wins
// - Development defaults to `.env.local` (isolated local PostgreSQL) when present
// - Production (`NODE_ENV=production`) uses `.env` / platform env vars
const isProductionEnv = process.env.NODE_ENV === "production";
const envFile =
  process.env.ENV_FILE ||
  (!isProductionEnv && existsSync(".env.local") ? ".env.local" : ".env");
if (existsSync(envFile) && typeof process.loadEnvFile === "function") {
  try {
    process.loadEnvFile(envFile);
  } catch (err) {
    console.warn(`Could not load ${envFile}:`, err);
  }
}
if (process.env.DATABASE_URL) {
  try {
    const dbParsed = new URL(process.env.DATABASE_URL);
    const isNeon = /neon\.tech/i.test(dbParsed.hostname);
    console.log(
      `[Caterlog API] env=${envFile} · target=${isNeon ? "PRODUCTION (Neon)" : "LOCAL DEV"} · db=${dbParsed.hostname}:${dbParsed.port || "5432"}${dbParsed.pathname}`
    );
  } catch {
    // ignore malformed URL; check-env / Prisma will report it
  }
}

export class HttpError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

export function getSessionToken(req: http.IncomingMessage): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.toLowerCase().startsWith("bearer ")) {
    return authHeader.slice(7).trim();
  }
  const cookieHeader = req.headers.cookie;
  if (cookieHeader) {
    const match = cookieHeader.match(/caterlog_session=([^;]+)/);
    if (match) return match[1].trim();
  }
  return null;
}

export function requireVendorSession(
  engine: CaterlogStage1Engine,
  req: http.IncomingMessage,
  requiredPermission?: StaffPermissionKey,
  actionLabel?: string,
): VendorSession {
  const token = getSessionToken(req);
  if (!token) {
    throw new HttpError(
      401,
      "Authentication required. Please sign in to access vendor operations.",
    );
  }
  const session = engine.authenticateVendorSession(token);
  if (!session) {
    throw new HttpError(
      401,
      "Invalid or expired session. Please sign in again.",
    );
  }
  if (requiredPermission) {
    checkSessionPermission(session, requiredPermission, actionLabel);
  }
  return session;
}

function checkSessionPermission(
  session: Pick<VendorSession, "staffRole" | "isOwner" | "permissions">,
  permission: StaffPermissionKey,
  actionLabel = "this operation",
): void {
  if (session.isOwner) return;
  if (permission === "ownerOnly") {
    throw new HttpError(
      403,
      `Access denied (${session.staffRole}): Only the Store Owner can perform ${actionLabel}.`,
    );
  }
  if (!session.permissions[permission]) {
    throw new HttpError(
      403,
      `Access denied (${session.staffRole}): Your staff role does not have "${permission}" permission to perform ${actionLabel}.`,
    );
  }
}

/**
 * RBAC Auth Middleware:
 * When a request carries a staff session token (`Authorization: Bearer <token>` or `caterlog_session`)
 * or an explicit staff identity header (`x-caterlog-staff-email`), verifies the staff member is active
 * and enforces the required role-based permission (`canManageOrders`, `canManageInventory`, etc.).
 */
export function enforceStaffPermission(
  engine: CaterlogStage1Engine,
  req: http.IncomingMessage,
  permission: StaffPermissionKey,
  actionLabel = "this operation",
): VendorSession | null {
  const token = getSessionToken(req);
  if (token) {
    const session = engine.authenticateVendorSession(token);
    if (!session) {
      throw new HttpError(
        401,
        "Invalid, expired, or suspended staff session. Please sign in again.",
      );
    }
    checkSessionPermission(session, permission, actionLabel);
    return session;
  }

  const staffEmailHeader = req.headers["x-caterlog-staff-email"];
  const staffEmail = Array.isArray(staffEmailHeader)
    ? staffEmailHeader[0]
    : staffEmailHeader;
  if (staffEmail && staffEmail.trim()) {
    const cleanEmail = staffEmail.trim().toLowerCase();
    const member = engine.teamMembers.find(
      (m) =>
        m.email.toLowerCase() === cleanEmail ||
        m.id.toLowerCase() === cleanEmail,
    );
    if (!member) {
      throw new HttpError(401, `Unknown staff member "${staffEmail}".`);
    }
    if (member.status === "Suspended") {
      throw new HttpError(
        403,
        `Staff account "${member.email}" has been suspended.`,
      );
    }
    const isOwner = member.role === "Owner";
    checkSessionPermission(
      {
        staffRole: member.role,
        isOwner,
        permissions: {
          canManageOrders: isOwner ? true : member.canManageOrders,
          canManageInventory: isOwner ? true : member.canManageInventory,
          canViewPayouts: isOwner ? true : member.canViewPayouts,
          canProcessRefunds: isOwner ? true : member.canProcessRefunds,
          canOverrideCopilot: isOwner ? true : member.canOverrideCopilot,
        },
      },
      permission,
      actionLabel,
    );
  }

  return null;
}

function resolveRouteRbacPermission(
  method: string | undefined,
  path: string,
): { permission: StaffPermissionKey; label: string } | null {
  const m = (method || "GET").toUpperCase();
  if (
    m === "GET" &&
    (path === "/api/v1/vendor/state" ||
      path === "/api/v1/vendor/analytics" ||
      path.startsWith("/api/v1/vendor/network/suppliers") ||
      path === "/api/v1/vendor/market-boost/pricing")
  ) {
    return null;
  }
  if (
    path === "/api/v1/vendor/sync" ||
    path === "/api/v1/vendor/notifications/sync"
  ) {
    return null;
  }

  // 1. Owner-Only Administration (Team management, Bank linking, Withdrawals, Secure Settings, Subscriptions)
  if (
    path.startsWith("/api/v1/vendor/team") ||
    path.startsWith("/api/v1/vendor/bank") ||
    path === "/api/v1/vendor/withdraw" ||
    path === "/api/v1/vendor/settings/secure" ||
    path.startsWith("/api/v1/vendor/subscription") ||
    path.startsWith("/api/v1/vendor/kyc") ||
    path.startsWith("/api/v1/vendor/trust-tier")
  ) {
    return {
      permission: "ownerOnly",
      label: "Store Owner administration & payout security",
    };
  }

  // 2. Customer Refunds (canProcessRefunds)
  if (path.startsWith("/api/v1/vendor/orders/") && path.endsWith("/refund")) {
    return {
      permission: "canProcessRefunds",
      label: "instant customer refund",
    };
  }

  // 3. Order Fulfillment & Dispatch (canManageOrders)
  if (
    path.startsWith("/api/v1/vendor/orders/") ||
    path.startsWith("/api/v1/vendor/shipping-zones")
  ) {
    return {
      permission: "canManageOrders",
      label: "order fulfillment & dispatch",
    };
  }

  // 4. Catalog, Inventory, Discounts, Storefront & Wholesale Mirroring (canManageInventory)
  if (
    path.startsWith("/api/v1/vendor/products") ||
    path.startsWith("/api/v1/vendor/discounts") ||
    path.startsWith("/api/v1/vendor/market-boost") ||
    path.startsWith("/api/v1/vendor/network/mirror") ||
    (path.startsWith("/api/v1/vendor/storefront") && m !== "GET")
  ) {
    return {
      permission: "canManageInventory",
      label: "catalog & inventory management",
    };
  }

  // 5. Payouts, Payment Links & Split Rules (canViewPayouts)
  if (
    path.startsWith("/api/v1/vendor/payment-links") ||
    path.startsWith("/api/v1/vendor/split-rules")
  ) {
    return {
      permission: "canViewPayouts",
      label: "payment links & settlement split configuration",
    };
  }

  // 6. Co-Pilot & General Settings (canOverrideCopilot)
  if (path === "/api/v1/vendor/settings") {
    return {
      permission: "canOverrideCopilot",
      label: "WhatsApp Co-Pilot & store settings",
    };
  }

  return null;
}

export function createCaterlogApiServer(
  defaultEngine = new CaterlogStage1Engine(),
) {
  const sseClients = new Set<http.ServerResponse>();
  const tenantPool = new TenantEnginePool(process.env);

  // Broadcast live state updates over Server-Sent Events (SSE) to connected Web Dashboards
  defaultEngine.eventBus.on("*", () => {
    const payload = `data: ${JSON.stringify(
      defaultEngine.serializeState(),
      (_k, v) => (typeof v === "bigint" ? v.toString() : v),
    )}\n\n`;
    for (const res of sseClients) {
      res.write(payload);
    }
  });

  const server = http.createServer(async (req, res) => {
    // Enable CORS for Web Dashboard & public Storefront
    applyCorsHeaders(req, res);

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const url = new URL(
      req.url ?? "/",
      `http://${req.headers.host ?? "localhost"}`,
    );
    const path = url.pathname.replace(/\/{2,}/g, "/").replace(/\/+$/, "") || "/";
    let engine = defaultEngine;
    const isSecureRequest =
      req.headers["x-forwarded-proto"] === "https" ||
      process.env.NODE_ENV === "production";

    // Strict Defense-in-Depth Security Headers (Anti-XSS, Clickjacking, Sniffing & Cache Leakage)
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()",
    );
    if (isSecureRequest) {
      res.setHeader(
        "Strict-Transport-Security",
        "max-age=63072000; includeSubDomains; preload",
      );
    }
    if (
      path.startsWith("/api/v1/auth/") ||
      path.startsWith("/api/v1/vendor/")
    ) {
      res.setHeader(
        "Cache-Control",
        "no-store, no-cache, must-revalidate, private",
      );
      res.setHeader("Pragma", "no-cache");
    }
    const clientIp =
      (Array.isArray(req.headers["x-forwarded-for"])
        ? req.headers["x-forwarded-for"][0]
        : req.headers["x-forwarded-for"]?.split(",")[0]?.trim()) ||
      req.socket.remoteAddress ||
      "unknown";

    try {
      // Multi-Tenant Per-Request Resolution (Production 100k-User Isolation)
      const isDatabaseMode = defaultEngine.getDataMode() === "database";
      const isPublicRoute =
        path === "/" ||
        path === "/dashboard" ||
        path === "/health" ||
        path.startsWith("/api/v1/auth/") ||
        path.startsWith("/api/v1/public/") ||
        path.startsWith("/api/v1/cron/") ||
        path.startsWith("/api/v1/webhooks/") ||
        path === "/webhooks/whatsapp" ||
        path === "/webhooks/whatsapp/" ||
        path === "/webhooks/monnify" ||
        path === "/webhooks/telegram" ||
        path.startsWith("/api/v1/media/") ||
        path.startsWith("/api/v1/integrations/status") ||
        path.startsWith("/api/v1/neon/");

      // Global Super Admin Maintenance Mode Kill-Switch (`PlatformSetting` id="default", cached 45s)
      const isMaintenanceExempt =
        path === "/health" ||
        path.startsWith("/api/v1/cron/") ||
        path.startsWith("/webhooks/") ||
        path.startsWith("/api/v1/webhooks/");
      if (isDatabaseMode && !isMaintenanceExempt) {
        const platformSettings = await getPlatformSettings();
        if (platformSettings.maintenanceMode) {
          return sendJson(res, 503, {
            maintenanceMode: true,
            code: "MAINTENANCE_MODE",
            error:
              "Caterlog is currently undergoing scheduled maintenance. Please check back shortly.",
          });
        }
      }

      // Resolve tenant by authenticated Bearer/Cookie session in PostgreSQL
      const requestToken = getSessionToken(req);
      let authenticatedTenant: Awaited<
        ReturnType<typeof resolveAuthenticatedSession>
      > = null;
      if (isDatabaseMode && requestToken) {
        const shouldTouchActivity =
          path !== "/api/v1/auth/me" &&
          path !== "/api/v1/auth/standby/lock" &&
          path !== "/api/v1/vendor/notifications/live" &&
          path !== "/api/v1/events";
        authenticatedTenant = await resolveAuthenticatedSession(requestToken, {
          touchActivity: shouldTouchActivity,
        });
        if (authenticatedTenant) {
          const tenantEngine = await tenantPool.getOrLoadBySlug(
            authenticatedTenant.vendorSlug,
            path === "/api/v1/vendor/state" &&
              (url.searchParams.get("refresh") === "true" ||
                url.searchParams.get("sync") === "true"),
          );
          if (tenantEngine) {
            engine = tenantEngine;
          }
        }
      }

      // Strict Session Gate: block unauthenticated access to protected vendor routes in database mode
      if (isDatabaseMode && !isPublicRoute && !authenticatedTenant) {
        const legacySession = requestToken
          ? defaultEngine.authenticateVendorSession(requestToken)
          : null;
        if (!legacySession) {
          throw new HttpError(
            401,
            "Authentication required. Please sign in to access your store.",
          );
        }
      }

      // Bank-Grade Standby Lock Gate: block all protected business API routes while in Standby Lock
      if (
        isDatabaseMode &&
        !isPublicRoute &&
        authenticatedTenant?.standbyLocked
      ) {
        return sendJson(res, 423, {
          error:
            "Session is in standby lock mode due to inactivity. Enter your 6-digit security passcode to regain access.",
          code: "SESSION_STANDBY_LOCKED",
          standbyExpiresAt: authenticatedTenant.standbyExpiresAt,
          hasSecurityPin: authenticatedTenant.hasSecurityPin,
        });
      }
      // 0. Redirect the API root to the Next.js Vendor Dashboard
      if (req.method === "GET" && (path === "/" || path === "/dashboard")) {
        const dashboardUrl =
          process.env.DASHBOARD_URL ?? "http://localhost:3000";
        res.writeHead(302, { Location: dashboardUrl });
        res.end();
        return;
      }

      // 1. Health Check
      if (req.method === "GET" && path === "/health") {
        return sendJson(res, 200, {
          status: "ok",
          stage: "Stage 1 — Chat Commerce Core",
          dataMode: engine.getDataMode(),
          jobs: engine.getJobScheduler()?.getStatus() ?? {
            mode: "off",
            running: false,
            queue: null,
            pending: null,
          },
          persistenceErrors: engine.getPersistenceErrors(),
          integrations: {
            monnify: engine.monnify.getMode(),
            whatsapp: engine.whatsapp.getMode(),
            catalog: engine.catalog.getMode(),
          },
        });
      }

      // 1b-pricing. Dynamic Platform Pricing (`GET /api/v1/public/pricing` from PlatformSetting)
      if (req.method === "GET" && path === "/api/v1/public/pricing") {
        const settings = await getPlatformSettings();
        return sendJson(res, 200, {
          ngnUsdtRate: settings.ngnUsdtRate,
          fxBufferPercent: settings.fxBufferPercent,
          platformFeeBps: settings.platformFeeBps,
          tiers: {
            RESELLER: computeDynamicTierPricing("RESELLER", "MONTHLY", settings),
            STARTER: computeDynamicTierPricing("STARTER", "MONTHLY", settings),
            GROWTH: computeDynamicTierPricing("GROWTH", "MONTHLY", settings),
            PRO: computeDynamicTierPricing("PRO", "MONTHLY", settings),
          },
        });
      }

      // 1b-live-notifs. Real-Time DB Notification Feed (`GET /api/v1/vendor/notifications/live`)
      if (req.method === "GET" && path === "/api/v1/vendor/notifications/live") {
        if (isDatabaseMode && authenticatedTenant?.vendorId) {
          const notifications = await getLiveVendorNotifications(
            authenticatedTenant.vendorId,
          );
          return sendJson(res, 200, { notifications });
        }
        return sendJson(res, 200, {
          notifications: engine.notifications
            .filter((n) => !n.isDismissed)
            .slice(0, 50)
            .map((n) => ({
              ...n,
              createdAt:
                n.createdAt instanceof Date
                  ? n.createdAt.toISOString()
                  : String(n.createdAt),
            })),
        });
      }

      // 1b. Integration Modes & Social Plugin Registry Status (redacted)
      if (req.method === "GET" && path === "/api/v1/social-plugins/status") {
        const registry = createDefaultSocialPluginRegistry(
          engine.whatsapp,
          process.env,
        );
        return sendJson(res, 200, {
          enabled: registry.isEnabled(),
          plugins: registry.listStatuses(),
        });
      }

      if (req.method === "GET" && path === "/api/v1/integrations/status") {
        return sendJson(res, 200, {
          integrations: engine.getIntegrationStatus(),
          catalogSync: {
            mode: engine.catalog.getMode(),
            lastSyncedAt: engine.catalog.getIntegrationStatus().lastSyncedAt,
            publishedItems:
              engine.catalog.getIntegrationStatus().publishedItems,
          },
        });
      }

      // 1b-neon. Neon Services Status & Endpoints (Postgres, Auth, Object Storage, Functions, Realtime)
      if (req.method === "GET" && path === "/api/v1/neon/status") {
        const [postgres, auth] = await Promise.all([
          checkNeonPostgresPool().catch((err) => ({
            connected: false,
            error: err instanceof Error ? err.message : String(err),
          })),
          checkNeonAuthStatus(),
        ]);
        return sendJson(res, 200, {
          branch: process.env.NEON_BRANCH ?? null,
          branchId: process.env.NEON_BRANCH_ID ?? null,
          dataMode: engine.getDataMode(),
          postgres,
          auth,
          objectStorage: {
            configured: Boolean(
              process.env.AWS_ENDPOINT_URL_S3 &&
              process.env.AWS_ACCESS_KEY_ID &&
              process.env.AWS_SECRET_ACCESS_KEY,
            ),
            endpoint: process.env.AWS_ENDPOINT_URL_S3 ?? null,
            region: process.env.AWS_REGION ?? null,
            bucket: process.env.NEON_STORAGE_BUCKET || "assets",
          },
          functions: {
            configured: Boolean(resolveNeonFunctionUrl("hello")),
            helloUrl: resolveNeonFunctionUrl("hello"),
          },
          realtime: {
            configured: Boolean(
              process.env.NEON_REALTIME_URL && process.env.NEON_REALTIME_SECRET,
            ),
            url: process.env.NEON_REALTIME_URL ?? null,
          },
        });
      }

      if (path === "/api/v1/neon/storage") {
        if (req.method === "POST") {
          const rawBody = await readRawBody(req);
          const body = (rawBody ? JSON.parse(rawBody) : {}) as {
            key?: string;
            content?: string;
            base64?: string;
            contentType?: string;
            bucket?: string;
          };
          const key = (body.key ?? `uploads/test-${Date.now()}.txt`).trim();
          const payloadBuffer = body.base64
            ? Buffer.from(body.base64, "base64")
            : Buffer.from(
                body.content ?? "Caterlog Neon Object Storage payload",
                "utf8",
              );
          const uploaded = await uploadObjectToNeonBucket({
            key,
            body: payloadBuffer,
            contentType: body.contentType ?? "text/plain",
            bucket: body.bucket,
          });
          if (!uploaded) {
            throw new HttpError(
              503,
              "Neon Object Storage is not configured in environment.",
            );
          }
          return sendJson(res, 201, {
            ok: true,
            ...uploaded,
            bytes: payloadBuffer.byteLength,
          });
        }
        if (req.method === "GET") {
          const key = url.searchParams.get("key");
          if (!key) {
            throw new HttpError(400, "Query parameter ?key= is required.");
          }
          const downloaded = await downloadObjectFromNeonBucket(key);
          if (!downloaded) {
            throw new HttpError(
              404,
              `Object "${key}" not found in Neon Object Storage.`,
            );
          }
          const presignedUrl = await getNeonBucketPresignedUrl(key, 3600);
          return sendJson(res, 200, {
            ok: true,
            key,
            bytes: downloaded.byteLength,
            text: downloaded.toString("utf8"),
            presignedUrl,
          });
        }
      }

      if (
        (req.method === "POST" || req.method === "GET") &&
        path === "/api/v1/neon/realtime/seal"
      ) {
        let kind: "orders" | "products" = "orders";
        let vendorSlug = engine.vendor.slug;
        if (req.method === "POST") {
          const rawBody = await readRawBody(req);
          const body = (rawBody ? JSON.parse(rawBody) : {}) as {
            kind?: "orders" | "products";
            table?: "orders" | "products";
            vendorSlug?: string;
          };
          if (body.kind === "products" || body.table === "products")
            kind = "products";
          if (body.vendorSlug?.trim()) vendorSlug = body.vendorSlug.trim();
        } else {
          if (
            url.searchParams.get("kind") === "products" ||
            url.searchParams.get("table") === "products"
          ) {
            kind = "products";
          }
          const qsVendor = url.searchParams.get("vendorSlug");
          if (qsVendor?.trim()) vendorSlug = qsVendor.trim();
        }
        const sealed = await sealNeonLiveQuery(kind, vendorSlug);
        return sendJson(res, 200, {
          ok: true,
          ...sealed,
          table: sealed.kind,
          vendorId: engine.vendor.id,
          sealed: sealed.sealedQuery,
        });
      }

      if (req.method === "GET" && path === "/api/v1/neon/functions/hello") {
        const format =
          url.searchParams.get("format") === "text"
            ? "/"
            : "/status?format=json";
        const result = await invokeNeonFunction("hello", format);
        return sendJson(res, 200, {
          ok: result.status >= 200 && result.status < 300,
          ...result,
        });
      }

      if (req.method === "GET" && path === "/api/v1/neon/auth/status") {
        const authStatus = await checkNeonAuthStatus();
        return sendJson(res, 200, { ok: authStatus.configured, ...authStatus });
      }

      if (req.method === "POST" && path === "/api/v1/neon/auth/verify") {
        const authHeader = req.headers.authorization;
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as { token?: string };
        const token = authHeader?.toLowerCase().startsWith("bearer ")
          ? authHeader.slice(7).trim()
          : body.token?.trim();
        if (!token) {
          throw new HttpError(401, "Missing Bearer token.");
        }
        const verified = await verifyNeonAuthToken(token);
        if (!verified) {
          throw new HttpError(401, "Invalid or expired Neon Auth JWT.");
        }
        return sendJson(res, 200, {
          ok: true,
          userId: verified.userId,
          claims: verified.payload,
        });
      }

      // 1c-register. Production Multi-Tenant Account & Store Registration (`POST /api/v1/auth/register`)
      if (req.method === "POST" && path === "/api/v1/auth/register") {
        const rl = checkAuthRateLimit(
          `register:${clientIp}`,
          12,
          15 * 60 * 1000,
        );
        if (!rl.allowed) {
          throw new HttpError(
            429,
            `Too many registration attempts. Please try again in ${rl.retryAfterSec} seconds.`,
          );
        }
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as {
          email?: string;
          password?: string;
          fullName?: string;
          businessName?: string;
          slug?: string;
          role?: string;
          baseState?: string;
          baseCity?: string;
          phone?: string;
        };

        try {
          const registered = await registerUserWithVendor({
            email: body.email || "",
            password: body.password || "",
            fullName: body.fullName,
            businessName: body.businessName || "",
            slug: body.slug,
            role: body.role,
            baseState: body.baseState,
            baseCity: body.baseCity,
            phone: body.phone,
            userAgent: req.headers["user-agent"],
            ipAddress: clientIp,
          });

          const tenantEngine =
            (await tenantPool.getOrLoadBySlug(
              registered.context.vendorSlug,
              true,
            )) || engine;

          res.setHeader(
            "Set-Cookie",
            buildSessionCookieHeader(registered.sessionToken, isSecureRequest),
          );

          return sendJson(res, 201, {
            authenticated: true,
            token: registered.sessionToken,
            sessionToken: registered.sessionToken,
            user: {
              id: registered.context.userId,
              email: registered.context.email,
              fullName: registered.context.fullName,
            },
            vendor: {
              id: registered.context.vendorId,
              slug: registered.context.vendorSlug,
              businessName: registered.context.businessName,
              role: registered.context.role,
            },
            onboardingLanding: registered.onboardingLanding,
            state: tenantEngine.serializeState(),
          });
        } catch (err) {
          const status = (err as { status?: number })?.status || 400;
          throw new HttpError(
            status,
            err instanceof Error ? err.message : "Registration failed.",
          );
        }
      }

      // 1c-me. Strict Session Identity Check (`GET /api/v1/auth/me`)
      if (req.method === "GET" && path === "/api/v1/auth/me") {
        if (isDatabaseMode) {
          if (!authenticatedTenant) {
            throw new HttpError(401, "Not authenticated.");
          }
          return sendJson(res, 200, {
            authenticated: true,
            user: {
              id: authenticatedTenant.userId,
              email: authenticatedTenant.email,
              fullName: authenticatedTenant.fullName,
            },
            vendor: {
              id: authenticatedTenant.vendorId,
              slug: authenticatedTenant.vendorSlug,
              businessName: authenticatedTenant.businessName,
              role: authenticatedTenant.role,
            },
            expiresAt: authenticatedTenant.expiresAt,
            lastActiveAt: authenticatedTenant.lastActiveAt,
            standbyLocked: Boolean(authenticatedTenant.standbyLocked),
            standbyExpiresAt: authenticatedTenant.standbyExpiresAt,
            hasSecurityPin: Boolean(authenticatedTenant.hasSecurityPin),
            inactivityStandbyMs: authenticatedTenant.inactivityStandbyMs,
            standbyHardLimitMs: authenticatedTenant.standbyHardLimitMs,
          });
        }
        const session = requestToken
          ? engine.authenticateVendorSession(requestToken)
          : null;
        if (!session) {
          throw new HttpError(401, "Not authenticated.");
        }
        return sendJson(res, 200, {
          authenticated: true,
          user: {
            id: engine.vendor.id,
            email: session.email,
            fullName: engine.vendor.businessName,
          },
          vendor: {
            id: engine.vendor.id,
            slug: engine.vendor.slug,
            businessName: engine.vendor.businessName,
            role: engine.vendor.role ?? "growth",
          },
          expiresAt: session.expiresAt,
        });
      }

      // 1c-logout. Revoke Session in PostgreSQL & Clear Cookie (`POST /api/v1/auth/logout`)
      if (req.method === "POST" && path === "/api/v1/auth/logout") {
        if (requestToken && isDatabaseMode) {
          await revokeAuthSession(requestToken);
        }
        res.setHeader(
          "Set-Cookie",
          buildClearSessionCookieHeader(isSecureRequest),
        );
        return sendJson(res, 200, { ok: true, authenticated: false });
      }

      // 1c-standby-lock. Immediately lock active session into 6-digit Standby Mode (`POST /api/v1/auth/standby/lock`)
      if (req.method === "POST" && path === "/api/v1/auth/standby/lock") {
        if (!requestToken) {
          throw new HttpError(401, "Not authenticated.");
        }
        if (isDatabaseMode) {
          const result = await lockSessionToStandby(requestToken);
          return sendJson(res, 200, { ok: true, ...result });
        }
        return sendJson(res, 200, {
          ok: true,
          locked: true,
          standbyExpiresAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        });
      }

      // 1c-standby-unlock. Unlock Standby Mode using 6-digit Security Passcode (`POST /api/v1/auth/standby/unlock`)
      if (req.method === "POST" && path === "/api/v1/auth/standby/unlock") {
        if (!requestToken) {
          throw new HttpError(401, "Session expired. Please sign in again.");
        }
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as {
          pin?: string;
          password?: string;
        };
        if (isDatabaseMode) {
          try {
            const unlocked = await unlockStandbySession(requestToken, {
              pin: body.pin || "",
              password: body.password,
            });
            return sendJson(res, 200, unlocked);
          } catch (err) {
            const status = (err as { status?: number })?.status || 403;
            if (status === 401) {
              res.setHeader(
                "Set-Cookie",
                buildClearSessionCookieHeader(isSecureRequest),
              );
            }
            throw new HttpError(
              status,
              err instanceof Error ? err.message : "Could not unlock standby session.",
            );
          }
        }
        const cleanPin = (body.pin || "").trim().replace(/\D/g, "");
        if (cleanPin.length !== 6) {
          throw new HttpError(400, "Please enter a valid 6-digit security passcode.");
        }
        return sendJson(res, 200, { unlocked: true });
      }

      // 1c-pin-status. 6-Digit Security PIN Status (`GET /api/v1/auth/pin/status`)
      if (req.method === "GET" && path === "/api/v1/auth/pin/status") {
        if (!authenticatedTenant) {
          throw new HttpError(401, "Authentication required.");
        }
        const status = await getSecurityPinStatus(
          authenticatedTenant.vendorId,
          authenticatedTenant.email,
        );
        return sendJson(res, 200, status);
      }

      // 1c-pin-create. Create 6-Digit Security PIN (`POST /api/v1/auth/pin/create`)
      if (req.method === "POST" && path === "/api/v1/auth/pin/create") {
        if (!authenticatedTenant) {
          throw new HttpError(401, "Authentication required.");
        }
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          newPin?: string;
          password?: string;
          resetToken?: string;
        };
        try {
          const result = await createSecurityPin({
            vendorId: authenticatedTenant.vendorId,
            userId: authenticatedTenant.userId,
            newPin: body.newPin || "",
            password: body.password,
            resetToken: body.resetToken,
          });
          tenantPool.invalidateSlug(authenticatedTenant.vendorSlug);
          return sendJson(res, 200, result);
        } catch (err) {
          throw new HttpError(
            (err as { status?: number })?.status || 400,
            err instanceof Error ? err.message : "Could not create Security PIN.",
          );
        }
      }

      // 1c-pin-deactivate. Deactivate 6-Digit Security PIN (`POST /api/v1/auth/pin/deactivate`)
      if (req.method === "POST" && path === "/api/v1/auth/pin/deactivate") {
        if (!authenticatedTenant) {
          throw new HttpError(401, "Authentication required.");
        }
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          currentPin?: string;
        };
        try {
          const result = await deactivateSecurityPin({
            vendorId: authenticatedTenant.vendorId,
            currentPin: body.currentPin || "",
          });
          tenantPool.invalidateSlug(authenticatedTenant.vendorSlug);
          return sendJson(res, 200, result);
        } catch (err) {
          throw new HttpError(
            (err as { status?: number })?.status || 400,
            err instanceof Error ? err.message : "Could not deactivate Security PIN.",
          );
        }
      }

      // 1c-pin-activate. Activate / Re-enable 6-Digit Security PIN (`POST /api/v1/auth/pin/activate`)
      if (req.method === "POST" && path === "/api/v1/auth/pin/activate") {
        if (!authenticatedTenant) {
          throw new HttpError(401, "Authentication required.");
        }
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          currentPin?: string;
          resetToken?: string;
          newPin?: string;
        };
        try {
          const result = await activateSecurityPin({
            vendorId: authenticatedTenant.vendorId,
            currentPin: body.currentPin,
            resetToken: body.resetToken,
            newPin: body.newPin,
          });
          tenantPool.invalidateSlug(authenticatedTenant.vendorSlug);
          return sendJson(res, 200, result);
        } catch (err) {
          throw new HttpError(
            (err as { status?: number })?.status || 400,
            err instanceof Error ? err.message : "Could not activate Security PIN.",
          );
        }
      }

      // 1c-pin-change. Change 6-Digit Security PIN (`POST /api/v1/auth/pin/change`)
      if (req.method === "POST" && path === "/api/v1/auth/pin/change") {
        if (!authenticatedTenant) {
          throw new HttpError(401, "Authentication required.");
        }
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          currentPin?: string;
          newPin?: string;
        };
        try {
          const result = await changeSecurityPin({
            vendorId: authenticatedTenant.vendorId,
            currentPin: body.currentPin || "",
            newPin: body.newPin || "",
          });
          tenantPool.invalidateSlug(authenticatedTenant.vendorSlug);
          return sendJson(res, 200, result);
        } catch (err) {
          throw new HttpError(
            (err as { status?: number })?.status || 400,
            err instanceof Error ? err.message : "Could not change Security PIN.",
          );
        }
      }

      // 1c-pin-reset-otp. Request Email OTP for Forgotten 6-Digit PIN (`POST /api/v1/auth/pin/reset/request-otp`)
      if (req.method === "POST" && path === "/api/v1/auth/pin/reset/request-otp") {
        if (!authenticatedTenant) {
          throw new HttpError(401, "Authentication required.");
        }
        try {
          const result = await requestSecurityPinResetOtp({
            vendorId: authenticatedTenant.vendorId,
            email: authenticatedTenant.email,
            businessName: authenticatedTenant.businessName,
          });
          return sendJson(res, 200, result);
        } catch (err) {
          throw new HttpError(
            (err as { status?: number })?.status || 400,
            err instanceof Error ? err.message : "Could not send PIN reset OTP.",
          );
        }
      }

      // 1c-pin-reset-verify. Verify Email OTP or Google Authenticator Code (`POST /api/v1/auth/pin/reset/verify`)
      if (req.method === "POST" && path === "/api/v1/auth/pin/reset/verify") {
        if (!authenticatedTenant) {
          throw new HttpError(401, "Authentication required.");
        }
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          channel?: "EMAIL_OTP" | "GOOGLE_AUTH";
          code?: string;
        };
        try {
          const result = await verifySecurityPinResetChannel({
            vendorId: authenticatedTenant.vendorId,
            email: authenticatedTenant.email,
            channel: body.channel === "GOOGLE_AUTH" ? "GOOGLE_AUTH" : "EMAIL_OTP",
            code: body.code || "",
            verifyTotp: (code) => engine.verifyGoogleAuthenticatorCode(code),
          });
          return sendJson(res, 200, result);
        } catch (err) {
          throw new HttpError(
            (err as { status?: number })?.status || 403,
            err instanceof Error ? err.message : "Verification failed.",
          );
        }
      }

      // 1c-pin-reset-confirm. Set New 6-Digit PIN After Secondary Channel Verification (`POST /api/v1/auth/pin/reset/confirm`)
      if (req.method === "POST" && path === "/api/v1/auth/pin/reset/confirm") {
        if (!authenticatedTenant) {
          throw new HttpError(401, "Authentication required.");
        }
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          resetToken?: string;
          newPin?: string;
          unlockStandby?: boolean;
        };
        try {
          const result = await confirmSecurityPinReset({
            vendorId: authenticatedTenant.vendorId,
            rawSessionToken: requestToken || undefined,
            resetToken: body.resetToken || "",
            newPin: body.newPin || "",
            unlockStandby: Boolean(body.unlockStandby),
          });
          tenantPool.invalidateSlug(authenticatedTenant.vendorSlug);
          return sendJson(res, 200, result);
        } catch (err) {
          throw new HttpError(
            (err as { status?: number })?.status || 400,
            err instanceof Error ? err.message : "Could not reset Security PIN.",
          );
        }
      }

      // 1c-verify-email-req. Request 6-Digit Email Verification Code on Signup (`POST /api/v1/auth/verify-email/request`)
      if (req.method === "POST" && path === "/api/v1/auth/verify-email/request") {
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as {
          email?: string;
          fullName?: string;
        };
        const rl = checkAuthRateLimit(
          `verify-email:${clientIp}:${(body.email || "").trim().toLowerCase()}`,
          8,
          15 * 60 * 1000,
        );
        if (!rl.allowed) {
          throw new HttpError(
            429,
            `Too many verification requests. Please try again in ${rl.retryAfterSec} seconds.`,
          );
        }
        try {
          const result = await requestSignupEmailVerification(
            body.email || "",
            body.fullName,
          );
          return sendJson(res, 200, result);
        } catch (err) {
          const status = (err as { status?: number })?.status || 400;
          throw new HttpError(
            status,
            err instanceof Error
              ? err.message
              : "Could not send verification code.",
          );
        }
      }

      // 1c-verify-email-confirm. Confirm 6-Digit Email Verification Code (`POST /api/v1/auth/verify-email/confirm`)
      if (req.method === "POST" && path === "/api/v1/auth/verify-email/confirm") {
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as {
          email?: string;
          code?: string;
        };
        const rl = checkAuthRateLimit(
          `verify-email-confirm:${clientIp}:${(body.email || "").trim().toLowerCase()}`,
          10,
          15 * 60 * 1000,
        );
        if (!rl.allowed) {
          throw new HttpError(
            429,
            `Too many attempts. Please wait ${rl.retryAfterSec} seconds.`,
          );
        }
        try {
          const result = await confirmSignupEmailVerification({
            email: body.email || "",
            code: body.code || "",
          });
          return sendJson(res, 200, result);
        } catch (err) {
          const status = (err as { status?: number })?.status || 400;
          throw new HttpError(
            status,
            err instanceof Error ? err.message : "Invalid verification code.",
          );
        }
      }

      // 1c-forgot. Request 6-Digit Password Reset Code (`POST /api/v1/auth/forgot-password`)
      if (req.method === "POST" && path === "/api/v1/auth/forgot-password") {
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as { email?: string };
        const rl = checkAuthRateLimit(
          `forgot:${clientIp}:${(body.email || "").trim().toLowerCase()}`,
          8,
          15 * 60 * 1000,
        );
        if (!rl.allowed) {
          throw new HttpError(
            429,
            `Too many reset requests. Please try again in ${rl.retryAfterSec} seconds.`,
          );
        }
        try {
          const result = await requestPasswordResetCode(body.email || "");
          return sendJson(res, 200, result);
        } catch (err) {
          const status = (err as { status?: number })?.status || 400;
          throw new HttpError(
            status,
            err instanceof Error
              ? err.message
              : "Could not process password reset request.",
          );
        }
      }

      // 1c-reset. Confirm 6-Digit Code & Reset Password (`POST /api/v1/auth/reset-password`)
      if (req.method === "POST" && path === "/api/v1/auth/reset-password") {
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as {
          email?: string;
          code?: string;
          newPassword?: string;
        };
        const rl = checkAuthRateLimit(
          `reset:${clientIp}:${(body.email || "").trim().toLowerCase()}`,
          10,
          15 * 60 * 1000,
        );
        if (!rl.allowed) {
          throw new HttpError(
            429,
            `Too many reset attempts. Please wait ${rl.retryAfterSec} seconds.`,
          );
        }
        try {
          const result = await confirmPasswordReset({
            email: body.email || "",
            code: body.code || "",
            newPassword: body.newPassword || "",
          });
          res.setHeader(
            "Set-Cookie",
            buildClearSessionCookieHeader(isSecureRequest),
          );
          return sendJson(res, 200, result);
        } catch (err) {
          const status = (err as { status?: number })?.status || 400;
          throw new HttpError(
            status,
            err instanceof Error ? err.message : "Could not reset password.",
          );
        }
      }

      // 1c-login. Secure Email+Password Login (`POST /api/v1/auth/login`)
      if (req.method === "POST" && path === "/api/v1/auth/login") {
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as {
          email?: string;
          phone?: string;
          password?: string;
          passkeyPin?: string;
        };

        const rlKey = `login:${clientIp}:${(body.email || body.phone || "").trim().toLowerCase()}`;
        const rl = checkAuthRateLimit(rlKey, 15, 15 * 60 * 1000);
        if (!rl.allowed) {
          throw new HttpError(
            429,
            `Too many login attempts. Please wait ${rl.retryAfterSec} seconds.`,
          );
        }

        if (isDatabaseMode && body.email && body.password) {
          try {
            const loggedIn = await loginUserWithPassword({
              email: body.email,
              password: body.password,
              userAgent: req.headers["user-agent"],
              ipAddress: clientIp,
            });
            const tenantEngine =
              (await tenantPool.getOrLoadBySlug(
                loggedIn.context.vendorSlug,
                true,
              )) || engine;

            res.setHeader(
              "Set-Cookie",
              buildSessionCookieHeader(loggedIn.sessionToken, isSecureRequest),
            );

            return sendJson(res, 200, {
              authenticated: true,
              token: loggedIn.sessionToken,
              sessionToken: loggedIn.sessionToken,
              user: {
                id: loggedIn.context.userId,
                email: loggedIn.context.email,
                fullName: loggedIn.context.fullName,
              },
              vendor: {
                id: loggedIn.context.vendorId,
                slug: loggedIn.context.vendorSlug,
                businessName: loggedIn.context.businessName,
                email: loggedIn.context.email,
                role: loggedIn.context.role,
              },
              state: tenantEngine.serializeState(),
            });
          } catch (err) {
            const status = (err as { status?: number })?.status || 401;
            throw new HttpError(
              status,
              err instanceof Error ? err.message : "Invalid email or password.",
            );
          }
        }

        const result = await engine.verifyEmailOrPasskeyLogin(body);
        await engine.flushPersistence();

        const sessionResult = engine.createVendorSession({
          phone: result.vendor.whatsappPhone,
          email:
            body.email?.trim() ||
            result.vendor.email ||
            `${result.vendor.slug}@caterlog.store`,
          ipAddress: clientIp,
          userAgent: req.headers["user-agent"],
        });
        const token = sessionResult.token;

        res.setHeader(
          "Set-Cookie",
          buildSessionCookieHeader(token, isSecureRequest),
        );

        return sendJson(res, 200, {
          authenticated: true,
          token,
          sessionToken: token,
          session: sessionResult.session,
          vendor: {
            id: result.vendor.id,
            slug: result.vendor.slug,
            businessName: result.vendor.businessName,
            email: result.vendor.email,
            role: result.vendor.role ?? "reseller",
            whatsappPhone: result.vendor.whatsappPhone,
          },
          state: engine.serializeState(),
        });
      }

      // 1c-totp-setup. Google Authenticator (TOTP) Provisioning (`POST /api/v1/auth/totp/setup`)
      if (req.method === "POST" && path === "/api/v1/auth/totp/setup") {
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as {
          email?: string;
          businessName?: string;
          forceNew?: boolean;
        };
        const setup = engine.setupGoogleAuthenticator(body);
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "provisioned",
          ...setup,
        });
      }

      // 1c-totp-verify. Google Authenticator (TOTP) 6-Digit Code Verification (`POST /api/v1/auth/totp/verify`)
      if (req.method === "POST" && path === "/api/v1/auth/totp/verify") {
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as {
          code?: string;
          secret?: string;
          email?: string;
          purpose?: "LOGIN" | "SIGNUP" | "SETTINGS";
        };
        if (!body.code || body.code.trim().replace(/\D/g, "").length !== 6) {
          throw new HttpError(
            400,
            "Please enter the 6-digit code from your Google Authenticator app.",
          );
        }
        const isValid = engine.verifyGoogleAuthenticatorCode(
          body.code,
          body.secret,
        );
        if (!isValid) {
          throw new HttpError(
            401,
            "Invalid 6-digit Google Authenticator code. Make sure your device clock is synced and try the current 30-second code.",
          );
        }
        await engine.flushPersistence();

        if (body.purpose === "LOGIN") {
          const sessionResult = engine.createVendorSession({
            phone: engine.vendor.whatsappPhone,
            email:
              body.email?.trim() ||
              engine.vendor.email ||
              `${engine.vendor.slug}@caterlog.store`,
            ipAddress: req.socket.remoteAddress,
            userAgent: req.headers["user-agent"],
          });
          const token = sessionResult.token;
          res.setHeader(
            "Set-Cookie",
            `caterlog_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${8 * 3600}`,
          );
          return sendJson(res, 200, {
            verified: true,
            authenticated: true,
            token,
            sessionToken: token,
            vendor: {
              id: engine.vendor.id,
              slug: engine.vendor.slug,
              businessName: engine.vendor.businessName,
              email: engine.vendor.email,
              role: engine.vendor.role ?? "reseller",
              whatsappPhone: engine.vendor.whatsappPhone,
            },
            state: engine.serializeState(),
          });
        }

        return sendJson(res, 200, {
          verified: true,
          totpEnabled: true,
          state: engine.serializeState(),
        });
      }

      // 1c. Vendor Phone SMS / Authenticator 6-Digit OTP Request (`POST /api/v1/auth/sms-otp` or `POST /api/v1/auth/request-otp`)
      if (
        req.method === "POST" &&
        (path === "/api/v1/auth/sms-otp" ||
          path === "/api/v1/auth/whatsapp-otp" ||
          path === "/api/v1/auth/request-otp")
      ) {
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as {
          phone?: string;
          vendorSlug?: string;
          purpose?: "LOGIN" | "SIGNUP" | "WITHDRAWAL" | "SETTINGS";
        };
        const normalizedInput = body.phone
          ? engine.normalizeOtpPhone(body.phone)
          : "";
        const normalizedVendor = engine.normalizeOtpPhone(
          engine.vendor.whatsappPhone,
        );
        const inputSlug = body.vendorSlug?.trim().toLowerCase();

        const isKnownVendor =
          (!normalizedInput ||
            normalizedInput === normalizedVendor ||
            normalizedInput === "+2348031234567") &&
          (!inputSlug || inputSlug === engine.vendor.slug.toLowerCase());

        let targetPhone = normalizedVendor;
        if (!isKnownVendor) {
          if (!normalizedInput) {
            throw new HttpError(
              400,
              "Please provide your WhatsApp phone number.",
            );
          }
          targetPhone = normalizedInput;
        }

        const purpose = body.purpose || "LOGIN";
        const generatedCode = engine.generateOtp(targetPhone, purpose);

        const masked = targetPhone.replace(/(\+\d{3})\d+(\d{4})/, "$1****$2");
        return sendJson(res, 200, {
          status: "sent",
          destinationPhone: masked,
          purpose,
          expiresInSeconds: 600,
          isNewVendor: !isKnownVendor,
          ...(engine.whatsapp.getMode() === "mock"
            ? { devCode: generatedCode }
            : {}),
        });
      }

      // 1c1. Verify 6-Digit WhatsApp Code (`POST /api/v1/auth/verify-otp`)
      if (req.method === "POST" && path === "/api/v1/auth/verify-otp") {
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as {
          phone?: string;
          code?: string;
          purpose?: "LOGIN" | "SIGNUP" | "WITHDRAWAL" | "SETTINGS";
          businessName?: string;
          role?:
            | "reseller"
            | "starter"
            | "growth"
            | "pro"
            | "vendor"
            | "supplier";
          isExistingBusiness?: boolean;
          catalogSelection?: "mirror" | "custom";
        };

        if (!body.code || body.code.trim().length !== 6) {
          throw new HttpError(
            400,
            "Please enter the 6-digit code sent to your WhatsApp.",
          );
        }

        const normalizedInput = body.phone
          ? engine.normalizeOtpPhone(body.phone)
          : "";
        const normalizedVendor = engine.normalizeOtpPhone(
          engine.vendor.whatsappPhone,
        );
        const targetPhone =
          !normalizedInput ||
          normalizedInput === normalizedVendor ||
          normalizedInput === "+2348031234567"
            ? normalizedVendor
            : normalizedInput;
        const purpose = body.purpose || "LOGIN";

        const isValid = await engine.verifyOtpAsync(
          targetPhone,
          body.code,
          purpose,
        );
        if (!isValid) {
          throw new HttpError(
            401,
            "Invalid or expired 6-digit verification code. Please check your WhatsApp and try again.",
          );
        }

        if (purpose === "SIGNUP") {
          engine.onboardVendorProfile({
            businessName: body.businessName || "My WhatsApp Store",
            whatsappPhone: targetPhone,
            role: body.role,
            isExistingBusiness: body.isExistingBusiness,
            catalogSelection: body.catalogSelection,
          });
          await engine.flushPersistence();
        }

        const sessionResult = engine.createVendorSession({
          phone: targetPhone,
          email: `${targetPhone.replace(/\D/g, "")}@caterlog.store`,
          ipAddress: req.socket.remoteAddress,
          userAgent: req.headers["user-agent"],
        });
        const token = sessionResult.token;

        res.setHeader(
          "Set-Cookie",
          `caterlog_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${8 * 3600}`,
        );

        return sendJson(res, 200, {
          authenticated: true,
          token,
          sessionToken: token,
          session: sessionResult.session,
          vendor: {
            id: engine.vendor.id,
            slug: engine.vendor.slug,
            businessName: engine.vendor.businessName,
            role: engine.vendor.role ?? "reseller",
            whatsappPhone: engine.vendor.whatsappPhone,
          },
          state: engine.serializeState(),
        });
      }

      // 1c1-b. Demo Session Activation for Local Testing (`POST /api/v1/auth/demo-session`)
      if (req.method === "POST" && path === "/api/v1/auth/demo-session") {
        if (process.env.NODE_ENV === "production") {
          throw new HttpError(403, "Demo sessions are disabled in production.");
        }
        const sessionResult = engine.createVendorSession({
          phone: engine.vendor.whatsappPhone,
          email: "owner@niastores.example",
          ipAddress: req.socket.remoteAddress,
          userAgent: req.headers["user-agent"],
        });
        const token = sessionResult.token;

        res.setHeader(
          "Set-Cookie",
          `caterlog_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${8 * 3600}`,
        );

        return sendJson(res, 200, {
          authenticated: true,
          token,
          sessionToken: token,
          session: sessionResult.session,
          vendor: {
            id: engine.vendor.id,
            slug: engine.vendor.slug,
            businessName: engine.vendor.businessName,
            role: engine.vendor.role ?? "reseller",
            whatsappPhone: engine.vendor.whatsappPhone,
          },
          state: engine.serializeState(),
        });
      }

      // 1c1-b2. Staff Member Sub-Account Login (`POST /api/v1/auth/staff-login`)
      if (req.method === "POST" && path === "/api/v1/auth/staff-login") {
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as {
          email?: string;
        };
        if (!body.email || !body.email.trim()) {
          throw new HttpError(
            400,
            "Staff member email is required to sign in.",
          );
        }
        const authResult = engine.authenticateStaffMember({
          email: body.email,
          ipAddress: req.socket.remoteAddress,
          userAgent: req.headers["user-agent"],
        });

        res.setHeader(
          "Set-Cookie",
          `caterlog_session=${authResult.token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${8 * 3600}`,
        );

        return sendJson(res, 200, {
          authenticated: true,
          token: authResult.token,
          sessionToken: authResult.token,
          session: authResult.session,
          member: authResult.member,
          vendor: engine.vendor,
          state: engine.serializeState(),
        });
      }

      // 1c1-b3. Get Current Session Identity & RBAC Permissions (`GET /api/v1/auth/session`)
      if (req.method === "GET" && path === "/api/v1/auth/session") {
        const token = getSessionToken(req);
        const session = token ? engine.authenticateVendorSession(token) : null;
        return sendJson(res, 200, {
          authenticated: Boolean(session),
          session,
        });
      }

      // 1c1-c. Transaction PIN Setup (`POST /api/v1/auth/pin/setup`)
      if (req.method === "POST" && path === "/api/v1/auth/pin/setup") {
        if (!authenticatedTenant) {
          requireVendorSession(engine, req);
        }
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as {
          pin: string;
          otpCode?: string;
          currentPin?: string;
        };
        if (!body.pin) {
          throw new HttpError(400, "A 6-digit transaction PIN is required.");
        }
        const result = await engine.setTransactionPin(body);
        return sendJson(res, 200, {
          status: "pin_set",
          message: result.message,
          state: engine.serializeState(),
        });
      }

      // 1c1-d. Transaction PIN Verification (`POST /api/v1/auth/pin/verify`)
      if (req.method === "POST" && path === "/api/v1/auth/pin/verify") {
        if (!authenticatedTenant) {
          requireVendorSession(engine, req);
        }
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as { pin: string };
        if (!body.pin) {
          throw new HttpError(400, "Transaction PIN is required.");
        }
        await engine.verifyTransactionPin(body.pin);
        return sendJson(res, 200, {
          status: "verified",
          valid: true,
        });
      }

      // 1c2. Vendor Onboarding / Profile Setup (`POST /api/v1/auth/onboard`)
      if (req.method === "POST" && path === "/api/v1/auth/onboard") {
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as {
          phone?: string;
          businessName?: string;
          email?: string;
          password?: string;
          passkeyPin?: string;
          slug?: string;
          baseState?: string;
          baseCity?: string;
          role?:
            | "reseller"
            | "starter"
            | "growth"
            | "pro"
            | "vendor"
            | "supplier";
          isExistingBusiness?: boolean;
          catalogSelection?: "mirror" | "custom" | "social";
          cacNumber?: string;
          skipOtp?: boolean;
        };

        if (!body.phone && !body.businessName && !body.email) {
          throw new HttpError(
            400,
            "Please provide your store name and email or phone number.",
          );
        }

        const updatedVendor = engine.onboardVendorProfile({
          businessName: body.businessName || "My Caterlog Store",
          whatsappPhone: body.phone || engine.vendor.whatsappPhone,
          email: body.email,
          password: body.password,
          passkeyPin: body.passkeyPin,
          slug: body.slug,
          baseState: body.baseState,
          baseCity: body.baseCity,
          role: body.role,
          isExistingBusiness: body.isExistingBusiness,
          catalogSelection: body.catalogSelection,
        });
        await engine.flushPersistence();

        // Trigger 6-digit verification code to the vendor's WhatsApp phone unless Email/Password signup already verified
        let sessionToken: string | undefined;
        if (!body.skipOtp) {
          engine.generateOtp(updatedVendor.whatsappPhone, "SIGNUP");
        } else {
          const sessionResult = engine.createVendorSession({
            phone: updatedVendor.whatsappPhone,
            email: `${updatedVendor.whatsappPhone.replace(/\D/g, "")}@caterlog.store`,
            ipAddress: req.socket.remoteAddress,
            userAgent: req.headers["user-agent"],
          });
          sessionToken = sessionResult.token;
          res.setHeader(
            "Set-Cookie",
            `caterlog_session=${sessionToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${8 * 3600}`,
          );
        }

        const masked = updatedVendor.whatsappPhone.replace(
          /(\+\d{3})\d+(\d{4})/,
          "$1****$2",
        );

        return sendJson(res, 200, {
          status: body.skipOtp ? "onboarded" : "otp_sent",
          destinationPhone: masked,
          token: sessionToken,
          sessionToken,
          vendor: {
            id: updatedVendor.id,
            slug: updatedVendor.slug,
            businessName: updatedVendor.businessName,
            role: updatedVendor.role ?? "reseller",
            whatsappPhone: updatedVendor.whatsappPhone,
          },
          state: engine.serializeState(),
        });
      }

      // 1d. Vendor Magic Link Verification (`POST /api/v1/auth/verify`)
      if (req.method === "POST" && path === "/api/v1/auth/verify") {
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as { token?: string };
        if (!body.token) {
          throw new HttpError(400, "Missing login token.");
        }

        const verified = engine.verifyMagicLinkToken(body.token);
        if (!verified) {
          throw new HttpError(
            401,
            "Invalid, expired, or already used login token.",
          );
        }

        const sessionResult = engine.createVendorSession({
          phone: engine.vendor.whatsappPhone,
          email: `${engine.vendor.slug}@caterlog.store`,
          ipAddress: req.socket.remoteAddress,
          userAgent: req.headers["user-agent"],
        });
        const token = sessionResult.token;

        res.setHeader(
          "Set-Cookie",
          `caterlog_session=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${8 * 3600}`,
        );

        return sendJson(res, 200, {
          authenticated: true,
          token,
          sessionToken: token,
          session: sessionResult.session,
          vendor: {
            id: engine.vendor.id,
            slug: engine.vendor.slug,
            businessName: engine.vendor.businessName,
            role: engine.vendor.role ?? "reseller",
            whatsappPhone: engine.vendor.whatsappPhone,
          },
          state: engine.serializeState(),
        });
      }

      // 2. Real-Time SSE Stream for Dashboard Synchronization
      if (req.method === "GET" && path === "/api/v1/events") {
        res.writeHead(200, {
          "Content-Type": "text/event-stream; charset=utf-8",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
          "X-Accel-Buffering": "no",
          "Access-Control-Allow-Origin": req.headers.origin || "*",
          "Access-Control-Allow-Credentials": "true",
        });
        res.flushHeaders?.();
        res.write(
          `data: ${JSON.stringify(engine.serializeState(), (_k, v) =>
            typeof v === "bigint" ? v.toString() : v,
          )}\n\n`,
        );
        // Only register in the shared single-tenant SSE broadcast pool in memory mode.
        // In multi-tenant database mode, never broadcast one tenant's updates to another.
        if (!isDatabaseMode) {
          sseClients.add(res);
        }
        const heartbeat = setInterval(() => {
          res.write(": keep-alive\n\n");
        }, 25_000);
        req.on("close", () => {
          clearInterval(heartbeat);
          sseClients.delete(res);
        });
        return;
      }

      // 3. Dynamic OpenGraph Product Card (`/og/product/:sku`) for WhatsApp Link Previews
      if (req.method === "GET" && path.startsWith("/og/product/")) {
        const sku = decodeURIComponent(
          path.replace("/og/product/", ""),
        ).toUpperCase();
        const product =
          engine.products.find((p) => p.skuCode.toUpperCase() === sku) ??
          engine.products[0]!;
        const svg = renderDynamicProductOgSvg({
          vendorName: engine.vendor.businessName,
          isVerified: engine.vendor.verificationStatus === "VERIFIED",
          skuCode: product.skuCode,
          productName: product.name,
          priceKobo: product.basePriceKobo,
          availableStock: Math.max(
            0,
            product.stockTotal - product.stockReserved,
          ),
        });
        res.writeHead(200, { "Content-Type": "image/svg+xml" });
        res.end(svg);
        return;
      }

      // 4. Meta WhatsApp Webhook Verification Challenge (`GET /webhooks/whatsapp` or `/api/v1/webhooks/whatsapp`)
      const cleanPath = path.length > 1 ? path.replace(/\/+$/, "") : path;
      if (
        req.method === "GET" &&
        (cleanPath === "/webhooks/whatsapp" ||
          cleanPath === "/api/v1/webhooks/whatsapp")
      ) {
        const mode = (url.searchParams.get("hub.mode") || "").trim();
        const token = (url.searchParams.get("hub.verify_token") || "").trim();
        const challenge = url.searchParams.get("hub.challenge") || "";
        const expectedToken = (
          process.env.WHATSAPP_VERIFY_TOKEN || "caterlog-whatsapp-verify-token"
        ).trim();

        if (mode === "subscribe" && token === expectedToken && challenge) {
          res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
          res.end(challenge);
          return;
        }
        return sendJson(res, 403, {
          error: "Invalid WhatsApp webhook verification token",
        });
      }

      // 5. Meta WhatsApp Inbound Webhook (`POST /webhooks/whatsapp` or `/api/v1/webhooks/whatsapp`)
      if (
        req.method === "POST" &&
        (cleanPath === "/webhooks/whatsapp" ||
          cleanPath === "/api/v1/webhooks/whatsapp")
      ) {
        const rawBody = await readRawBody(req);

        // Super Admin Kill-Switch: pauseWhatsappBot short-circuits automated replies immediately
        if (isDatabaseMode) {
          const platformSettings = await getPlatformSettings();
          if (platformSettings.pauseWhatsappBot) {
            return sendJson(res, 200, { ok: true, paused: true });
          }
        }

        // Verify Meta's `x-hub-signature-256` HMAC when running against the live Graph API.
        if (!engine.whatsapp.isMockMode()) {
          const signature = req.headers["x-hub-signature-256"];
          if (
            typeof signature !== "string" ||
            !engine.whatsapp.verifyWebhookSignature(rawBody, signature)
          ) {
            return sendJson(res, 401, {
              error: "Invalid WhatsApp x-hub-signature-256",
            });
          }
        }

        const body = JSON.parse(rawBody || "{}") as {
          entry?: Array<{
            changes?: Array<{
              field?: string;
              value?: {
                metadata?: {
                  display_phone_number?: string;
                  phone_number_id?: string;
                };
                statuses?: Array<{
                  id?: string;
                  status?: "sent" | "delivered" | "read" | "failed";
                  recipient_id?: string;
                  timestamp?: string;
                }>;
                messages?: Array<{
                  from?: string;
                  from_user_id?: string;
                  type?: string;
                  text?: { body?: string };
                  image?: {
                    caption?: string;
                    sha256?: string;
                    id?: string;
                    url?: string;
                    link?: string;
                  };
                  audio?: {
                    id?: string;
                    mime_type?: string;
                    voice?: boolean;
                    sha256?: string;
                    url?: string;
                    link?: string;
                  };
                  interactive?: {
                    type?: string;
                    button_reply?: { id?: string; title?: string };
                    list_reply?: {
                      id?: string;
                      title?: string;
                      description?: string;
                    };
                  };
                }>;
                message_echoes?: Array<{
                  from?: string;
                  text?: { body?: string };
                }>;
                smb_message_echoes?: Array<{
                  from?: string;
                  text?: { body?: string };
                }>;
              };
            }>;
          }>;
        };

        const processInboundWebhook = async () => {
          for (const entry of body.entry ?? []) {
            for (const change of entry.changes ?? []) {
              const val = change.value;
              if (isDatabaseMode) {
                const targetSlug = await findVendorSlugByWhatsApp(
                  val?.metadata?.phone_number_id,
                  val?.metadata?.display_phone_number,
                );
                if (targetSlug) {
                  // Fast webhook load: skip global supplier/reseller directory queries for instant response
                  const loadedTenant = await tenantPool.getOrLoadBySlug(
                    targetSlug,
                    false,
                    true,
                  );
                  if (loadedTenant) {
                    engine = loadedTenant;
                  }
                }
              }
              if (
                val?.metadata?.phone_number_id &&
                val.metadata.phone_number_id !== "105992837465001" &&
                engine.vendor.whatsappPhoneId !== val.metadata.phone_number_id
              ) {
                engine.vendor.whatsappPhoneId = val.metadata.phone_number_id;
              }

              // Handle Meta WhatsApp message delivery/read status ticks (`sent`, `delivered`, `read`, `failed`)
              if (val?.statuses && val.statuses.length > 0) {
                for (const st of val.statuses) {
                  if (st.status === "failed") {
                    console.warn(
                      `[whatsapp:status] Outbound message ${st.id} to ${st.recipient_id} failed.`,
                    );
                  }
                }
              }

              // Handle Coexistence `message_echoes` / `smb_message_echoes` (Vendor replied from mobile app or companion device)
              const allEchoes = [
                ...(val?.message_echoes ?? []),
                ...(val?.smb_message_echoes ?? []),
              ];
              for (const echo of allEchoes) {
                if (echo.text?.body) {
                  await engine.recordVendorManualReplyInBuyerThread(
                    echo.text.body,
                  );
                }
              }

              if (change.field === "smb_app_state_sync") {
                console.log(
                  "[caterlog:webhook] Received smb_app_state_sync (WhatsApp Business app contact sync event).",
                );
              }
              // Handle inbound messages (Vendor Keyword CLI or Buyer Inquiry)
              for (const msg of val?.messages ?? []) {
                const rawFrom = msg.from ?? msg.from_user_id ?? "";
                const fromPhone = rawFrom
                  ? rawFrom.startsWith("+")
                    ? rawFrom
                    : `+${rawFrom}`
                  : "";

                // Super Admin & Vendor WhatsApp Buyer Blocklist (`BlockedWhatsappUser`)
                if (isDatabaseMode && fromPhone) {
                  void touchVendorWebhookHealthDb(engine.vendor.id);
                  const isBlocked = await isWhatsappPhoneBlocked(
                    fromPhone,
                    engine.vendor.id,
                  );
                  if (isBlocked) {
                    continue;
                  }
                  const vendorFlags = await getVendorAdminFlags({
                    vendorId: engine.vendor.id,
                  });
                  if (vendorFlags?.storePaused) {
                    await engine.whatsapp
                      .sendTextMessage({
                        toPhone: fromPhone,
                        text: `⚠️ *${engine.vendor.businessName}* is temporarily unavailable and not accepting new orders right now. Please check back later.`,
                      })
                      .catch(() => {});
                    continue;
                  }
                }

                // Inbound WhatsApp audio/voice message: ONLY alert the store owner that there is a message
                if (
                  msg.audio &&
                  (msg.audio.id || msg.audio.url || msg.audio.link)
                ) {
                  await engine.alertOwnerOfCustomerMessage({
                    buyerPhone: fromPhone,
                    sourceChannel: "WHATSAPP",
                  });
                  await engine.flushPersistence();
                  continue;
                }

                // Handle text messages, image captions, and WhatsApp interactive button/list replies
                const text =
                  msg.text?.body ??
                  msg.image?.caption ??
                  msg.interactive?.button_reply?.id ??
                  msg.interactive?.button_reply?.title ??
                  msg.interactive?.list_reply?.id ??
                  msg.interactive?.list_reply?.title ??
                  "";
                if (!text) continue;

                const cleanVendorPhone = engine.vendor.whatsappPhone.replace(
                  /\+/g,
                  "",
                );
                const cleanFromPhone = fromPhone.replace(/\+/g, "");

                // Extract attached product photo/media from WhatsApp payload if present
                let attachedImageUrl: string | undefined = undefined;
                let attachedImagePhash: string | undefined = undefined;
                const apiBase =
                  process.env.API_BASE_URL || "http://localhost:4000";

                if (msg.image) {
                  if (msg.image.id) {
                    try {
                      const downloaded = await engine.whatsapp.downloadMedia(
                        msg.image.id,
                      );
                      if (downloaded) {
                        const saved = await mediaStore.saveMedia({
                          buffer: downloaded.buffer,
                          contentType: downloaded.contentType,
                          mediaId: msg.image.id,
                        });
                        attachedImageUrl = `${apiBase}/api/v1/media/${encodeURIComponent(saved.mediaId)}`;
                        attachedImagePhash = saved.phash;
                      }
                    } catch (err) {
                      console.error(
                        "[whatsapp:media] Failed to download media from Meta:",
                        err,
                      );
                    }
                    if (!attachedImageUrl) {
                      attachedImageUrl = `${apiBase}/api/v1/media/${encodeURIComponent(msg.image.id)}`;
                    }
                  } else if (msg.image.url || msg.image.link) {
                    const rawUrl = (msg.image.url || msg.image.link)!;
                    try {
                      const saved = await mediaStore.saveFromUrl(rawUrl);
                      if (saved) {
                        attachedImageUrl = `${apiBase}/api/v1/media/${encodeURIComponent(saved.mediaId)}`;
                        attachedImagePhash = saved.phash;
                      } else {
                        attachedImageUrl = rawUrl;
                      }
                    } catch {
                      attachedImageUrl = rawUrl;
                    }
                  }
                }

                // Also check if text contained an image URL directly
                if (!attachedImageUrl) {
                  const embeddedMatch = text.match(
                    /https?:\/\/[^\s,]+\.(?:jpg|jpeg|png|webp|gif)(?:\?[^\s,]*)?/i,
                  );
                  if (embeddedMatch) {
                    attachedImageUrl = embeddedMatch[0];
                    try {
                      const saved =
                        await mediaStore.saveFromUrl(attachedImageUrl);
                      if (saved) {
                        attachedImageUrl = `${apiBase}/api/v1/media/${encodeURIComponent(saved.mediaId)}`;
                        attachedImagePhash = saved.phash;
                      }
                    } catch {}
                  }
                }

                if (cleanFromPhone === cleanVendorPhone) {
                  // If the message is an explicit vendor keyword command (#help, sales, stock, ship, discount, reply, resume, etc.),
                  // execute store owner admin CLI.
                  const cmd = parseVendorWhatsAppCommand(text);
                  if (
                    cmd.type !== "UNKNOWN_COMMAND" ||
                    text.trim().startsWith("#")
                  ) {
                    await engine.handleVendorWhatsAppKeyword(
                      text,
                      attachedImageUrl,
                      attachedImagePhash,
                    );
                  } else {
                    // Check if a customer is currently awaiting assistance or vendor is in active assistance mode
                    const needsAssistSession = Array.from(
                      engine.buyerSessions.values(),
                    ).find(
                      (s) =>
                        s.state === "NEEDS_ASSISTANCE" ||
                        s.state === "ASSISTING",
                    );
                    if (needsAssistSession) {
                      await engine.recordVendorManualReplyInBuyerThread(
                        text,
                        needsAssistSession.buyerPhone,
                      );
                    } else {
                      await engine.handleBuyerWhatsAppInquiry({
                        buyerPhone: fromPhone,
                        text,
                        quotedStatusImagePhash: attachedImagePhash,
                        attachedImageUrl,
                      });
                    }
                  }
                } else {
                  // All other phone numbers are customer shoppers
                  await engine.handleBuyerWhatsAppInquiry({
                    buyerPhone: fromPhone,
                    text,
                    quotedStatusImagePhash: attachedImagePhash,
                    attachedImageUrl,
                  });
                  // Sync WhatsApp buyer's active cart into PostgreSQL ActiveCartHold so Web Storefronts
                  // and all Resellers see their held stock in real time!
                  if (isDatabaseMode) {
                    const waSession = engine.buyerSessions.get(fromPhone);
                    const waCartItems = (waSession?.cart ?? [])
                      .filter((c) => Boolean(c.productSku) && c.quantity > 0)
                      .map((c) => ({
                        productSku: c.productSku,
                        quantity: c.quantity,
                        variantKey: c.variantId || "",
                      }));
                    await syncShopperCartHoldsDb({
                      engine,
                      sessionKey: `wa:${fromPhone}`,
                      channel: "WHATSAPP",
                      items: waCartItems,
                    });
                  }
                }
              }
            }
          }
          // Always persist buyerSessions, chat messages, and orders BEFORE returning 200 OK
          // so serverless containers never drop state mid-conversation.
          await engine.flushPersistence();
        };

        // Always await completion before responding 200 OK on Vercel serverless (up to 18s safety cap).
        // Returning 200 OK early at 2.2s caused Vercel to freeze/kill the Lambda mid-reply!
        const processingPromise = processInboundWebhook().catch((err) => {
          console.error("[caterlog:whatsapp-webhook] Processing error:", err);
        });

        await Promise.race([
          processingPromise,
          new Promise<void>((resolve) => setTimeout(resolve, 18_000)),
        ]);

        return sendJson(res, 200, { status: "acknowledged" });
      }

      // 6. Monnify Payment Webhook (`POST /webhooks/monnify`) — Principle 10.2
      if (req.method === "POST" && path === "/webhooks/monnify") {
        const rawBody = await readRawBody(req);
        const signature = req.headers["monnify-signature"];
        if (
          typeof signature !== "string" ||
          !engine.monnify.verifyWebhookSignature(rawBody, signature)
        ) {
          return sendJson(res, 401, {
            error: "Invalid Monnify webhook signature.",
          });
        }

        const parsed = JSON.parse(rawBody || "{}") as {
          eventType?: string;
          eventData?: { transactionReference?: string };
        };

        if (parsed.eventType && parsed.eventType !== "SUCCESSFUL_TRANSACTION") {
          return sendJson(res, 200, {
            status: "ignored",
            eventType: parsed.eventType,
          });
        }

        const txRef = parsed.eventData?.transactionReference;
        if (!txRef) {
          return sendJson(res, 400, {
            error: "Missing eventData.transactionReference",
          });
        }

        const result = await engine.reconcileMonnifyWebhook({
          rawBody,
          signatureHeader: signature,
          providerTransactionRef: txRef,
        });

        return sendJson(res, 200, {
          status: "reconciled",
          orderShortCode: result.order.shortCode,
          reconciliationStatus: result.status,
        });
      }

      // 6b. WhatsApp & Product Media Proxy (`GET /api/v1/media/:mediaId`)
      if (req.method === "GET" && path.startsWith("/api/v1/media/")) {
        const mediaId = decodeURIComponent(path.replace("/api/v1/media/", ""));

        // 1. Check local media store cache/disk
        const cached = mediaStore.getMedia(mediaId);
        if (cached) {
          res.writeHead(200, {
            "Access-Control-Allow-Origin": "*",
            "Content-Type": cached.contentType,
            "Cache-Control": "public, max-age=86400",
          });
          res.end(cached.buffer);
          return;
        }

        // 2. Try proxying / downloading original media from Meta Cloud API
        try {
          const downloaded = await engine.whatsapp.downloadMedia(mediaId);
          if (downloaded) {
            const saved = await mediaStore.saveMedia({
              buffer: downloaded.buffer,
              contentType: downloaded.contentType,
              mediaId,
            });
            res.writeHead(200, {
              "Access-Control-Allow-Origin": "*",
              "Content-Type": saved.contentType,
              "Cache-Control": "public, max-age=86400",
            });
            res.end(saved.buffer);
            return;
          }
        } catch (err) {
          console.error(
            "[caterlog:media-proxy] Failed to proxy media from Meta:",
            err,
          );
        }

        // 3. Clean SVG placeholder when image is genuinely absent (NEVER redirect to random Unsplash)
        res.writeHead(200, {
          "Access-Control-Allow-Origin": "*",
          "Content-Type": "image/svg+xml",
          "Cache-Control": "public, max-age=3600",
        });
        res.end(
          `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400" fill="#f8fafc"><rect width="400" height="400" rx="16" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2"/><g transform="translate(140, 130)" fill="#94a3b8"><path d="M60 10a20 20 0 100 40 20 20 0 000-40zM10 110h100l-30-40-20 25-15-18-35 33z"/></g><text x="200" y="270" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,sans-serif" font-size="14" font-weight="600" fill="#64748b" text-anchor="middle">Original Photo Unavailable</text></svg>`,
        );
        return;
      }

      // 6c. Media Upload Endpoint (`POST /api/v1/media/upload`)
      // Automatically persists to Neon/S3 Object Storage when configured, with local mediaStore fallback
      if (req.method === "POST" && path === "/api/v1/media/upload") {
        const body = JSON.parse(await readRawBody(req)) as {
          dataUrl: string;
          mediaId?: string;
        };
        if (!body.dataUrl) {
          throw new HttpError(400, "dataUrl is required for media upload.");
        }
        const saved = await mediaStore.saveDataUrl(body.dataUrl, body.mediaId);
        if (!saved) {
          throw new HttpError(400, "Invalid base64 dataUrl format.");
        }

        let resolvedUrl: string | null = null;
        if (
          process.env.AWS_ENDPOINT_URL_S3 &&
          process.env.AWS_ACCESS_KEY_ID &&
          process.env.AWS_SECRET_ACCESS_KEY
        ) {
          try {
            const match = body.dataUrl.match(/^data:([^;]+);base64,(.+)$/);
            if (match && match[2]) {
              const ext = (saved.contentType.split("/")[1] || "jpg").replace(/[^a-z0-9]/gi, "");
              const key = `vendors/${engine.vendor.slug || "shared"}/${saved.mediaId}.${ext}`;
              const uploaded = await uploadObjectToNeonBucket({
                key,
                body: Buffer.from(match[2], "base64"),
                contentType: saved.contentType,
              });
              const publicCdnBase = process.env.MEDIA_PUBLIC_BASE_URL?.replace(/\/+$/, "");
              if (uploaded && publicCdnBase) {
                resolvedUrl = `${publicCdnBase}/${key}`;
              } else if (uploaded?.presignedUrl) {
                resolvedUrl = uploaded.presignedUrl;
              }
            }
          } catch (err) {
            console.warn("[media:upload] Object storage fallback to mediaStore:", err);
          }
        }

        const apiBase = process.env.API_BASE_URL || "http://localhost:4000";
        return sendJson(res, 201, {
          mediaId: saved.mediaId,
          url: resolvedUrl || `${apiBase}/api/v1/media/${encodeURIComponent(saved.mediaId)}`,
          phash: saved.phash,
          contentType: saved.contentType,
          storage: resolvedUrl ? "object_storage" : "media_store",
        });
      }

      // 6d. Emergency Store Panic Button / Payout Freeze (`POST /api/v1/security/freeze` & `GET /security/freeze`)
      if (req.method === "POST" && path === "/api/v1/security/freeze") {
        const rawBody = await readRawBody(req);
        const body = (rawBody ? JSON.parse(rawBody) : {}) as { token?: string };
        const token = body.token || url.searchParams.get("token");
        // Allow either a signed emergency cancellation token OR an authenticated owner session
        if (!token && !authenticatedTenant) {
          throw new HttpError(401, "Authentication or emergency cancellation token is required.");
        }
        const effectiveToken = token || `session-freeze-${authenticatedTenant?.sessionId || Date.now()}`;
        const result = engine.emergencyFreezeStore(effectiveToken);
        await engine.flushPersistence();
        if (isDatabaseMode && requestToken) {
          await revokeAuthSession(requestToken);
          res.setHeader("Set-Cookie", buildClearSessionCookieHeader(isSecureRequest));
        }
        logAuditEvent({
          level: "warn",
          event: "security.emergency_freeze",
          vendorId: engine.vendor.id,
          vendorSlug: engine.vendor.slug,
          actorEmail: authenticatedTenant?.email,
          ipAddress: clientIp,
        });
        return sendJson(res, 200, {
          status: "frozen",
          message: result.message,
          state: engine.serializeState(),
        });
      }

      if (
        req.method === "GET" &&
        (path === "/security/freeze" || path === "/api/v1/security/freeze")
      ) {
        const token = url.searchParams.get("token");
        if (token) {
          engine.emergencyFreezeStore(token);
        }
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(`<!DOCTYPE html>
<html>
<head><title>Caterlog Store Frozen</title><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #fef2f2; color: #991b1b; text-align: center; padding: 20px;">
  <div>
    <h1 style="font-size: 24px; margin-bottom: 8px;">🛑 Store Security Lockdown Activated</h1>
    <p style="font-size: 14px; max-width: 480px; margin: 0 auto 16px; color: #7f1d1d;">All payouts have been frozen, pending bank account modifications discarded, and all active login sessions terminated.</p>
    <p style="font-size: 13px; color: #b91c1c;">Contact Caterlog Security: <a href="mailto:security@caterlog.store" style="color: #991b1b; font-weight: bold;">security@caterlog.store</a></p>
  </div>
</body>
</html>`);
        return;
      }

      // -----------------------------------------------------------------------
      // AUTHENTICATION & RBAC GUARD: All /api/v1/vendor/* endpoints require an active session
      // (either PostgreSQL-backed `authenticatedTenant` or legacy in-memory session)
      // and enforce role-based permissions for staff sub-accounts.
      // -----------------------------------------------------------------------
      if (path.startsWith("/api/v1/vendor/")) {
        const rbacRule = resolveRouteRbacPermission(req.method, path);
        if (!authenticatedTenant) {
          requireVendorSession(
            engine,
            req,
            rbacRule?.permission,
            rbacRule?.label,
          );
          if (rbacRule) {
            enforceStaffPermission(
              engine,
              req,
              rbacRule.permission,
              rbacRule.label,
            );
          }
        }
      }

      // 7. Dashboard REST API: Full Vendor State (`GET /api/v1/vendor/state`)
      if (req.method === "GET" && path === "/api/v1/vendor/state") {
        // Sync from PostgreSQL only when explicitly requested (TenantEnginePool already syncs stale/invalidated engines)
        if (
          isDatabaseMode &&
          (url.searchParams.get("refresh") === "true" ||
            url.searchParams.get("sync") === "true")
        ) {
          await engine.syncFromDatabase();
        }
        return sendJson(res, 200, engine.serializeState());
      }

      // 7a. Dashboard REST API: Explicit Database-to-Dashboard Sync (`POST /api/v1/vendor/sync`)
      if (req.method === "POST" && path === "/api/v1/vendor/sync") {
        await engine.syncFromDatabase();
        return sendJson(res, 200, engine.serializeState());
      }

      // 7b. Dashboard REST API: Analytics Breakdown (`GET /api/v1/vendor/analytics?range=today|week|month`)
      if (req.method === "GET" && path === "/api/v1/vendor/analytics") {
        const requested = url.searchParams.get("range");
        const range =
          requested === "today" || requested === "week" || requested === "month"
            ? requested
            : "month";
        return sendJson(res, 200, {
          range,
          ...engine.getAnalyticsBreakdown(range),
        });
      }

      // 8. Dashboard REST API: Update Settings (`PATCH /api/v1/vendor/settings`)
      if (req.method === "PATCH" && path === "/api/v1/vendor/settings") {
        const body = JSON.parse(await readRawBody(req)) as {
          copilotMode?: "COPILOT" | "FULL_AUTO" | "MANUAL";
          copilotIdleSeconds?: number;
          reservationTtlMinutes?: number;
        };
        engine.updateSettings(body);
        await engine.flushPersistence();
        return sendJson(res, 200, engine.serializeState());
      }

      // 8a. Dashboard REST API: Update Profile (`PATCH /api/v1/vendor/profile`)
      if (req.method === "PATCH" && path === "/api/v1/vendor/profile") {
        const body = JSON.parse(await readRawBody(req)) as {
          businessName?: string;
          role?:
            | "reseller"
            | "starter"
            | "growth"
            | "pro"
            | "vendor"
            | "supplier";
          whatsappPhone?: string;
          instagramHandle?: string;
          baseState?: string;
          baseCity?: string;
        };
        engine.updateVendorProfile(body);
        await engine.flushPersistence();
        return sendJson(res, 200, engine.serializeState());
      }

      // 8a-2. Dashboard REST API: Update Social Channel Connections (`POST /api/v1/vendor/channels` or `PATCH /api/v1/vendor/channels`)
      if (
        (req.method === "POST" || req.method === "PATCH") &&
        path === "/api/v1/vendor/channels"
      ) {
        const body = JSON.parse(await readRawBody(req)) as {
          instagramHandle?: string;
          instagramConnected?: boolean;
          instagramBusinessId?: string;
          facebookPageName?: string;
          facebookPageId?: string;
          facebookConnected?: boolean;
        };
        engine.updateSocialChannelConfig(body);
        await engine.flushPersistence();
        return sendJson(res, 200, engine.serializeState());
      }

      // 8a-3. Dashboard REST API: Step-by-Step Social Business Connection & Catalog Sync (`POST /api/v1/vendor/social-accounts/sync`)
      if (
        req.method === "POST" &&
        path === "/api/v1/vendor/social-accounts/sync"
      ) {
        const body = JSON.parse(await readRawBody(req)) as {
          platform: "WHATSAPP" | "INSTAGRAM" | "FACEBOOK";
          connected: boolean;
          handleOrPhone: string;
          businessAssetId?: string;
          businessPortfolioName?: string;
          syncCatalogToSocial?: boolean;
          importSocialBuyersToCrm?: boolean;
          copilotAutoReply?: boolean;
          importSampleProductsFromSocial?: boolean;
        };
        if (!body.platform) {
          throw new HttpError(
            400,
            "Social platform (WHATSAPP, INSTAGRAM, or FACEBOOK) is required.",
          );
        }
        const syncResult = await engine.connectAndSyncSocialAccount(body);
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "synced",
          ...syncResult,
          state: engine.serializeState(),
        });
      }

      // 8a-4. Dashboard REST API: Update Feature Toggles (`PATCH /api/v1/vendor/features`)
      if (
        (req.method === "PATCH" ||
          req.method === "PUT" ||
          req.method === "POST") &&
        path === "/api/v1/vendor/features"
      ) {
        const body = JSON.parse(await readRawBody(req)) as Partial<
          import("./runtime-types.ts").RuntimeFeatureFlags
        > & { securityPin?: string };
        const { securityPin, ...flagUpdates } = body;

        const requiresSecurityPin =
          flagUpdates.requirePasskeyForWithdrawals === false ||
          flagUpdates.requireSmsOtpOnNewDevice === false ||
          Boolean(securityPin && String(securityPin).trim().length > 0);

        if (requiresSecurityPin) {
          await verifyVendorSecurityPin({
            vendorId: engine.vendor.id,
            pin: securityPin,
          });
        }

        const featureFlags = engine.updateFeatureFlags(flagUpdates);
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "updated",
          featureFlags,
          state: engine.serializeState(),
        });
      }

      // 8b-booking-pay. Pay & Confirm Supplier Advance Booking via Business Wallet, Card, or Bank Transfer
      if (
        req.method === "POST" &&
        path === "/api/v1/vendor/bookings/pay-and-confirm"
      ) {
        const body = JSON.parse(await readRawBody(req)) as {
          paymentMethod: "WALLET_BALANCE" | "CARD" | "BANK_TRANSFER";
          supplierName: string;
          supplierSlug: string;
          supplierPhone?: string;
          productSku: string;
          productName: string;
          quantity: number;
          targetDeliveryDate: string;
          totalAmountNaira: number;
          depositRequiredNaira: number;
          depositPercent: number;
          clientType?: "CORPORATE" | "RESELLER_NETWORK";
          paymentReference?: string;
          cardLast4?: string;
          notes?: string;
        };

        const amountDue = Math.max(0, Number(body.depositRequiredNaira) || 0);
        if (amountDue <= 0) {
          throw new HttpError(400, "A valid upfront payment amount is required to confirm a booking.");
        }

        let verifiedRef = (body.paymentReference || "").trim();

        if (body.paymentMethod === "WALLET_BALANCE") {
          const serialized = engine.serializeState();
          const totalWithdrawn = (serialized.payoutWithdrawals || []).reduce(
            (sum: number, w: { amountNaira?: number }) =>
              sum + Number(w.amountNaira || 0),
            0,
          );
          const availNaira = Math.max(
            0,
            Number(serialized.analytics?.paidGrossNaira ?? 0) - totalWithdrawn,
          );
          if (availNaira < amountDue) {
            throw new HttpError(
              400,
              `Insufficient business balance. Available: ₦${availNaira.toLocaleString()}, Required: ₦${amountDue.toLocaleString()}. Pay with Card or Bank Transfer instead.`,
            );
          }
          const debit = engine.recordWithdrawal({
            amountNaira: amountDue,
            bankName: `Booking Escrow (${body.supplierName})`,
            accountNumber: body.supplierSlug || "ESCROW",
          });
          verifiedRef = debit.reference;
        } else if (body.paymentMethod === "CARD") {
          verifiedRef = `MNFY-CARD-${body.cardLast4 || "XXXX"}-${Date.now().toString(36).toUpperCase()}`;
        } else {
          if (verifiedRef.length < 5) {
            throw new HttpError(
              400,
              "Please enter a valid bank transfer reference (at least 5 characters).",
            );
          }
        }

        const booking = engine.saveWholesaleBooking({
          clientName: `Supplier Booking → ${body.supplierName}`,
          clientPhone: body.supplierPhone || "",
          clientType: body.clientType || "CORPORATE",
          channel: "PORTAL",
          productSku: body.productSku,
          quantity: body.quantity,
          targetDeliveryDate: body.targetDeliveryDate,
          depositRequiredNaira: amountDue,
          depositPaidNaira: amountDue,
          totalAmountNaira: body.totalAmountNaira,
          status: "DEPOSIT_PAID",
          notes: [
            `Paid via ${body.paymentMethod} (${verifiedRef})`,
            `Supplier: ${body.supplierName} (${body.supplierSlug})`,
            `Item: ${body.productName}`,
            `Upfront Paid (${body.depositPercent}%): ₦${amountDue.toLocaleString()}`,
            body.notes?.trim(),
          ]
            .filter(Boolean)
            .join(" | "),
        });

        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "confirmed",
          paymentMethod: body.paymentMethod,
          paymentReference: verifiedRef,
          booking,
          state: engine.serializeState(),
        });
      }

      // 8b. Dashboard REST API: Secure Fund Withdrawal (`POST /api/v1/vendor/withdraw`)
      if (req.method === "POST" && path === "/api/v1/vendor/withdraw") {
        if (isDatabaseMode) {
          const platformSettings = await getPlatformSettings();
          if (platformSettings.pausePayouts) {
            throw new HttpError(
              503,
              "Withdrawals temporarily paused for maintenance.",
            );
          }
        }
        const body = JSON.parse(await readRawBody(req)) as {
          amountNaira: number;
          bankName?: string;
          accountNumber?: string;
          securityCode?: string;
          pin?: string;
        };

        if (body.pin) {
          await engine.verifyTransactionPin(body.pin);
        } else if (body.securityCode && body.securityCode.trim().length === 6) {
          const isValid = await engine.verifyOtpAsync(
            engine.vendor.whatsappPhone,
            body.securityCode,
            "WITHDRAWAL",
          );
          if (!isValid) {
            throw new HttpError(
              401,
              "Invalid or expired 6-digit withdrawal security code. Please check WhatsApp.",
            );
          }
        } else {
          throw new HttpError(
            400,
            "A 6-digit Transaction PIN or WhatsApp security code is required to authorize fund withdrawal.",
          );
        }

        const withdrawal = engine.recordWithdrawal({
          amountNaira: body.amountNaira,
          bankName: body.bankName,
          accountNumber: body.accountNumber,
        });
        await engine.flushPersistence();
        const withdrawAmountKobo = nairaToKobo(body.amountNaira || 0);
        await engine.whatsapp.sendTextMessage({
          toPhone: engine.vendor.whatsappPhone,
          text: `💸 *Settlement Payout Dispatched:*\nAmount: *${formatNaira(withdrawAmountKobo)}*\nBank: *${withdrawal.bankName}* (\`${withdrawal.accountNumber}\`)\nReference: \`${withdrawal.reference}\`\n\n_Funds will reflect in your verified settlement account within 10 minutes._`,
          vendorPhoneId: engine.vendor.whatsappPhoneId,
        });

        return sendJson(res, 200, {
          status: "dispatched",
          amountNaira: body.amountNaira,
          bankName: withdrawal.bankName,
          accountNumber: withdrawal.accountNumber,
          reference: withdrawal.reference,
          message:
            "Withdrawal successfully authorized and queued for bank settlement.",
          state: engine.serializeState(),
        });
      }

      // 8c. Dashboard REST API: Update Sensitive Settings with 6-Digit Code (`POST /api/v1/vendor/settings/secure`)
      if (req.method === "POST" && path === "/api/v1/vendor/settings/secure") {
        const body = JSON.parse(await readRawBody(req)) as {
          securityCode: string;
          businessName?: string;
          notifyPhone?: string;
        };
        if (!body.securityCode || body.securityCode.trim().length !== 6) {
          throw new HttpError(
            400,
            "A 6-digit WhatsApp security code is required to modify account settings.",
          );
        }
        const isValid = await engine.verifyOtpAsync(
          engine.vendor.whatsappPhone,
          body.securityCode,
          "SETTINGS",
        );
        if (!isValid) {
          throw new HttpError(
            401,
            "Invalid or expired 6-digit security code. Please check WhatsApp.",
          );
        }

        engine.updateVendorSettings({
          businessName: body.businessName,
          notifyPhone: body.notifyPhone,
        });
        await engine.flushPersistence();

        return sendJson(res, 200, {
          status: "updated",
          vendor: engine.vendor,
          state: engine.serializeState(),
          message: "Sensitive account settings updated successfully.",
        });
      }

      // 8d. Dashboard REST API: Initial Settlement Bank Account Linking (`POST /api/v1/vendor/bank`)
      if (req.method === "POST" && path === "/api/v1/vendor/bank") {
        const body = JSON.parse(await readRawBody(req)) as {
          bankCode: string;
          accountNumber: string;
          email?: string;
        };
        if (!body.bankCode || !body.accountNumber) {
          throw new HttpError(
            400,
            "Bank code and 10-digit account number are required.",
          );
        }

        // If an active account is already linked, reject un-cooled changes
        if (
          engine.vendor.bankAccountNumber &&
          engine.vendor.bankAccountNumber !==
            body.accountNumber.trim().replace(/\D/g, "")
        ) {
          throw new HttpError(
            400,
            "A verified payout account is already active. Modifying payout bank accounts requires step-up verification via /api/v1/vendor/bank/request-change with a 72-hour cooling-off freeze.",
          );
        }

        const result = await engine.linkVendorBankAccount(body);
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "linked",
          subAccountCode: result.subAccount.subAccountCode,
          bankName: result.vendor.bankName,
          accountNumber: result.vendor.bankAccountNumber,
          accountName: result.vendor.bankAccountName,
          state: engine.serializeState(),
        });
      }

      // 8d-2. Dashboard REST API: Request Payout Bank Account Change with 72h Cooling-off (`POST /api/v1/vendor/bank/request-change`)
      if (
        req.method === "POST" &&
        path === "/api/v1/vendor/bank/request-change"
      ) {
        const body = JSON.parse(await readRawBody(req)) as {
          bankCode: string;
          accountNumber: string;
          pin: string;
          otpCode: string;
        };
        if (
          !body.bankCode ||
          !body.accountNumber ||
          !body.pin ||
          !body.otpCode
        ) {
          throw new HttpError(
            400,
            "Bank code, account number, 6-digit transaction PIN, and WhatsApp OTP are all required.",
          );
        }
        if (isDatabaseMode) {
          const blacklisted = await checkPlatformBlacklist({
            bankAccountNum: body.accountNumber,
          });
          if (blacklisted.blacklisted) {
            throw new HttpError(
              403,
              "This payout bank account is restricted by Caterlog platform security policy.",
            );
          }
        }
        const result = await engine.requestPayoutAccountChange({
          bankCode: body.bankCode,
          accountNumber: body.accountNumber,
          pin: body.pin,
          otpCode: body.otpCode,
          requestorIp: req.socket.remoteAddress,
        });
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: result.status,
          bankName: result.bankName,
          accountNumber: result.accountNumber,
          accountName: result.accountName,
          effectiveAt: result.effectiveAt,
          cancelToken: result.cancelToken,
          state: engine.serializeState(),
        });
      }

      // 8d-3. Dashboard REST API: Apply Elapsed Bank Change (`POST /api/v1/vendor/bank/apply-pending`)
      if (
        req.method === "POST" &&
        path === "/api/v1/vendor/bank/apply-pending"
      ) {
        const applied = await engine.applyPendingBankUpdate();
        await engine.flushPersistence();
        return sendJson(res, 200, {
          applied,
          state: engine.serializeState(),
        });
      }

      // 8e. Dashboard REST API: Save Market Boost & Geographic Visibility (`PUT /api/v1/vendor/market-boost`)
      if (req.method === "PUT" && path === "/api/v1/vendor/market-boost") {
        const body = JSON.parse(await readRawBody(req));
        const listing = engine.saveMarketBoost(body);
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "saved",
          listing,
          state: engine.serializeState(),
        });
      }

      // 8e-2. Dashboard REST API: Market Boost Wholesale Pricing Preview (`GET /api/v1/vendor/market-boost/pricing`)
      if (
        req.method === "GET" &&
        path === "/api/v1/vendor/market-boost/pricing"
      ) {
        const reseller = url.searchParams.get("reseller") ?? undefined;
        return sendJson(res, 200, {
          reseller: reseller ?? "ALL_RESELLERS",
          catalog: engine.getMarketBoostWholesaleCatalog(reseller),
        });
      }

      // 8f-1. Dashboard REST API: Get Wholesale Suppliers with Geofence Filtering (`GET /api/v1/vendor/network/suppliers`)
      if (req.method === "GET" && path === "/api/v1/vendor/network/suppliers") {
        const targetState =
          url.searchParams.get("state") || engine.vendor.baseState || "Lagos";
        const targetLga =
          url.searchParams.get("lga") || engine.vendor.baseCity || undefined;
        const category = url.searchParams.get("category") || undefined;
        const deliverableOnly =
          url.searchParams.get("deliverableOnly") === "true";

        let filtered = engine.suppliers.map((sup) => {
          const geofence = isTerritoryDeliverable(sup, {
            state: targetState,
            lga: targetLga,
          });
          return {
            ...sup,
            geofence,
          };
        });

        if (category && category !== "All Categories") {
          filtered = filtered.filter((s) =>
            s.category.toLowerCase().includes(category.toLowerCase()),
          );
        }
        if (deliverableOnly) {
          filtered = filtered.filter((s) => s.geofence.deliverable);
        }

        return sendJson(res, 200, {
          status: "success",
          territory: { state: targetState, lga: targetLga },
          total: filtered.length,
          suppliers: filtered,
        });
      }

      // 8f. Dashboard REST API: Mirror Supplier Catalog (`POST /api/v1/vendor/network/mirror`)
      if (req.method === "POST" && path === "/api/v1/vendor/network/mirror") {
        const body = JSON.parse(await readRawBody(req)) as {
          supplierIdOrSlug: string;
          productSkus?: string[];
          defaultMarkupBps?: number;
          status?: "ACTIVE" | "PAUSED";
        };
        if (!body.supplierIdOrSlug) {
          throw new HttpError(400, "supplierIdOrSlug is required.");
        }
        // Always refresh live Growth & Pro/Concierge suppliers from Neon before mirroring so newly added stores are never "not found"
        if (isDatabaseMode) {
          const liveSuppliers = await listPublishedNetworkSuppliers(
            engine.vendor.id,
          );
          engine.suppliers = liveSuppliers;
        }
        const result = engine.mirrorSupplierCatalog(body);
        await engine.flushPersistence();
        if (isDatabaseMode && result.mirroredProducts.length > 0) {
          await syncResellerProductListingsDb({
            resellerVendorId: engine.vendor.id,
            resellerUserId: authenticatedTenant?.userId,
            supplierVendorId: result.mirror.supplierId,
            mirroredProducts: result.mirroredProducts,
          });
        }
        return sendJson(res, 200, {
          status: "mirrored",
          mirror: result.mirror,
          mirroredProductsCount: result.mirroredProducts.length,
          state: engine.serializeState(),
        });
      }

      // 8g. Dashboard REST API: Create Payment Link (`POST /api/v1/vendor/payment-links`)
      if (req.method === "POST" && path === "/api/v1/vendor/payment-links") {
        const body = JSON.parse(await readRawBody(req)) as {
          customerName?: string;
          customerPhone?: string;
          productSku?: string;
          description?: string;
          amountNaira: number | string;
        };
        const link = engine.createPaymentLink(body);
        await engine.flushPersistence();
        return sendJson(res, 201, {
          status: "created",
          link: {
            ...link,
            amountNaira: Number(link.amountKobo) / 100,
            amountFormatted: formatNaira(link.amountKobo),
          },
          state: engine.serializeState(),
        });
      }

      // 8h. Dashboard REST API: Delete Payment Link (`DELETE /api/v1/vendor/payment-links/:slug`)
      if (
        req.method === "DELETE" &&
        path.startsWith("/api/v1/vendor/payment-links/")
      ) {
        const slug = decodeURIComponent(
          path.replace("/api/v1/vendor/payment-links/", ""),
        );
        engine.deletePaymentLink(slug);
        await engine.flushPersistence();
        return sendJson(res, 200, engine.serializeState());
      }

      // 8i. Dashboard REST API: Update Settlement Split Rule (`PUT /api/v1/vendor/split-rules`)
      if (req.method === "PUT" && path === "/api/v1/vendor/split-rules") {
        const body = JSON.parse(await readRawBody(req)) as {
          name?: string;
          supplierSubAccountCode?: string;
          supplierShareBps: number;
          resellerShareBps: number;
          platformFeeBps?: number;
        };
        const rule = engine.saveSplitRule(body);
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "updated",
          rule,
          state: engine.serializeState(),
        });
      }

      // 8j. Dashboard REST API: Submit KYC Verification (`POST /api/v1/vendor/kyc`)
      if (req.method === "POST" && path === "/api/v1/vendor/kyc") {
        const body = JSON.parse(await readRawBody(req)) as {
          businessName: string;
          cacNumber: string;
          tinNumber?: string;
          businessAddress?: string;
          businessCategory?: string;
          bankCode: string;
          bankName?: string;
          accountNumber: string;
          resolvedAccountName: string;
          whatsappPhone?: string;
          instagramHandle?: string;
          cacDocumentUploaded?: boolean;
          idDocumentUploaded?: boolean;
          cacDocumentUrl?: string;
          idDocumentUrl?: string;
        };
        if (!body.cacNumber || !body.accountNumber) {
          throw new HttpError(
            400,
            "CAC number and 10-digit account number are required.",
          );
        }
        if (isDatabaseMode) {
          const blacklisted = await checkPlatformBlacklist({
            email: authenticatedTenant?.email,
            phone: body.whatsappPhone || engine.vendor.whatsappPhone,
            cacNumber: body.cacNumber,
            bankAccountNum: body.accountNumber,
            kycIdentityHash: body.tinNumber ? hashKycIdentity(body.tinNumber) : undefined,
          });
          if (blacklisted.blacklisted) {
            throw new HttpError(
              403,
              "KYC verification cannot be completed due to a platform restriction.",
            );
          }
        }
        const submission = engine.submitKyc(body);
        await engine.flushPersistence();
        if (isDatabaseMode && (body.cacDocumentUrl || body.idDocumentUrl)) {
          await saveKycDocumentUrlsDb(engine.vendor.id, {
            cacDocumentUrl: body.cacDocumentUrl,
            idDocumentUrl: body.idDocumentUrl,
          });
        }
        return sendJson(res, 200, {
          status: "submitted",
          submission,
          state: engine.serializeState(),
        });
      }

      // 8k. Dashboard REST API: Save/Invite Team Member (`POST /api/v1/vendor/team`)
      if (req.method === "POST" && path === "/api/v1/vendor/team") {
        const body = JSON.parse(await readRawBody(req)) as {
          name: string;
          email: string;
          phone?: string;
          role: string;
          status?: "Active" | "Invited" | "Suspended";
          canManageOrders?: boolean;
          canManageInventory?: boolean;
          canViewPayouts?: boolean;
          canProcessRefunds?: boolean;
          canOverrideCopilot?: boolean;
        };
        const member = engine.saveTeamMember(body);
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "saved",
          member,
          state: engine.serializeState(),
        });
      }

      // 8l. Dashboard REST API: Remove Team Member (`DELETE /api/v1/vendor/team/:id`)
      if (req.method === "DELETE" && path.startsWith("/api/v1/vendor/team/")) {
        const idOrEmail = decodeURIComponent(
          path.replace("/api/v1/vendor/team/", ""),
        );
        engine.deleteTeamMember(idOrEmail);
        await engine.flushPersistence();
        return sendJson(res, 200, engine.serializeState());
      }

      // 8m. Dashboard REST API: Sync Notifications (`POST /api/v1/vendor/notifications/sync`)
      if (
        req.method === "POST" &&
        path === "/api/v1/vendor/notifications/sync"
      ) {
        const body = JSON.parse(await readRawBody(req)) as {
          readKeys?: string[];
          dismissedKeys?: string[];
          markAllRead?: boolean;
        };
        engine.syncNotifications(body);
        await engine.flushPersistence();
        return sendJson(res, 200, engine.serializeState());
      }

      // 8n. Dashboard REST API: Upgrade Subscription (`POST /api/v1/vendor/subscription/upgrade`)
      if (
        req.method === "POST" &&
        path === "/api/v1/vendor/subscription/upgrade"
      ) {
        const body = JSON.parse(await readRawBody(req)) as {
          planId: "RESELLER" | "STARTER" | "GROWTH" | "PRO" | "FREE" | "SCALE";
          billingCycle?: "MONTHLY" | "ANNUALLY";
        };
        if (!body.planId) {
          throw new HttpError(400, "planId is required.");
        }
        const cycle = body.billingCycle || "MONTHLY";
        const subscription = engine.updateSubscription(body.planId, cycle);
        if (isDatabaseMode) {
          const settings = await getPlatformSettings();
          const dynPrice = computeDynamicTierPricing(body.planId, cycle, settings);
          subscription.priceUsd = dynPrice.amountUsd;
          subscription.priceNaira = dynPrice.amountNaira;
          subscription.platformFeeBps = settings.platformFeeBps;
          await recordSubscriptionInvoiceDb({
            vendorId: engine.vendor.id,
            accountUserId: authenticatedTenant?.userId,
            tier: body.planId,
            billingCycle: cycle,
          });
        }
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "upgraded",
          subscription,
          state: engine.serializeState(),
        });
      }

      // 8o. Dashboard REST API: Fast-Track Trust Tier (`POST /api/v1/vendor/trust-tier/fast-track`)
      if (
        req.method === "POST" &&
        path === "/api/v1/vendor/trust-tier/fast-track"
      ) {
        const body = JSON.parse(await readRawBody(req)) as {
          cacNumber?: string;
        };
        const trustTier = engine.fastTrackTrustTier(body.cacNumber);
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "fast_tracked",
          trustTier,
          state: engine.serializeState(),
        });
      }

      // 9. Dashboard REST API: Add Product (`POST /api/v1/vendor/products`)
      if (req.method === "POST" && path === "/api/v1/vendor/products") {
        const body = JSON.parse(await readRawBody(req)) as {
          skuCode?: string;
          name: string;
          description?: string;
          priceNaira: number | string;
          stockTotal?: number;
          category?: string;
          customFields?: Record<string, string>;
          primaryImageUrl?: string;
          variants?: Array<{
            id?: string;
            name: string;
            sku?: string;
            skuCode?: string;
            priceNaira?: number | string;
            stock?: number;
            stockTotal?: number;
          }>;
        };

        const mappedVariants = body.variants?.map((v) => ({
          id: v.id || crypto.randomUUID(),
          name: v.name,
          skuCode: (v.sku || v.skuCode || "").toUpperCase(),
          priceKobo:
            v.priceNaira !== undefined ? nairaToKobo(v.priceNaira) : undefined,
          stockTotal: Number(v.stock ?? v.stockTotal ?? 0),
          stockReserved: 0,
        }));

        let primaryImageUrl = body.primaryImageUrl;
        let imagePhash: string | undefined = undefined;
        if (primaryImageUrl && primaryImageUrl.startsWith("data:")) {
          const saved = await mediaStore
            .saveDataUrl(primaryImageUrl)
            .catch(() => null);
          if (saved) {
            imagePhash = saved.phash;
          }
          // Keep data URL directly in PostgreSQL so product images render reliably across
          // Vercel serverless cold starts and cross-origin Dashboard / Storefront deployments.
        }

        engine.addProduct({
          skuCode: body.skuCode,
          name: body.name,
          description: body.description,
          basePriceKobo: nairaToKobo(body.priceNaira),
          stockTotal: Number(body.stockTotal ?? 0),
          category: body.category,
          primaryImageUrl,
          imagePhash,
          variants: mappedVariants,
          customFields: body.customFields,
        });
        await engine.flushPersistence();
        return sendJson(res, 201, engine.serializeState());
      }

      // 9b. Dashboard REST API: Full Product/Variant Update (`PUT /api/v1/vendor/products/:sku`)
      if (req.method === "PUT" && path.startsWith("/api/v1/vendor/products/")) {
        const sku = decodeURIComponent(
          path.replace("/api/v1/vendor/products/", ""),
        );
        const body = JSON.parse(await readRawBody(req)) as {
          name?: string;
          description?: string;
          category?: string;
          priceNaira?: number | string;
          stockTotal?: number;
          primaryImageUrl?: string;
          customFields?: Record<string, string>;
          variants?: Array<{
            id?: string;
            name: string;
            sku?: string;
            skuCode?: string;
            priceNaira?: number | string;
            stock?: number;
            stockTotal?: number;
          }>;
        };

        let primaryImageUrl = body.primaryImageUrl;
        let imagePhash: string | undefined = undefined;
        if (primaryImageUrl && primaryImageUrl.startsWith("data:")) {
          const saved = await mediaStore
            .saveDataUrl(primaryImageUrl)
            .catch(() => null);
          if (saved) {
            imagePhash = saved.phash;
          }
          // Keep data URL directly in PostgreSQL so product images render reliably across
          // Vercel serverless cold starts and cross-origin Dashboard / Storefront deployments.
        }

        const mappedVariants = body.variants?.map((v) => ({
          id: v.id || crypto.randomUUID(),
          name: v.name,
          skuCode: (v.sku || v.skuCode || "").toUpperCase(),
          priceKobo:
            v.priceNaira !== undefined ? nairaToKobo(v.priceNaira) : undefined,
          stockTotal: Number(v.stock ?? v.stockTotal ?? 0),
          stockReserved: 0,
        }));

        const updated = engine.updateProduct(sku, {
          name: body.name,
          description: body.description,
          category: body.category,
          basePriceKobo:
            body.priceNaira !== undefined
              ? nairaToKobo(body.priceNaira)
              : undefined,
          stockTotal:
            body.stockTotal !== undefined ? Number(body.stockTotal) : undefined,
          primaryImageUrl,
          imagePhash,
          variants: mappedVariants,
          customFields: body.customFields,
        });
        if (!updated) {
          throw new HttpError(404, `Product SKU "${sku}" not found.`);
        }
        await engine.flushPersistence();
        if (isDatabaseMode) {
          void propagateSupplierProductUpdateToResellers(
            engine.vendor.id,
            engine.vendor.slug,
            sku,
            {
              name: updated.name,
              primaryImageUrl: updated.primaryImageUrl,
              galleryUrls: updated.customFields?.galleryUrls,
              stockTotal: updated.stockTotal,
            },
            tenantPool,
          );
        }
        return sendJson(res, 200, engine.serializeState());
      }

      // 10. Dashboard REST API: Update Stock (`PATCH /api/v1/vendor/products/:sku/stock`)
      if (
        req.method === "PATCH" &&
        path.startsWith("/api/v1/vendor/products/") &&
        path.endsWith("/stock")
      ) {
        const sku = decodeURIComponent(
          path.replace("/api/v1/vendor/products/", "").replace("/stock", ""),
        );
        const body = JSON.parse(await readRawBody(req)) as {
          stockTotal: number;
        };
        const updated = engine.updateProductStock(sku, Number(body.stockTotal));
        if (!updated) {
          throw new HttpError(404, `Product SKU "${sku}" not found.`);
        }
        await engine.flushPersistence();
        if (isDatabaseMode) {
          void propagateSupplierProductUpdateToResellers(
            engine.vendor.id,
            engine.vendor.slug,
            sku,
            {
              name: updated.name,
              primaryImageUrl: updated.primaryImageUrl,
              galleryUrls: updated.customFields?.galleryUrls,
              stockTotal: updated.stockTotal,
            },
            tenantPool,
          );
        }
        return sendJson(res, 200, engine.serializeState());
      }

      // 10a-impact. Dashboard REST API: Active Customer Cart Impact Check before Deleting Product (`GET /api/v1/vendor/products/:sku/cart-impact`)
      if (
        req.method === "GET" &&
        path.startsWith("/api/v1/vendor/products/") &&
        path.endsWith("/cart-impact")
      ) {
        const sku = decodeURIComponent(
          path
            .replace("/api/v1/vendor/products/", "")
            .replace("/cart-impact", ""),
        );
        const impact = await getActiveCartImpactForProductDb(
          engine.vendor.id,
          engine.vendor.slug,
          sku,
          engine,
        );
        return sendJson(res, 200, { sku, ...impact });
      }

      // 10b. Dashboard REST API: Delete Product (`DELETE /api/v1/vendor/products/:sku`)
      if (
        req.method === "DELETE" &&
        path.startsWith("/api/v1/vendor/products/")
      ) {
        const sku = decodeURIComponent(
          path.replace("/api/v1/vendor/products/", ""),
        );
        const deleted = engine.deleteProduct(sku);
        if (!deleted) {
          throw new HttpError(404, `Product SKU "${sku}" not found.`);
        }
        // Purge all active buyer sessions & storefront cart holds (vendor + resellers) so any
        // unpaid checkout for this item is immediately rejected, while paid orders remain intact.
        for (const bs of engine.buyerSessions.values()) {
          if (bs.cart && bs.cart.length > 0) {
            bs.cart = bs.cart.filter(
              (c) => (c.productSku || "").toUpperCase() !== sku.toUpperCase(),
            );
          }
        }
        await engine.flushPersistence();
        if (isDatabaseMode) {
          await purgeCartHoldsAndMirrorsForDeletedProduct(
            engine.vendor.slug,
            sku,
            tenantPool,
          );
        }
        return sendJson(res, 200, engine.serializeState());
      }

      // 11. Dashboard REST API: Upsert Shipping Zone (`POST /api/v1/vendor/shipping-zones`)
      if (req.method === "POST" && path === "/api/v1/vendor/shipping-zones") {
        const body = JSON.parse(await readRawBody(req)) as {
          name: string;
          feeNaira: number | string;
        };
        engine.upsertShippingZone(body.name, nairaToKobo(body.feeNaira));
        await engine.flushPersistence();
        return sendJson(res, 200, engine.serializeState());
      }

      // 12. Dashboard REST API: Delete Shipping Zone (`DELETE /api/v1/vendor/shipping-zones/:code`)
      if (
        req.method === "DELETE" &&
        path.startsWith("/api/v1/vendor/shipping-zones/")
      ) {
        const code = Number.parseInt(
          path.replace("/api/v1/vendor/shipping-zones/", ""),
          10,
        );
        if (!Number.isInteger(code)) {
          throw new HttpError(400, "Shipping zone code must be an integer.");
        }
        const deleted = engine.deleteShippingZone(code);
        if (!deleted) {
          throw new HttpError(404, `Active shipping zone #${code} not found.`);
        }
        await engine.flushPersistence();
        return sendJson(res, 200, engine.serializeState());
      }

      // 13. Dashboard REST API: Upsert Discount (`POST /api/v1/vendor/discounts`)
      if (req.method === "POST" && path === "/api/v1/vendor/discounts") {
        const body = JSON.parse(await readRawBody(req)) as {
          code: string;
          type: "PERCENTAGE" | "FLAT_KOBO";
          value: number; // percentage e.g. 10, or Naira e.g. 5000
          minOrderNaira?: number;
          maxUses?: number | null;
          expiresAt?: string;
        };
        const koboOrBps =
          body.type === "PERCENTAGE"
            ? BigInt(Math.round(Number(body.value) * 100))
            : nairaToKobo(body.value);
        engine.upsertDiscount({
          code: body.code,
          type: body.type,
          value: koboOrBps,
          minOrderKobo:
            body.minOrderNaira !== undefined && Number(body.minOrderNaira) > 0
              ? nairaToKobo(body.minOrderNaira)
              : 0n,
          maxUses:
            body.maxUses !== undefined
              ? body.maxUses === null || Number(body.maxUses) <= 0
                ? null
                : Math.round(Number(body.maxUses))
              : undefined,
          expiresAt: body.expiresAt ? new Date(body.expiresAt) : undefined,
        });
        await engine.flushPersistence();
        return sendJson(res, 200, engine.serializeState());
      }

      // 13b. Dashboard REST API: Apply or Clear Strike-Through Flash Sale (`POST /api/v1/vendor/products/flash-sale`)
      if (
        req.method === "POST" &&
        path === "/api/v1/vendor/products/flash-sale"
      ) {
        const body = JSON.parse(await readRawBody(req)) as {
          action: "APPLY" | "CLEAR";
          discountPercent?: number;
          scope: "ALL" | "CATEGORY" | "PRODUCTS";
          targetCategory?: string;
          targetSkus?: string[];
          label?: string;
        };
        const result = engine.applyFlashSale(body);
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "updated",
          affectedCount: result.affectedCount,
          state: engine.serializeState(),
        });
      }

      // 14. Dashboard REST API: Deactivate Discount (`DELETE /api/v1/vendor/discounts/:code`)
      if (
        req.method === "DELETE" &&
        path.startsWith("/api/v1/vendor/discounts/")
      ) {
        const code = decodeURIComponent(
          path.replace("/api/v1/vendor/discounts/", ""),
        );
        const deactivated = engine.deactivateDiscount(code);
        if (!deactivated) {
          throw new HttpError(404, `Active discount code "${code}" not found.`);
        }
        await engine.flushPersistence();
        return sendJson(res, 200, engine.serializeState());
      }

      // 14b. Dashboard REST API: Manual Order & POS Invoice Creator (`POST /api/v1/vendor/orders/manual`)
      if (req.method === "POST" && path === "/api/v1/vendor/orders/manual") {
        const body = JSON.parse(await readRawBody(req)) as Parameters<
          typeof engine.createManualVendorOrder
        >[0];
        const created = await engine.createManualVendorOrder(body);
        await engine.flushPersistence();
        return sendJson(res, 201, {
          status: "created",
          order: created.order,
          receipt: created.receipt,
          state: engine.serializeState(),
        });
      }

      // 14c. Dashboard REST API: Upsert Customer Profile & Notes (`POST /api/v1/vendor/customers`)
      if (req.method === "POST" && path === "/api/v1/vendor/customers") {
        const body = JSON.parse(await readRawBody(req)) as {
          whatsappPhone: string;
          name: string;
          email?: string;
          defaultAddress?: string;
          notes?: string;
          tags?: string[];
          segmentOverride?: "VIP" | "Repeat" | "New";
        };
        if (!body.whatsappPhone || !body.name) {
          throw new HttpError(
            400,
            "Customer name and WhatsApp phone number are required.",
          );
        }
        const customer = engine.upsertCustomerRecord(body);
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "saved",
          customer,
          state: engine.serializeState(),
        });
      }

      // 14d. Dashboard REST API: Send Segment Broadcast Campaign (`POST /api/v1/vendor/customers/broadcast`)
      if (
        req.method === "POST" &&
        path === "/api/v1/vendor/customers/broadcast"
      ) {
        const body = JSON.parse(await readRawBody(req)) as Parameters<
          typeof engine.sendCustomerSegmentBroadcast
        >[0];
        const result = await engine.sendCustomerSegmentBroadcast(body);
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "dispatched",
          ...result,
          state: engine.serializeState(),
        });
      }

      // 14e. Dashboard REST API: Wholesale Bookings & Catalog Rules (`GET/POST/PATCH /api/v1/vendor/bookings`)
      if (req.method === "GET" && path === "/api/v1/vendor/bookings") {
        let bookings = engine.getWholesaleBookings();
        if (isDatabaseMode) {
          try {
            const rows = await prisma.wholesaleBooking.findMany({
              where: { vendorId: engine.vendor.id },
              orderBy: { createdAt: "desc" },
              take: 500,
            });
            const mapped = rows.map((row: any) => ({
              id: row.id,
              reference: row.reference,
              clientName: row.clientName,
              clientOrganization: row.clientOrganization || undefined,
              clientPhone: row.clientPhone,
              clientType: row.clientType,
              channel: row.channel,
              productSku: row.productSku,
              productName: row.productName,
              quantity: row.quantity,
              unitPriceNaira: row.unitPriceNaira,
              totalAmountNaira: row.totalAmountNaira,
              depositRequiredNaira: row.depositRequiredNaira,
              depositPaidNaira: row.depositPaidNaira,
              depositStatus: row.depositStatus,
              targetDeliveryDate: row.targetDeliveryDate,
              requestedAt: row.requestedAt,
              status: row.status,
              notes: row.notes || undefined,
            }));
            // Prefer DB records; keep any in-memory-only records not present in DB.
            const seen = new Set(mapped.map((b: any) => String(b.reference).toUpperCase()));
            const memOnly = (bookings || []).filter((b: any) => !seen.has(String(b.reference || "").toUpperCase()));
            bookings = [...mapped, ...memOnly];
          } catch {
            // fallback to engine bookings
          }
        }
        return sendJson(res, 200, {
          bookings,
          rules: engine.getBookingCatalogRules(),
        });
      }

      if (req.method === "POST" && path === "/api/v1/vendor/bookings") {
        const body = JSON.parse(await readRawBody(req)) as Parameters<
          typeof engine.saveWholesaleBooking
        >[0];
        const booking = engine.saveWholesaleBooking(body);
        await engine.flushPersistence();
        return sendJson(res, 201, {
          status: "saved",
          booking,
          state: engine.serializeState(),
        });
      }

      if (
        (req.method === "PATCH" || req.method === "PUT") &&
        path === "/api/v1/vendor/bookings/rules"
      ) {
        const body = JSON.parse(await readRawBody(req)) as Partial<
          import("./runtime-types.ts").RuntimeBookingCatalogRules
        >;
        const rules = engine.updateBookingCatalogRules(body);
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "updated",
          rules,
          state: engine.serializeState(),
        });
      }

      if (
        (req.method === "PATCH" || req.method === "PUT") &&
        path.startsWith("/api/v1/vendor/bookings/") &&
        path !== "/api/v1/vendor/bookings/rules"
      ) {
        const idOrRef = decodeURIComponent(
          path.replace("/api/v1/vendor/bookings/", ""),
        );
        const body = JSON.parse(await readRawBody(req)) as Partial<
          import("./runtime-types.ts").RuntimeWholesaleBooking
        >;
        const booking = engine.updateWholesaleBookingStatus(idOrRef, body);
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "updated",
          booking,
          state: engine.serializeState(),
        });
      }

      // 14f. Dashboard REST API: Service Scheduler (Services, Weekly Availability, Date Overrides, Appointments)
      if (req.method === "GET" && path === "/api/v1/vendor/scheduler") {
        const urlObj = new URL(req.url || "/", "http://localhost");
        const limitParam = Number(urlObj.searchParams.get("limit"));
        const offsetParam = Number(urlObj.searchParams.get("offset"));
        const bundle = await getVendorSchedulerBundleDb(engine.vendor.id, {
          limit: Number.isFinite(limitParam) && limitParam > 0 ? limitParam : undefined,
          offset: Number.isFinite(offsetParam) && offsetParam >= 0 ? offsetParam : undefined,
        });
        return sendJson(res, 200, bundle);
      }

      if (
        (req.method === "POST" || req.method === "PUT") &&
        path === "/api/v1/vendor/scheduler/services"
      ) {
        const body = JSON.parse((await readRawBody(req)) || "{}");
        const service = await upsertVendorServiceDb(engine.vendor.id, body);
        const bundle = await getVendorSchedulerBundleDb(engine.vendor.id);
        return sendJson(res, 200, { status: "saved", service, ...bundle });
      }

      if (
        req.method === "DELETE" &&
        path.startsWith("/api/v1/vendor/scheduler/services/")
      ) {
        const serviceId = decodeURIComponent(
          path.slice("/api/v1/vendor/scheduler/services/".length),
        ).trim();
        await deleteVendorServiceDb(engine.vendor.id, serviceId);
        const bundle = await getVendorSchedulerBundleDb(engine.vendor.id);
        return sendJson(res, 200, { status: "deleted", ...bundle });
      }

      if (
        (req.method === "PUT" || req.method === "POST") &&
        path === "/api/v1/vendor/scheduler/availability"
      ) {
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          rules?: Array<{
            dayOfWeek: number;
            startTime: string;
            endTime: string;
            breakStartTime?: string;
            breakEndTime?: string;
            isOpen: boolean;
          }>;
        };
        const availability = await saveVendorAvailabilityDb(
          engine.vendor.id,
          Array.isArray(body.rules) ? body.rules : [],
        );
        return sendJson(res, 200, { status: "saved", availability });
      }

      if (
        (req.method === "POST" || req.method === "PUT") &&
        path === "/api/v1/vendor/scheduler/date-overrides"
      ) {
        const body = JSON.parse((await readRawBody(req)) || "{}");
        const override = await upsertVendorDateOverrideDb(engine.vendor.id, {
          date: String(body.date || ""),
          isClosed: Boolean(body.isClosed),
          startTime: body.startTime ? String(body.startTime) : undefined,
          endTime: body.endTime ? String(body.endTime) : undefined,
          reason: body.reason !== undefined ? String(body.reason) : undefined,
        });
        const bundle = await getVendorSchedulerBundleDb(engine.vendor.id);
        return sendJson(res, 200, { status: "saved", override, ...bundle });
      }

      if (
        req.method === "DELETE" &&
        path.startsWith("/api/v1/vendor/scheduler/date-overrides/")
      ) {
        const idOrDate = decodeURIComponent(
          path.slice("/api/v1/vendor/scheduler/date-overrides/".length),
        ).trim();
        await deleteVendorDateOverrideDb(engine.vendor.id, idOrDate);
        const bundle = await getVendorSchedulerBundleDb(engine.vendor.id);
        return sendJson(res, 200, { status: "deleted", ...bundle });
      }

      if (req.method === "POST" && path === "/api/v1/vendor/scheduler/appointments") {
        const body = JSON.parse((await readRawBody(req)) || "{}");
        const result = await createServiceAppointmentDb({
          ...body,
          vendorId: engine.vendor.id,
          isVendorCreated: true,
          forceOverride: Boolean(body.forceOverride),
        });
        const bundle = await getVendorSchedulerBundleDb(engine.vendor.id);
        return sendJson(res, 201, {
          status: "created",
          appointment: result.appointment,
          manageToken: result.manageToken,
          ...bundle,
        });
      }

      if (
        (req.method === "PATCH" || req.method === "PUT") &&
        path.startsWith("/api/v1/vendor/scheduler/appointments/")
      ) {
        const apptId = decodeURIComponent(
          path.slice("/api/v1/vendor/scheduler/appointments/".length),
        ).trim();
        const body = JSON.parse((await readRawBody(req)) || "{}");
        const appointment = await updateVendorAppointmentDb(
          engine.vendor.id,
          apptId,
          body,
        );
        const bundle = await getVendorSchedulerBundleDb(engine.vendor.id);
        return sendJson(res, 200, { status: "updated", appointment, ...bundle });
      }

      // 15. Dashboard REST API: Mark Order Dispatched (`POST /api/v1/vendor/orders/:code/dispatch`)
      if (
        req.method === "POST" &&
        path.startsWith("/api/v1/vendor/orders/") &&
        path.endsWith("/dispatch")
      ) {
        const shortCode = decodeURIComponent(
          path.replace("/api/v1/vendor/orders/", "").replace("/dispatch", ""),
        );
        const existingOrd = engine.orders.find(
          (o) => o.shortCode.toUpperCase() === shortCode.toUpperCase(),
        );
        if (
          engine.vendor.role === "reseller" ||
          (existingOrd?.isDropship &&
            !existingOrd.shortCode.toUpperCase().startsWith("DS-"))
        ) {
          throw new HttpError(
            403,
            "Resellers do not trigger shipping for mirrored products. The supplier receives the wholesale cost + shipping fee and manages dispatch directly.",
          );
        }
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          riderPhone?: string;
        };
        const dispatched = await engine.dispatchOrder(
          shortCode,
          body.riderPhone,
        );
        if (!dispatched) {
          throw new HttpError(404, `Order "${shortCode}" not found.`);
        }
        if (isDatabaseMode && shortCode.toUpperCase().startsWith("DS-")) {
          await propagateDropshipShipmentToReseller(
            shortCode,
            {
              status: "OUT_FOR_DELIVERY",
              riderPhone: body.riderPhone,
              dispatchedAt: new Date(),
            },
            tenantPool,
          );
        }
        await engine.flushPersistence();
        return sendJson(res, 200, engine.serializeState());
      }

      // 15b. Dashboard REST API: Expire Unpaid Order & Release Stock (`POST /api/v1/vendor/orders/:code/expire`)
      if (
        req.method === "POST" &&
        path.startsWith("/api/v1/vendor/orders/") &&
        path.endsWith("/expire")
      ) {
        const shortCode = decodeURIComponent(
          path.replace("/api/v1/vendor/orders/", "").replace("/expire", ""),
        );
        const expired = await engine.expireOrderReservation(shortCode);
        if (!expired) {
          throw new HttpError(
            404,
            `Order "${shortCode}" not found or is no longer awaiting payment.`,
          );
        }
        return sendJson(res, 200, engine.serializeState());
      }

      // 15c. Dashboard REST API: Manually Verify Pending Payment via Monnify Search
      if (
        req.method === "POST" &&
        path.startsWith("/api/v1/vendor/orders/") &&
        path.endsWith("/verify-payment")
      ) {
        const shortCode = decodeURIComponent(
          path
            .replace("/api/v1/vendor/orders/", "")
            .replace("/verify-payment", ""),
        );
        const result = await engine.verifyOrderPayment(shortCode);
        if (!result) {
          throw new HttpError(404, `Order "${shortCode}" not found.`);
        }
        return sendJson(res, 200, {
          status: result.status,
          applied: result.applied,
          remainingBalanceKobo: result.remainingBalanceKobo.toString(),
          overpaidAmountKobo: result.overpaidAmountKobo.toString(),
          state: engine.serializeState(),
        });
      }

      // 15d. Dashboard REST API: 1-Click Dispatch Rider Waybill / Packing Slip (`GET /api/v1/vendor/orders/:code/waybill`)
      if (
        req.method === "GET" &&
        path.startsWith("/api/v1/vendor/orders/") &&
        path.endsWith("/waybill")
      ) {
        const shortCode = decodeURIComponent(
          path.replace("/api/v1/vendor/orders/", "").replace("/waybill", ""),
        );
        const waybill = engine.getOrderWaybill(shortCode);
        if (!waybill) {
          throw new HttpError(404, `Order "${shortCode}" not found.`);
        }
        return sendJson(res, 200, { waybill });
      }

      // 15e. Dashboard REST API: 1-Click Instant Customer Refund (`POST /api/v1/vendor/orders/:code/refund`)
      if (
        req.method === "POST" &&
        path.startsWith("/api/v1/vendor/orders/") &&
        path.endsWith("/refund")
      ) {
        const shortCode = decodeURIComponent(
          path.replace("/api/v1/vendor/orders/", "").replace("/refund", ""),
        );
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          reason?: string;
          amountNaira?: number | string;
        };
        const result = await engine.refundOrder(shortCode, {
          reason: body.reason,
          amountKobo:
            body.amountNaira !== undefined
              ? nairaToKobo(body.amountNaira)
              : undefined,
        });
        if (!result) {
          throw new HttpError(404, `Order "${shortCode}" not found.`);
        }
        return sendJson(res, 200, {
          status: "refunded",
          refundReference: result.refund.refundReference,
          refundAmountFormatted: formatNaira(result.refund.refundAmountKobo),
          refundStatus: result.refund.refundStatus,
          state: engine.serializeState(),
        });
      }

      // 15f. Public Post-Payment Web Receipt & Live Tracker (`GET /api/v1/public/orders/:shortCode`)
      if (
        req.method === "GET" &&
        path.startsWith("/api/v1/public/orders/") &&
        !path.endsWith("/delivery") &&
        !path.includes("/shipbubble/")
      ) {
        const shortCode = decodeURIComponent(
          path.replace("/api/v1/public/orders/", ""),
        );
        let orderEngine = engine;
        if (isDatabaseMode) {
          const ownerSlug = await findVendorSlugByOrderShortCode(shortCode);
          if (!ownerSlug) {
            throw new HttpError(404, `Order "${shortCode}" not found.`);
          }
          const loaded = await tenantPool.getOrLoadBySlug(ownerSlug);
          if (!loaded) {
            throw new HttpError(404, `Order "${shortCode}" not found.`);
          }
          orderEngine = loaded;
        }
        const receipt = orderEngine.getPublicOrderReceipt(shortCode);
        if (!receipt) {
          throw new HttpError(404, `Order "${shortCode}" not found.`);
        }
        return sendJson(res, 200, { receipt });
      }

      // 15g. Public Post-Payment Buyer Delivery Landmark & Alternate Phone Update (`PATCH /api/v1/public/orders/:shortCode/delivery`)
      if (
        (req.method === "PATCH" || req.method === "POST") &&
        path.startsWith("/api/v1/public/orders/") &&
        path.endsWith("/delivery")
      ) {
        const shortCode = decodeURIComponent(
          path.replace("/api/v1/public/orders/", "").replace("/delivery", ""),
        );
        let orderEngine = engine;
        if (isDatabaseMode) {
          const ownerSlug = await findVendorSlugByOrderShortCode(shortCode);
          if (!ownerSlug) {
            throw new HttpError(404, `Order "${shortCode}" not found.`);
          }
          const loaded = await tenantPool.getOrLoadBySlug(ownerSlug);
          if (!loaded) {
            throw new HttpError(404, `Order "${shortCode}" not found.`);
          }
          orderEngine = loaded;
        }
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          deliveryAddress?: string;
          deliveryLandmark?: string;
          alternatePhone?: string;
        };
        const updated = await orderEngine.updateOrderDeliveryDetails(
          shortCode,
          body,
        );
        if (!updated) {
          throw new HttpError(404, `Order "${shortCode}" not found.`);
        }
        return sendJson(res, 200, {
          status: "updated",
          receipt: orderEngine.getPublicOrderReceipt(shortCode),
        });
      }

      // 15g-sb1. Public Storefront Live Rate Shopping (`POST /api/v1/public/orders/:shortCode/shipbubble/rates`)
      if (
        req.method === "POST" &&
        path.startsWith("/api/v1/public/orders/") &&
        path.endsWith("/shipbubble/rates")
      ) {
        const shortCode = decodeURIComponent(
          path
            .replace("/api/v1/public/orders/", "")
            .replace("/shipbubble/rates", ""),
        );
        let orderEngine = engine;
        if (isDatabaseMode) {
          const ownerSlug = await findVendorSlugByOrderShortCode(shortCode);
          if (ownerSlug) {
            const loaded = await tenantPool.getOrLoadBySlug(ownerSlug);
            if (loaded) orderEngine = loaded;
          }
        }
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          deliveryAddress?: string;
        };
        const rates = await orderEngine.fetchOrderShipbubbleRates(shortCode, {
          deliveryAddress: body.deliveryAddress,
        });
        return sendJson(res, 200, rates);
      }

      // 15g-sb2. Public Storefront Buyer Selects Courier Rate (`POST /api/v1/public/orders/:shortCode/shipbubble/select-rate`)
      if (
        req.method === "POST" &&
        path.startsWith("/api/v1/public/orders/") &&
        path.endsWith("/shipbubble/select-rate")
      ) {
        const shortCode = decodeURIComponent(
          path
            .replace("/api/v1/public/orders/", "")
            .replace("/shipbubble/select-rate", ""),
        );
        let orderEngine = engine;
        if (isDatabaseMode) {
          const ownerSlug = await findVendorSlugByOrderShortCode(shortCode);
          if (ownerSlug) {
            const loaded = await tenantPool.getOrLoadBySlug(ownerSlug);
            if (loaded) orderEngine = loaded;
          }
        }
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          courierId: string;
          serviceCode: string;
          courierName: string;
          rateNaira: number;
          deliveryAddress?: string;
          requestToken?: string;
        };
        await orderEngine.selectPublicOrderShipbubbleRate(shortCode, body);
        return sendJson(res, 200, {
          status: "selected",
          receipt: orderEngine.getPublicOrderReceipt(shortCode),
        });
      }

      // 15g-cron. Order Lifecycle Cron (`GET /api/v1/cron/order-lifecycle`)
      // Triggers 5-min & 2-min WhatsApp payment reminders and expires overdue unpaid orders across all active tenants.
      if (req.method === "GET" && path === "/api/v1/cron/order-lifecycle") {
        let checkedVendors = 0;
        let expiredCount = 0;
        if (isDatabaseMode) {
          const { prisma } = await import("@caterlog/database");
          const pendingVendors = await prisma.order.findMany({
            where: {
              status: { in: ["PENDING_PAYMENT", "PARTIALLY_PAID"] as any },
            },
            select: { vendor: { select: { slug: true } } },
            distinct: ["vendorId"],
            take: 100,
          });
          for (const row of pendingVendors) {
            if (!row.vendor?.slug) continue;
            const tenant = await tenantPool.getOrLoadBySlug(
              row.vendor.slug,
              false,
              true,
            );
            if (tenant) {
              checkedVendors += 1;
              const exp = await tenant.expireOverdueOrders();
              expiredCount += exp.length;
              await tenant.flushPersistence();
            }
          }
        } else {
          checkedVendors = 1;
          const exp = await engine.expireOverdueOrders();
          expiredCount = exp.length;
        }
        return sendJson(res, 200, {
          ok: true,
          checkedVendors,
          expiredCount,
          timestamp: new Date().toISOString(),
        });
      }

      // 15g-sf0. Real-Time Public Storefront Directory Search (`GET /api/v1/public/storefronts/search?q=...`)
      if (
        req.method === "GET" &&
        path === "/api/v1/public/storefronts/search"
      ) {
        const rl = checkAuthRateLimit(`sf-search:${clientIp}`, 60, 60 * 1000);
        if (!rl.allowed) {
          res.setHeader("Retry-After", String(rl.retryAfterSec));
          throw new HttpError(
            429,
            "Too many search requests. Please wait a moment.",
          );
        }
        const q = url.searchParams.get("q") || "";
        const limitParam = Number(url.searchParams.get("limit") || "8");
        const stores = isDatabaseMode
          ? await searchPublicStorefronts(
              q,
              Number.isFinite(limitParam) ? limitParam : 8,
            )
          : defaultEngine.vendor.slug
            ? [
                {
                  slug: defaultEngine.vendor.slug,
                  businessName: defaultEngine.vendor.businessName,
                  role: defaultEngine.vendor.role,
                  verificationStatus: defaultEngine.vendor.verificationStatus,
                  baseState: defaultEngine.vendor.baseState || "Lagos",
                  baseCity: defaultEngine.vendor.baseCity || "Ikeja",
                  productCount: defaultEngine.products.length,
                  vacationModeEnabled: Boolean(
                    (
                      defaultEngine.vendor.featureFlags as unknown as
                        | Record<string, unknown>
                        | undefined
                    )?.vacationModeEnabled,
                  ),
                },
              ].filter(
                (s) =>
                  !q.trim() ||
                  s.slug.toLowerCase().includes(q.trim().toLowerCase()) ||
                  s.businessName.toLowerCase().includes(q.trim().toLowerCase()),
              )
            : [];
        return sendJson(res, 200, { stores });
      }

      // 15g-sf1a. Lightweight Live Stock Snapshot (`GET /api/v1/public/storefront/:slug/stock`)
      // Allows Vendor & Reseller storefronts to sync stock in real time WITHOUT reloading the page.
      if (
        req.method === "GET" &&
        path.startsWith("/api/v1/public/storefront/") &&
        path.endsWith("/stock")
      ) {
        const rest = path.slice("/api/v1/public/storefront/".length);
        const slugParam = decodeURIComponent(rest.split("/")[0] || "").trim();
        let storefrontEngine = engine;
        if (isDatabaseMode) {
          if (!slugParam) {
            throw new HttpError(404, "Storefront slug is required.");
          }
          const loaded = await tenantPool.getOrLoadBySlug(slugParam, true);
          if (!loaded) {
            throw new HttpError(
              404,
              `Storefront "${slugParam}" was not found.`,
            );
          }
          storefrontEngine = loaded;
          await refreshMirroredProductsFromSuppliers(storefrontEngine);
        }
        const stockMap: Record<
          string,
          {
            stockAvailable: number;
            stockTotal: number;
            stockReserved: number;
            variants?: Record<string, { stockAvailable: number }>;
          }
        > = {};
        for (const p of storefrontEngine.products) {
          const variantMap: Record<string, { stockAvailable: number }> = {};
          if (p.variants && p.variants.length > 0) {
            for (const v of p.variants) {
              variantMap[v.id] = {
                stockAvailable: Math.max(0, v.stockTotal - v.stockReserved),
              };
            }
          }
          stockMap[p.id] = {
            stockAvailable: Math.max(0, p.stockTotal - p.stockReserved),
            stockTotal: p.stockTotal,
            stockReserved: p.stockReserved,
            ...(p.variants && p.variants.length > 0
              ? { variants: variantMap }
              : {}),
          };
        }
        res.setHeader("Cache-Control", "no-store");
        return sendJson(res, 200, {
          slug: storefrontEngine.vendor.slug,
          updatedAt: new Date().toISOString(),
          stock: stockMap,
        });
      }

      // 15g-sf1b. Action-Driven PostgreSQL Cart Hold & Inventory Sync (`POST /api/v1/public/storefront/:slug/cart-hold`)
      // Triggered ONLY when a shopper adds/updates/removes cart items or opens checkout (zero polling spam).
      if (
        req.method === "POST" &&
        path.startsWith("/api/v1/public/storefront/") &&
        path.endsWith("/cart-hold")
      ) {
        const rest = path.slice("/api/v1/public/storefront/".length);
        const slugParam = decodeURIComponent(rest.split("/")[0] || "").trim();
        let storefrontEngine = engine;
        if (isDatabaseMode) {
          if (!slugParam) {
            throw new HttpError(404, "Storefront slug is required.");
          }
          const loaded = await tenantPool.getOrLoadBySlug(slugParam, true);
          if (!loaded) {
            throw new HttpError(
              404,
              `Storefront "${slugParam}" was not found.`,
            );
          }
          storefrontEngine = loaded;
          await refreshMirroredProductsFromSuppliers(storefrontEngine);
        }

        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          sessionId?: string;
          items?: Array<{
            productSku: string;
            quantity: number;
            variantKey?: string;
          }>;
        };
        const sessionKey = (body.sessionId || `web:${clientIp}`).trim();
        const requestedItems = Array.isArray(body.items) ? body.items : [];

        const result = await syncShopperCartHoldsDb({
          engine: storefrontEngine,
          sessionKey,
          channel: "WEB_STOREFRONT",
          items: requestedItems,
        });

        return sendJson(res, 200, {
          ok: true,
          holdExpiresInSeconds: 600,
          removedSkus: result.removedSkus,
          adjustedItems: result.adjustedItems,
          stock: result.stockMap,
        });
      }

      // Public product reviews (list + create)
      if (
        (req.method === "GET" || req.method === "POST") &&
        path.startsWith("/api/v1/public/storefront/") &&
        path.endsWith("/reviews")
      ) {
        const rest = path.slice("/api/v1/public/storefront/".length);
        const slugParam = decodeURIComponent(rest.split("/")[0] || "").trim();
        if (!slugParam) throw new HttpError(404, "Storefront slug is required.");
        const vendor = await prisma.vendor.findUnique({
          where: { slug: slugParam },
          select: { id: true, slug: true, businessName: true },
        });
        if (!vendor) throw new HttpError(404, `Storefront "${slugParam}" was not found.`);

        const urlObj = new URL(req.url || "/", "http://localhost");
        const productId = (urlObj.searchParams.get("productId") || "").trim();

        if (req.method === "GET") {
          const where: any = { vendorId: vendor.id, isPublished: true };
          if (productId) where.productId = productId;
          const reviews = await prisma.productReview.findMany({
            where,
            orderBy: { createdAt: "desc" },
            take: 100,
            select: {
              id: true,
              productId: true,
              customerName: true,
              rating: true,
              comment: true,
              createdAt: true,
            },
          });
          const summary = reviews.length
            ? {
                count: reviews.length,
                averageRating:
                  Math.round((reviews.reduce((s, r) => s + (r.rating || 0), 0) / reviews.length) * 10) / 10,
              }
            : { count: 0, averageRating: 0 };
          return sendJson(res, 200, { reviews, summary });
        }

        // POST create review
        const rawBody = await (readRawBody as any)(req);
        let body: any = {};
        try { body = rawBody ? JSON.parse(String(rawBody)) : {}; } catch { body = {}; }
        const customerName = String(body.customerName || "").trim().slice(0, 80);
        const comment = String(body.comment || "").trim().slice(0, 1000);
        const rating = Math.max(1, Math.min(5, Number(body.rating || 0)));
        const reviewProductId = String(body.productId || productId || "").trim();
        if (!reviewProductId) throw new HttpError(400, "productId is required.");
        if (!customerName) throw new HttpError(400, "customerName is required.");
        if (!comment) throw new HttpError(400, "comment is required.");
        if (!Number.isFinite(rating) || rating < 1 || rating > 5) throw new HttpError(400, "rating must be 1-5.");

        const product = await prisma.product.findFirst({
          where: { id: reviewProductId, vendorId: vendor.id, isActive: true },
          select: { id: true },
        });
        if (!product) throw new HttpError(404, "Product not found for this storefront.");

        const review = await prisma.productReview.create({
          data: {
            vendorId: vendor.id,
            productId: product.id,
            customerName,
            rating,
            comment,
            isPublished: true,
          },
          select: {
            id: true,
            productId: true,
            customerName: true,
            rating: true,
            comment: true,
            createdAt: true,
          },
        });
        return sendJson(res, 201, { review });
      }

      // 15g-appt1. Public Storefront Service Scheduler & Availability Slots (`GET /api/v1/public/storefront/:slug/scheduler`)
      if (
        req.method === "GET" &&
        path.startsWith("/api/v1/public/storefront/") &&
        path.endsWith("/scheduler")
      ) {
        const rest = path.slice("/api/v1/public/storefront/".length);
        const slugParam = decodeURIComponent(rest.split("/")[0] || "").trim();
        if (!slugParam) {
          throw new HttpError(404, "Storefront slug is required.");
        }
        const urlObj = new URL(req.url || "/", "http://localhost");
        const serviceId = (urlObj.searchParams.get("serviceId") || "").trim() || undefined;
        const date = (urlObj.searchParams.get("date") || "").trim() || undefined;
        const payload = await getPublicStorefrontScheduler({
          slug: slugParam,
          serviceId,
          date,
        });
        return sendJson(res, 200, payload);
      }

      // 15g-appt2. Public Storefront Book Service Appointment (`POST /api/v1/public/storefront/:slug/appointments`)
      if (
        req.method === "POST" &&
        path.startsWith("/api/v1/public/storefront/") &&
        path.endsWith("/appointments")
      ) {
        checkPublicAppointmentRateLimit(`${clientIp}:appt-create`, 12, 60_000);
        const rest = path.slice("/api/v1/public/storefront/".length);
        const slugParam = decodeURIComponent(rest.split("/")[0] || "").trim();
        if (!slugParam) {
          throw new HttpError(404, "Storefront slug is required.");
        }
        const body = JSON.parse((await readRawBody(req)) || "{}");
        const created = await createServiceAppointmentDb({
          ...body,
          vendorSlug: slugParam,
        });
        return sendJson(res, 201, {
          status: created.depositRequired ? "awaiting_deposit" : "booked",
          appointment: created.appointment,
          manageToken: created.manageToken,
          depositRequired: created.depositRequired,
        });
      }

      // 15g-appt3a. Customer OTP Auth & "My Appointments" History (`/api/v1/public/appointments/auth/*` & `/my`)
      if (
        req.method === "POST" &&
        path === "/api/v1/public/appointments/auth/request-otp"
      ) {
        checkPublicAppointmentRateLimit(`${clientIp}:appt-otp-req`, 8, 60_000);
        const body = JSON.parse((await readRawBody(req)) || "{}");
        const out = await requestPublicCustomerAppointmentOtp({
          phone: String(body.phone || ""),
        });
        return sendJson(res, 200, out);
      }

      if (
        req.method === "POST" &&
        path === "/api/v1/public/appointments/auth/verify-otp"
      ) {
        checkPublicAppointmentRateLimit(`${clientIp}:appt-otp-verify`, 12, 60_000);
        const body = JSON.parse((await readRawBody(req)) || "{}");
        const out = await verifyPublicCustomerAppointmentOtp({
          phone: String(body.phone || ""),
          code: String(body.code || ""),
        });
        return sendJson(res, 200, out);
      }

      if (req.method === "GET" && path === "/api/v1/public/appointments/my") {
        const urlObj = new URL(req.url || "/", "http://localhost");
        const authHeader = String(req.headers.authorization || "");
        const bearer = authHeader.toLowerCase().startsWith("bearer ")
          ? authHeader.slice(7).trim()
          : "";
        const customerAccessToken =
          bearer || (urlObj.searchParams.get("accessToken") || "").trim();
        const vendorSlug =
          (urlObj.searchParams.get("storeSlug") || "").trim() || undefined;
        const out = await listCustomerAppointmentsDb({
          customerAccessToken,
          vendorSlug,
        });
        return sendJson(res, 200, out);
      }

      // 15g-appt3b. Public Appointment Lookup, Calendar (.ics), Deposit Payment, Reschedule & Cancel (`/api/v1/public/appointments/:code`)
      if (path.startsWith("/api/v1/public/appointments/")) {
        const tail = path.slice("/api/v1/public/appointments/".length);
        const parts = tail.split("/").filter(Boolean);
        const rawFirst = decodeURIComponent(parts[0] || "").trim();
        const isDirectIcs = rawFirst.toLowerCase().endsWith(".ics");
        const bookingCode = isDirectIcs
          ? rawFirst.slice(0, -4)
          : rawFirst;
        const action = isDirectIcs ? "calendar.ics" : parts[1] || "";

        const authHeader = String(req.headers.authorization || "");
        const bearer = authHeader.toLowerCase().startsWith("bearer ")
          ? authHeader.slice(7).trim()
          : "";

        if (req.method === "GET" && action === "calendar.ics") {
          const ics = await buildAppointmentIcsCalendarDb(bookingCode);
          res.writeHead(200, {
            "Content-Type": "text/calendar; charset=utf-8",
            "Content-Disposition": `attachment; filename="${ics.filename}"`,
            "Cache-Control": "no-store",
          });
          return res.end(ics.icsContent);
        }

        if (req.method === "GET" && !action) {
          checkPublicAppointmentRateLimit(`${clientIp}:appt-read`, 45, 60_000);
          const urlObj = new URL(req.url || "/", "http://localhost");
          const rescheduleDate =
            (urlObj.searchParams.get("rescheduleDate") || "").trim() || undefined;
          const manageToken =
            (urlObj.searchParams.get("manageToken") || "").trim() || undefined;
          const customerAccessToken =
            bearer ||
            (urlObj.searchParams.get("accessToken") || "").trim() ||
            undefined;
          const payload = await getPublicAppointmentByCode({
            bookingCode,
            rescheduleDate,
            manageToken,
            customerAccessToken,
          });
          return sendJson(res, 200, payload);
        }

        if (req.method === "POST" && action === "pay-deposit") {
          checkPublicAppointmentRateLimit(`${clientIp}:appt-write`, 15, 60_000);
          const body = JSON.parse((await readRawBody(req)) || "{}");
          const appointment = await payPublicAppointmentDepositDb({
            bookingCode,
            paymentMethod:
              body.paymentMethod === "BANK_TRANSFER" ? "BANK_TRANSFER" : "CARD",
            paymentReference: body.paymentReference
              ? String(body.paymentReference)
              : undefined,
            cardLast4: body.cardLast4 ? String(body.cardLast4) : undefined,
          });
          return sendJson(res, 200, { status: "deposit_paid", appointment });
        }

        if (req.method === "POST" && action === "reschedule") {
          checkPublicAppointmentRateLimit(`${clientIp}:appt-write`, 12, 60_000);
          const body = JSON.parse((await readRawBody(req)) || "{}");
          const appointment = await reschedulePublicAppointmentDb({
            bookingCode,
            appointmentDate: String(body.appointmentDate || ""),
            startTime: String(body.startTime || ""),
            manageToken: body.manageToken ? String(body.manageToken) : undefined,
            customerAccessToken:
              bearer ||
              (body.customerAccessToken
                ? String(body.customerAccessToken)
                : undefined),
            notes: body.notes !== undefined ? String(body.notes) : undefined,
          });
          return sendJson(res, 200, { status: "rescheduled", appointment });
        }

        if (req.method === "POST" && action === "cancel") {
          checkPublicAppointmentRateLimit(`${clientIp}:appt-write`, 12, 60_000);
          const body = JSON.parse((await readRawBody(req)) || "{}");
          const appointment = await cancelPublicAppointmentDb({
            bookingCode,
            manageToken: body.manageToken ? String(body.manageToken) : undefined,
            customerAccessToken:
              bearer ||
              (body.customerAccessToken
                ? String(body.customerAccessToken)
                : undefined),
            reason: body.reason ? String(body.reason) : undefined,
          });
          return sendJson(res, 200, { status: "cancelled", appointment });
        }
      }

      // 15g-sf1. Public Storefront & Brand Website Payload (`GET /api/v1/public/storefront` & `GET /api/v1/public/storefront/:slug`)
      if (
        req.method === "GET" &&
        (path === "/api/v1/public/storefront" ||
          (path.startsWith("/api/v1/public/storefront/") &&
            !path.endsWith("/checkout") &&
            !path.endsWith("/bookings") &&
            !path.endsWith("/scheduler") &&
            !path.endsWith("/appointments") &&
            !path.endsWith("/stock") &&
            !path.endsWith("/newsletter") &&
            !path.endsWith("/campaign-hit") &&
            !path.endsWith("/reviews") &&
            !path.includes("/forms/")))
      ) {
        let storefrontEngine = engine;
        if (isDatabaseMode) {
          const slugParam = path.startsWith("/api/v1/public/storefront/")
            ? decodeURIComponent(
                path.slice("/api/v1/public/storefront/".length).split("/")[0] ||
                  "",
              ).trim()
            : "";
          if (!slugParam) {
            throw new HttpError(404, "Storefront slug is required.");
          }
          const loaded = await tenantPool.getOrLoadBySlug(slugParam, true);
          if (!loaded) {
            throw new HttpError(
              404,
              `Storefront "${slugParam}" was not found.`,
            );
          }
          storefrontEngine = loaded;
          const sfFlags = await getVendorAdminFlags({
            vendorId: storefrontEngine.vendor.id,
          });
          if (sfFlags?.storePaused) {
            return sendJson(res, 503, {
              storePaused: true,
              error: "This store is temporarily unavailable.",
            });
          }
        }
        if (
          url.searchParams.get("refresh") === "true" ||
          url.searchParams.get("sync") === "true"
        ) {
          await storefrontEngine.syncFromDatabase();
        } else {
          await storefrontEngine.flushPersistence();
        }
        const tierOverride = url.searchParams.get("tier") ?? undefined;
        const sfPayload =
          storefrontEngine.getPublicStorefrontData(tierOverride);
        if (isDatabaseMode && sfPayload.products.length > 0) {
          const shopperSidHeader = req.headers["x-shopper-sid"];
          const shopperSid = Array.isArray(shopperSidHeader)
            ? shopperSidHeader[0]
            : shopperSidHeader;
          const canonicalMap = await resolveCanonicalProductIdMap(
            storefrontEngine.products,
          );
          const allCanonicalIds = Array.from(new Set(canonicalMap.values()));
          const heldByOthers = await getHeldQuantitiesByOtherSessionsDb(
            allCanonicalIds,
            shopperSid?.trim() || undefined,
          );
          sfPayload.products = sfPayload.products.map((prod) => {
            const cid = canonicalMap.get(prod.id) ?? prod.id;
            const held = heldByOthers.get(cid) ?? 0;
            if (held <= 0) return prod;
            return {
              ...prod,
              availableStock: Math.max(0, prod.availableStock - held),
            };
          });
        }
        let marketingPayload:
          | {
              announcementBar?: unknown;
              welcomePopup?: unknown;
              activeForms?: Array<{ slug: string; title: string; description: string }>;
              upsells?: unknown[];
              combos?: unknown[];
              quantityDiscounts?: unknown[];
            }
          | undefined;
        let categoriesPayload: unknown[] = [];
        if (isDatabaseMode) {
          const [mState, vendorCats] = await Promise.all([
            getVendorMarketingState(storefrontEngine.vendor.id).catch(() => null),
            getVendorCategories(storefrontEngine.vendor.id).catch(() => []),
          ]);
          categoriesPayload = vendorCats;
          if (mState) {
            const resolved = resolveActiveStorefrontBannerAndPopup(mState);
            marketingPayload = {
              announcementBar: resolved.announcementBar,
              welcomePopup: resolved.welcomePopup,
              activeForms: mState.forms
                .filter((f) => f.active)
                .map((f) => ({
                  slug: f.slug,
                  title: f.title,
                  description: f.description,
                })),
              upsells: mState.upsells.filter((u) => u.active),
              combos: mState.combos.filter((c) => c.active),
              quantityDiscounts: mState.quantityDiscounts.filter((q) => q.active),
            };
          }
        }
        return sendJson(res, 200, {
          ...sfPayload,
          categories: categoriesPayload,
          ...(marketingPayload ? { marketing: marketingPayload } : {}),
        });
      }

      // 15g-mkt1. Public Storefront Newsletter Subscribe (`POST /api/v1/public/storefront/:slug/newsletter`)
      if (
        req.method === "POST" &&
        path.startsWith("/api/v1/public/storefront/") &&
        path.endsWith("/newsletter")
      ) {
        const slugParam = decodeURIComponent(
          path.slice("/api/v1/public/storefront/".length).split("/")[0] || "",
        ).trim();
        const loaded = isDatabaseMode
          ? await tenantPool.getOrLoadBySlug(slugParam)
          : engine;
        if (!loaded) {
          throw new HttpError(404, `Storefront "${slugParam}" was not found.`);
        }
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          email?: string;
          phone?: string;
          name?: string;
          source?: "STOREFRONT" | "POPUP" | "FORM";
          tags?: string[];
        };
        const result = await addMarketingSubscriber(loaded.vendor.id, {
          email: body.email || "",
          phone: body.phone,
          name: body.name,
          source: body.source || "STOREFRONT",
          tags: body.tags,
        });
        return sendJson(res, 201, {
          ok: true,
          subscriber: result.subscriber,
        });
      }

      // 15g-mkt2. Public Lead Capture Form Fetch (`GET /api/v1/public/storefront/:slug/forms/:formSlug`)
      if (
        req.method === "GET" &&
        path.startsWith("/api/v1/public/storefront/") &&
        path.includes("/forms/") &&
        !path.endsWith("/submit")
      ) {
        const parts = path.slice("/api/v1/public/storefront/".length).split("/");
        const slugParam = decodeURIComponent(parts[0] || "").trim();
        const formSlug = decodeURIComponent(parts[2] || "").trim();
        const found = await getPublicLeadCaptureForm(slugParam, formSlug);
        if (!found) {
          throw new HttpError(404, "Lead capture form not found.");
        }
        return sendJson(res, 200, found);
      }

      // 15g-mkt3. Public Lead Capture Form Submit (`POST /api/v1/public/storefront/:slug/forms/:formSlug/submit`)
      if (
        req.method === "POST" &&
        path.startsWith("/api/v1/public/storefront/") &&
        path.includes("/forms/") &&
        path.endsWith("/submit")
      ) {
        const parts = path.slice("/api/v1/public/storefront/".length).split("/");
        const slugParam = decodeURIComponent(parts[0] || "").trim();
        const formSlug = decodeURIComponent(parts[2] || "").trim();
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          name?: string;
          phone?: string;
          email?: string;
          answers?: Record<string, string>;
          utmCampaign?: string;
        };
        const result = await submitPublicLeadCaptureForm(slugParam, formSlug, {
          name: body.name || "",
          phone: body.phone || "",
          email: body.email,
          answers: body.answers,
          utmCampaign: body.utmCampaign,
        });
        return sendJson(res, 201, { ok: true, ...result });
      }

      // 15g-mkt4. Public Campaign UTM Click Recorder (`POST /api/v1/public/storefront/:slug/campaign-hit`)
      if (
        req.method === "POST" &&
        path.startsWith("/api/v1/public/storefront/") &&
        path.endsWith("/campaign-hit")
      ) {
        const slugParam = decodeURIComponent(
          path.slice("/api/v1/public/storefront/".length).split("/")[0] || "",
        ).trim();
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          utmCampaign?: string;
        };
        if (slugParam && body.utmCampaign) {
          await recordPublicCampaignHit(slugParam, body.utmCampaign);
        }
        return sendJson(res, 200, { ok: true });
      }

      // 15g-mkt5. Merchant Marketing & Funnels CRM Overview (`GET /api/v1/vendor/marketing/overview`)
      if (req.method === "GET" && path === "/api/v1/vendor/marketing/overview") {
        const marketing = await getVendorMarketingState(engine.vendor.id);
        const stateSnap = engine.serializeState();
        const paidOrders = stateSnap.orders.filter(
          (o) =>
            o.status === "PAID" ||
            o.status === "PROCESSING" ||
            o.status === "OUT_FOR_DELIVERY" ||
            o.status === "FULFILLED",
        );
        const abandonedOrders = stateSnap.orders
          .filter((o) => o.status === "PENDING_PAYMENT" || o.status === "EXPIRED")
          .slice(0, 50)
          .map((o) => ({
            id: o.id,
            shortCode: o.shortCode,
            customerName: o.customerName,
            customerPhone: o.customerPhone,
            productName: o.productName,
            quantity: o.quantity,
            totalAmountNaira: o.totalAmountNaira,
            totalAmountFormatted: o.totalAmountFormatted,
            status: o.status,
            createdAt: o.createdAt,
          }));

        // Smart Customer Segments from real order history
        const byPhone = new Map<
          string,
          { name: string; phone: string; orderCount: number; totalSpentNaira: number; lastOrderAt: string }
        >();
        for (const o of paidOrders) {
          const key = (o.customerPhone || o.customerName || "").trim();
          if (!key) continue;
          const createdIso =
            o.createdAt instanceof Date
              ? o.createdAt.toISOString()
              : String(o.createdAt);
          const prev = byPhone.get(key);
          if (prev) {
            prev.orderCount += 1;
            prev.totalSpentNaira += o.totalAmountNaira || 0;
            if (createdIso > prev.lastOrderAt) prev.lastOrderAt = createdIso;
          } else {
            byPhone.set(key, {
              name: o.customerName || "Customer",
              phone: o.customerPhone || "",
              orderCount: 1,
              totalSpentNaira: o.totalAmountNaira || 0,
              lastOrderAt: createdIso,
            });
          }
        }
        const customersList = Array.from(byPhone.values());
        const thirtyDaysAgoIso = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
        const segments = {
          repeatBuyers: customersList.filter((c) => c.orderCount >= 2),
          highSpenders: customersList
            .filter((c) => c.totalSpentNaira >= 50000)
            .sort((a, b) => b.totalSpentNaira - a.totalSpentNaira),
          inactive30d: customersList.filter((c) => c.lastOrderAt < thirtyDaysAgoIso),
          newsletterOnly: marketing.subscribers.filter(
            (s) => s.status === "ACTIVE" && (!s.phone || !byPhone.has(s.phone)),
          ),
        };

        return sendJson(res, 200, {
          marketing,
          abandonedOrders,
          segments,
        });
      }

      // 15g-mkt6. Merchant Add Subscriber (`POST /api/v1/vendor/marketing/subscribers`)
      if (req.method === "POST" && path === "/api/v1/vendor/marketing/subscribers") {
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          email?: string;
          phone?: string;
          name?: string;
          tags?: string[];
        };
        const result = await addMarketingSubscriber(engine.vendor.id, {
          email: body.email || "",
          phone: body.phone,
          name: body.name,
          source: "MANUAL",
          tags: body.tags,
        });
        return sendJson(res, 201, { ok: true, ...result });
      }

      // 15g-mkt7. Merchant Remove Subscriber (`DELETE /api/v1/vendor/marketing/subscribers/:id`)
      if (
        req.method === "DELETE" &&
        path.startsWith("/api/v1/vendor/marketing/subscribers/")
      ) {
        const subId = decodeURIComponent(
          path.slice("/api/v1/vendor/marketing/subscribers/".length),
        );
        const state = await removeMarketingSubscriber(engine.vendor.id, subId);
        return sendJson(res, 200, { ok: true, state });
      }

      // 15g-mkt8. Merchant Send Email Broadcast (`POST /api/v1/vendor/marketing/broadcast`)
      if (req.method === "POST" && path === "/api/v1/vendor/marketing/broadcast") {
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          subject?: string;
          message?: string;
          tagFilter?: string;
        };
        const result = await sendMarketingBroadcast(
          engine.vendor.id,
          engine.vendor.businessName,
          {
            subject: body.subject || "",
            message: body.message || "",
            tagFilter: body.tagFilter,
          },
        );
        return sendJson(res, 200, { ok: true, ...result });
      }

      // 15g-mkt9. Merchant Upsert Lead Capture Form (`POST /api/v1/vendor/marketing/forms`)
      if (req.method === "POST" && path === "/api/v1/vendor/marketing/forms") {
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          id?: string;
          title?: string;
          description?: string;
          slug?: string;
          fields?: Array<{
            key: string;
            label: string;
            type: "text" | "email" | "phone" | "number" | "textarea" | "select" | "checkbox";
            required: boolean;
            placeholder?: string;
            options?: string[];
          }>;
          autoReplyMessage?: string;
          active?: boolean;
        };
        const result = await upsertLeadCaptureForm(engine.vendor.id, {
          id: body.id,
          title: body.title || "",
          description: body.description,
          slug: body.slug,
          fields: body.fields,
          autoReplyMessage: body.autoReplyMessage,
          active: body.active,
        });
        return sendJson(res, 201, { ok: true, ...result });
      }

      // 15g-mkt10. Merchant Delete Lead Capture Form (`DELETE /api/v1/vendor/marketing/forms/:id`)
      if (
        req.method === "DELETE" &&
        path.startsWith("/api/v1/vendor/marketing/forms/")
      ) {
        const formId = decodeURIComponent(
          path.slice("/api/v1/vendor/marketing/forms/".length),
        );
        const state = await deleteLeadCaptureForm(engine.vendor.id, formId);
        return sendJson(res, 200, { ok: true, state });
      }

      // 15g-mkt11. Merchant Update Lead Submission Status (`PATCH /api/v1/vendor/marketing/submissions/:id`)
      if (
        req.method === "PATCH" &&
        path.startsWith("/api/v1/vendor/marketing/submissions/")
      ) {
        const subId = decodeURIComponent(
          path.slice("/api/v1/vendor/marketing/submissions/".length),
        );
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          status?: LeadPipelineStatus;
        };
        const state = await updateLeadSubmissionStatus(
          engine.vendor.id,
          subId,
          body.status || "CONTACTED",
        );
        return sendJson(res, 200, { ok: true, state });
      }

      // 15g-mkt12. Merchant Save Announcement Bar & Welcome Popup (`PUT /api/v1/vendor/marketing/bar-popup`)
      if (req.method === "PUT" && path === "/api/v1/vendor/marketing/bar-popup") {
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          announcementBar?: Record<string, unknown>;
          welcomePopup?: Record<string, unknown>;
        };
        const state = await saveBarAndPopupConfig(engine.vendor.id, {
          announcementBar: body.announcementBar as any,
          welcomePopup: body.welcomePopup as any,
        });
        tenantPool.invalidateSlug(engine.vendor.slug);
        return sendJson(res, 200, { ok: true, state });
      }

      // 15g-mkt13. Merchant Create Campaign Link (`POST /api/v1/vendor/marketing/campaigns`)
      if (req.method === "POST" && path === "/api/v1/vendor/marketing/campaigns") {
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          name?: string;
          utmSource?: string;
          utmMedium?: string;
          utmCampaign?: string;
          destinationPath?: string;
        };
        const result = await createCampaignLink(engine.vendor.id, {
          name: body.name || "",
          utmSource: body.utmSource || "instagram",
          utmMedium: body.utmMedium || "social",
          utmCampaign: body.utmCampaign || "",
          destinationPath: body.destinationPath,
        });
        return sendJson(res, 201, { ok: true, ...result });
      }

      // 15g-mkt14. Merchant Delete Campaign Link (`DELETE /api/v1/vendor/marketing/campaigns/:id`)
      if (
        req.method === "DELETE" &&
        path.startsWith("/api/v1/vendor/marketing/campaigns/")
      ) {
        const campId = decodeURIComponent(
          path.slice("/api/v1/vendor/marketing/campaigns/".length),
        );
        const state = await deleteCampaignLink(engine.vendor.id, campId);
        return sendJson(res, 200, { ok: true, state });
      }

      // 15g-mkt15. CartFlows-Style Upsell Offers (`POST /api/v1/vendor/marketing/upsells` & `DELETE /:id`)
      if (req.method === "POST" && path === "/api/v1/vendor/marketing/upsells") {
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          id?: string;
          title?: string;
          badgeText?: string;
          triggerProductSkus?: string[];
          upsellProductSku?: string;
          offerDiscountPercent?: number;
          active?: boolean;
        };
        const result = await saveUpsellOffer(engine.vendor.id, {
          id: body.id,
          title: body.title || "",
          badgeText: body.badgeText,
          triggerProductSkus: body.triggerProductSkus,
          upsellProductSku: body.upsellProductSku || "",
          offerDiscountPercent: body.offerDiscountPercent,
          active: body.active,
        });
        tenantPool.invalidateSlug(engine.vendor.slug);
        return sendJson(res, 201, { ok: true, ...result });
      }
      if (req.method === "DELETE" && path.startsWith("/api/v1/vendor/marketing/upsells/")) {
        const id = decodeURIComponent(path.slice("/api/v1/vendor/marketing/upsells/".length));
        const state = await deleteUpsellOffer(engine.vendor.id, id);
        tenantPool.invalidateSlug(engine.vendor.slug);
        return sendJson(res, 200, { ok: true, state });
      }

      // 15g-mkt16. CartFlows-Style Product Combos / Bundles (`POST /api/v1/vendor/marketing/combos` & `DELETE /:id`)
      if (req.method === "POST" && path === "/api/v1/vendor/marketing/combos") {
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          id?: string;
          title?: string;
          description?: string;
          productSkus?: string[];
          discountPercent?: number;
          active?: boolean;
        };
        const result = await saveProductCombo(engine.vendor.id, {
          id: body.id,
          title: body.title || "",
          description: body.description,
          productSkus: body.productSkus || [],
          discountPercent: body.discountPercent ?? 10,
          active: body.active,
        });
        tenantPool.invalidateSlug(engine.vendor.slug);
        return sendJson(res, 201, { ok: true, ...result });
      }
      if (req.method === "DELETE" && path.startsWith("/api/v1/vendor/marketing/combos/")) {
        const id = decodeURIComponent(path.slice("/api/v1/vendor/marketing/combos/".length));
        const state = await deleteProductCombo(engine.vendor.id, id);
        tenantPool.invalidateSlug(engine.vendor.slug);
        return sendJson(res, 200, { ok: true, state });
      }

      // 15g-mkt17. Automatic Quantity / Volume Discounts (`POST /api/v1/vendor/marketing/quantity-discounts` & `DELETE /:id`)
      if (req.method === "POST" && path === "/api/v1/vendor/marketing/quantity-discounts") {
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          id?: string;
          name?: string;
          minQuantity?: number;
          discountPercent?: number;
          category?: string;
          active?: boolean;
        };
        const result = await saveAutoQuantityDiscount(engine.vendor.id, {
          id: body.id,
          name: body.name || "",
          minQuantity: body.minQuantity ?? 3,
          discountPercent: body.discountPercent ?? 10,
          category: body.category,
          active: body.active,
        });
        tenantPool.invalidateSlug(engine.vendor.slug);
        return sendJson(res, 201, { ok: true, ...result });
      }
      if (
        req.method === "DELETE" &&
        path.startsWith("/api/v1/vendor/marketing/quantity-discounts/")
      ) {
        const id = decodeURIComponent(
          path.slice("/api/v1/vendor/marketing/quantity-discounts/".length),
        );
        const state = await deleteAutoQuantityDiscount(engine.vendor.id, id);
        tenantPool.invalidateSlug(engine.vendor.slug);
        return sendJson(res, 200, { ok: true, state });
      }

      // 15g-mkt18. Multi-Banner Library (`POST /banners`, `DELETE /banners/:id`)
      if (req.method === "POST" && path === "/api/v1/vendor/marketing/banners") {
        const body = JSON.parse((await readRawBody(req)) || "{}") as Record<string, unknown>;
        const result = await upsertMarketingBanner(engine.vendor.id, body as any);
        tenantPool.invalidateSlug(engine.vendor.slug);
        return sendJson(res, 201, { ok: true, ...result });
      }
      if (req.method === "DELETE" && path.startsWith("/api/v1/vendor/marketing/banners/")) {
        const id = decodeURIComponent(path.slice("/api/v1/vendor/marketing/banners/".length));
        const state = await deleteMarketingBanner(engine.vendor.id, id);
        tenantPool.invalidateSlug(engine.vendor.slug);
        return sendJson(res, 200, { ok: true, state });
      }

      // 15g-mkt19. Multi-Popup Library (`POST /popups`, `DELETE /popups/:id`)
      if (req.method === "POST" && path === "/api/v1/vendor/marketing/popups") {
        const body = JSON.parse((await readRawBody(req)) || "{}") as Record<string, unknown>;
        const result = await upsertMarketingPopup(engine.vendor.id, body as any);
        tenantPool.invalidateSlug(engine.vendor.slug);
        return sendJson(res, 201, { ok: true, ...result });
      }
      if (req.method === "DELETE" && path.startsWith("/api/v1/vendor/marketing/popups/")) {
        const id = decodeURIComponent(path.slice("/api/v1/vendor/marketing/popups/".length));
        const state = await deleteMarketingPopup(engine.vendor.id, id);
        tenantPool.invalidateSlug(engine.vendor.slug);
        return sendJson(res, 200, { ok: true, state });
      }

      // 15g-mkt20. Toggle Active/Inactive for Any Marketing Campaign (`PATCH /api/v1/vendor/marketing/:kind/:id/toggle`)
      if (
        req.method === "PATCH" &&
        path.startsWith("/api/v1/vendor/marketing/") &&
        path.endsWith("/toggle")
      ) {
        const rest = path.slice("/api/v1/vendor/marketing/".length).split("/");
        const kindParam = rest[0] || "";
        const itemId = decodeURIComponent(rest[1] || "");
        const kindMap: Record<
          string,
          "banners" | "popups" | "upsells" | "combos" | "quantityDiscounts" | "forms"
        > = {
          banners: "banners",
          popups: "popups",
          upsells: "upsells",
          combos: "combos",
          "quantity-discounts": "quantityDiscounts",
          forms: "forms",
        };
        const mappedKind = kindMap[kindParam];
        if (!mappedKind || !itemId) {
          throw new HttpError(400, "Invalid marketing item type or ID.");
        }
        const body = JSON.parse((await readRawBody(req)) || "{}") as { active?: boolean };
        const state = await toggleMarketingItemActive(
          engine.vendor.id,
          mappedKind,
          itemId,
          body.active,
        );
        tenantPool.invalidateSlug(engine.vendor.slug);
        return sendJson(res, 200, { ok: true, state });
      }

      // 15g-cat1. WooCommerce-Style Hierarchical Vendor Categories (`GET/POST/DELETE /api/v1/vendor/categories`)
      if (req.method === "GET" && path === "/api/v1/vendor/categories") {
        const categories = await getVendorCategories(engine.vendor.id);
        return sendJson(res, 200, { categories });
      }
      if (req.method === "POST" && path === "/api/v1/vendor/categories") {
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          id?: string;
          name?: string;
          slug?: string;
          parentId?: string | null;
          description?: string;
        };
        const result = await upsertVendorCategory(engine.vendor.id, {
          id: body.id,
          name: body.name || "",
          slug: body.slug,
          parentId: body.parentId ?? null,
          description: body.description,
        });
        tenantPool.invalidateSlug(engine.vendor.slug);
        return sendJson(res, 201, { ok: true, ...result });
      }
      if (req.method === "DELETE" && path.startsWith("/api/v1/vendor/categories/")) {
        const id = decodeURIComponent(path.slice("/api/v1/vendor/categories/".length));
        const categories = await deleteVendorCategory(engine.vendor.id, id);
        tenantPool.invalidateSlug(engine.vendor.slug);
        return sendJson(res, 200, { ok: true, categories });
      }

      // 15g-sf2. Public Storefront Instant Checkout (`POST /api/v1/public/storefront/checkout` & `POST /api/v1/public/storefront/:slug/checkout`)
      if (
        req.method === "POST" &&
        (path === "/api/v1/public/storefront/checkout" ||
          (path.startsWith("/api/v1/public/storefront/") &&
            path.endsWith("/checkout")))
      ) {
        let storefrontEngine = engine;
        if (isDatabaseMode) {
          const parts = path.startsWith("/api/v1/public/storefront/")
            ? path.slice("/api/v1/public/storefront/".length).split("/")
            : [];
          const slugParam =
            parts.length >= 2 ? decodeURIComponent(parts[0] || "").trim() : "";
          if (!slugParam) {
            throw new HttpError(404, "Storefront slug is required.");
          }
          const loaded = await tenantPool.getOrLoadBySlug(slugParam, true);
          if (!loaded) {
            throw new HttpError(
              404,
              `Storefront "${slugParam}" was not found.`,
            );
          }
          storefrontEngine = loaded;
          const sfFlags = await getVendorAdminFlags({
            vendorId: storefrontEngine.vendor.id,
          });
          if (sfFlags?.storePaused) {
            throw new HttpError(
              503,
              "This store is temporarily unavailable and cannot accept new orders.",
            );
          }
          // Refresh live supplier stock BEFORE reserving so resellers can never oversell
          await refreshMirroredProductsFromSuppliers(storefrontEngine);
        }
        const body = JSON.parse((await readRawBody(req)) || "{}") as Parameters<
          typeof storefrontEngine.createPublicStorefrontOrder
        >[0];
        if (isDatabaseMode && Array.isArray(body.items) && body.items.length > 0) {
          const mState = await getVendorMarketingState(storefrontEngine.vendor.id).catch(
            () => null,
          );
          if (mState) {
            const cartLines = body.items
              .map((raw) => {
                const prod = storefrontEngine.products.find(
                  (p) =>
                    (raw.productId && p.id === raw.productId) ||
                    (raw.productSku &&
                      p.skuCode.toUpperCase() === raw.productSku.trim().toUpperCase()),
                );
                if (!prod) return null;
                const matchedVar =
                  raw.variantId || raw.variantSku
                    ? prod.variants?.find(
                        (v) =>
                          (raw.variantId && v.id === raw.variantId) ||
                          (raw.variantSku &&
                            v.skuCode.toUpperCase() === raw.variantSku.trim().toUpperCase()),
                      )
                    : undefined;
                return {
                  skuCode: prod.skuCode,
                  category: prod.category || "",
                  quantity: Math.max(1, Math.round(Number(raw.quantity) || 1)),
                  unitPriceKobo: matchedVar?.priceKobo ?? prod.basePriceKobo,
                };
              })
              .filter((x): x is NonNullable<typeof x> => Boolean(x));
            const funnelDisc = computeMarketingCartDiscountKobo(mState, cartLines);
            if (funnelDisc.discountKobo > 0n) {
              body.extraDiscountKobo = funnelDisc.discountKobo;
            }
          }
        }
        const created =
          await storefrontEngine.createPublicStorefrontOrder(body);
        await storefrontEngine.flushPersistence();

        if (isDatabaseMode && body.utmCampaign) {
          await recordCampaignOrderConversion(
            storefrontEngine.vendor.id,
            body.utmCampaign,
            Number(created.receipt?.totalAmountNaira || 0),
          );
        }

        // Release this shopper's temporary ActiveCartHold now that stock is permanently reserved on the Order
        if (isDatabaseMode) {
          const shopperSidHeader = req.headers["x-shopper-sid"];
          const shopperSid =
            (body as { sessionId?: string }).sessionId ||
            (Array.isArray(shopperSidHeader)
              ? shopperSidHeader[0]
              : shopperSidHeader) ||
            "";
          if (shopperSid.trim()) {
            await releaseShopperCartHoldsDb(
              shopperSid.trim(),
              storefrontEngine.vendor.id,
            );
          }
        }

        if (
          isDatabaseMode &&
          Array.isArray(body.items) &&
          body.items.length > 0
        ) {
          const placedOrder = storefrontEngine.orders.find(
            (o) =>
              o.shortCode.toUpperCase() ===
              created.orderShortCode.toUpperCase(),
          );
          const orderedItems =
            placedOrder?.items && placedOrder.items.length > 0
              ? placedOrder.items.map((it) => ({
                  productSku: it.productSku,
                  quantity: Math.max(1, Number(it.quantity) || 1),
                  variantSku: it.variantSku,
                }))
              : body.items
                  .filter((it) => Boolean(it.productSku))
                  .map((it) => ({
                    productSku: it.productSku!,
                    quantity: Math.max(1, Number(it.quantity) || 1),
                    variantSku: it.variantSku,
                  }));

          // 1. If reseller sold mirrored supplier items -> reserve stock on supplier + sibling resellers + create supplier dropship split order
          await syncMirroredOrderStockWithSupplier(
            storefrontEngine.vendor.id,
            orderedItems,
            tenantPool,
            placedOrder
              ? {
                  shortCode: placedOrder.shortCode,
                  customerName: placedOrder.customerName,
                  customerPhone: placedOrder.customerPhone,
                  deliveryAddress: placedOrder.deliveryAddress,
                  shippingZoneName: placedOrder.shippingZoneName,
                  status: "PENDING_PAYMENT",
                  totalAmountKobo: placedOrder.totalAmountKobo,
                  shippingFeeKobo: placedOrder.shippingFeeKobo,
                  supplierShareKobo: placedOrder.supplierShareKobo ?? 0n,
                  resellerShareKobo:
                    placedOrder.resellerShareKobo ??
                    placedOrder.totalAmountKobo,
                  platformFeeKobo: placedOrder.platformFeeKobo ?? 0n,
                  resellerBusinessName: storefrontEngine.vendor.businessName,
                  phase: "RESERVE",
                }
              : undefined,
          );

          // 2. If vendor/supplier sold their own product directly -> propagate reduced available stock to all downstream resellers
          for (const it of orderedItems) {
            const p = storefrontEngine.products.find(
              (prod) =>
                prod.skuCode.toUpperCase() === it.productSku.toUpperCase(),
            );
            if (p && !p.customFields?.supplierSku) {
              await propagateSupplierProductUpdateToResellers(
                storefrontEngine.vendor.id,
                storefrontEngine.vendor.slug,
                p.skuCode,
                {
                  stockTotal: p.stockTotal,
                  stockReserved: p.stockReserved,
                },
                tenantPool,
              );
            }
          }
        }
        return sendJson(res, 201, {
          status: "created",
          orderShortCode: created.orderShortCode,
          receipt: created.receipt,
          state: created.state,
        });
      }

      // 15g-sf2a. Public Storefront Instant Card Payment Confirmation (`POST /api/v1/public/storefront/:slug/orders/:shortCode/pay`)
      if (
        req.method === "POST" &&
        path.startsWith("/api/v1/public/storefront/") &&
        path.includes("/orders/") &&
        path.endsWith("/pay")
      ) {
        const rest = path.slice("/api/v1/public/storefront/".length);
        const segments = rest.split("/");
        const slugParam = decodeURIComponent(segments[0] || "").trim();
        const shortCode = decodeURIComponent(segments[2] || "").trim();
        if (!slugParam || !shortCode) {
          throw new HttpError(
            400,
            "Storefront slug and order shortCode are required.",
          );
        }
        let storefrontEngine = engine;
        if (isDatabaseMode) {
          const loaded = await tenantPool.getOrLoadBySlug(slugParam, true);
          if (!loaded) {
            throw new HttpError(
              404,
              `Storefront "${slugParam}" was not found.`,
            );
          }
          storefrontEngine = loaded;
        }
        if (!storefrontEngine.monnify.isMockMode()) {
          throw new HttpError(
            409,
            "Instant card confirmation is only enabled in sandbox/mock mode. Please complete payment via the bank transfer virtual account.",
          );
        }
        const order = storefrontEngine.orders.find(
          (o) => o.shortCode.toUpperCase() === shortCode.toUpperCase(),
        );
        if (!order) {
          throw new HttpError(404, `Order "${shortCode}" was not found.`);
        }
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          amountNaira?: number;
          payerName?: string;
        };
        const amountNaira =
          Number.isFinite(Number(body.amountNaira)) &&
          Number(body.amountNaira) > 0
            ? Number(body.amountNaira)
            : Number(order.totalAmountKobo) / 100;

        const txRef = `MNFY|CARD|${order.shortCode}|${Date.now()}`;
        storefrontEngine.monnify.seedMockVerifiedTransfer({
          providerTransactionRef: txRef,
          paymentReference: order.invoiceReference,
          invoiceReference: order.invoiceReference,
          paymentStatus: "PAID",
          amountPaidKobo: nairaToKobo(amountNaira),
          payerName: body.payerName?.trim() || order.customerName,
          payerBankName: "Card Checkout (Monnify)",
          paymentMethod: "CARD",
          serverVerifiedAt: new Date(),
          rawResponse: {
            simulated: true,
            cardCheckout: true,
            orderShortCode: order.shortCode,
          },
        });
        const rawPayload = JSON.stringify({
          eventType: "SUCCESSFUL_TRANSACTION",
          eventData: {
            transactionReference: txRef,
            paymentReference: order.invoiceReference,
            amountPaid: amountNaira,
          },
        });
        const signature =
          storefrontEngine.monnify.signPayloadForTesting(rawPayload);
        await storefrontEngine.reconcileMonnifyWebhook({
          rawBody: rawPayload,
          signatureHeader: signature,
          providerTransactionRef: txRef,
        });
        await storefrontEngine.flushPersistence();

        if (isDatabaseMode) {
          const paidOrder = storefrontEngine.orders.find(
            (o) => o.shortCode.toUpperCase() === order.shortCode.toUpperCase(),
          );
          const orderedItems =
            paidOrder?.items && paidOrder.items.length > 0
              ? paidOrder.items.map((it) => ({
                  productSku: it.productSku,
                  quantity: Math.max(1, Number(it.quantity) || 1),
                  variantSku: it.variantSku,
                }))
              : [
                  {
                    productSku: order.productSku,
                    quantity: Math.max(1, order.quantity),
                  },
                ];

          // Sync PAID stock decrement & SETTLED payment split to upstream supplier + sibling resellers
          await syncMirroredOrderStockWithSupplier(
            storefrontEngine.vendor.id,
            orderedItems,
            tenantPool,
            paidOrder
              ? {
                  shortCode: paidOrder.shortCode,
                  customerName: paidOrder.customerName,
                  customerPhone: paidOrder.customerPhone,
                  deliveryAddress: paidOrder.deliveryAddress,
                  shippingZoneName: paidOrder.shippingZoneName,
                  status: "PAID",
                  totalAmountKobo: paidOrder.totalAmountKobo,
                  shippingFeeKobo: paidOrder.shippingFeeKobo,
                  supplierShareKobo: paidOrder.supplierShareKobo ?? 0n,
                  resellerShareKobo:
                    paidOrder.resellerShareKobo ?? paidOrder.totalAmountKobo,
                  platformFeeKobo: paidOrder.platformFeeKobo ?? 0n,
                  resellerBusinessName: storefrontEngine.vendor.businessName,
                  phase: "PAID",
                }
              : undefined,
          );

          // If vendor/supplier owns the product, propagate paid stock decrement to all resellers
          for (const it of orderedItems) {
            const p = storefrontEngine.products.find(
              (prod) =>
                prod.skuCode.toUpperCase() === it.productSku.toUpperCase(),
            );
            if (p && !p.customFields?.supplierSku) {
              await propagateSupplierProductUpdateToResellers(
                storefrontEngine.vendor.id,
                storefrontEngine.vendor.slug,
                p.skuCode,
                {
                  stockTotal: p.stockTotal,
                  stockReserved: p.stockReserved,
                },
                tenantPool,
              );
            }
          }
        }

        return sendJson(res, 200, {
          status: "paid",
          receipt: storefrontEngine.getPublicOrderReceipt(order.shortCode),
        });
      }

      // 15g-sf2b. Public Storefront Bookable Product Request (`POST /api/v1/public/storefront/:slug/bookings`)
      if (
        req.method === "POST" &&
        (path === "/api/v1/public/storefront/bookings" ||
          (path.startsWith("/api/v1/public/storefront/") &&
            path.endsWith("/bookings")))
      ) {
        let storefrontEngine = engine;
        if (isDatabaseMode && path.startsWith("/api/v1/public/storefront/")) {
          const parts = path
            .slice("/api/v1/public/storefront/".length)
            .split("/");
          const slugParam =
            parts.length >= 2 ? decodeURIComponent(parts[0] || "").trim() : "";
          if (slugParam) {
            const loaded = await tenantPool.getOrLoadBySlug(slugParam, true);
            if (!loaded) {
              throw new HttpError(
                404,
                `Storefront "${slugParam}" was not found.`,
              );
            }
            storefrontEngine = loaded;
            const sfFlags = await getVendorAdminFlags({
              vendorId: storefrontEngine.vendor.id,
            });
            if (sfFlags?.storePaused) {
              throw new HttpError(
                503,
                "This store is temporarily unavailable and cannot accept new bookings.",
              );
            }
          }
        }
        const vendorPlanOrRole = String(
          storefrontEngine.vendor.subscription?.planId ||
            storefrontEngine.vendor.role ||
            "GROWTH",
        ).toUpperCase();
        if (vendorPlanOrRole === "RESELLER" || vendorPlanOrRole === "FREE") {
          throw new HttpError(
            403,
            "Advance product booking on storefront is available for Solo Brand (Starter), Growth, and Concierge (Pro) stores.",
          );
        }
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          clientName: string;
          clientOrganization?: string;
          clientPhone: string;
          clientType?:
            | "WHOLESALER"
            | "RESELLER_NETWORK"
            | "RETAIL_CHAIN"
            | "VIP_BUYER"
            | "CORPORATE";
          productSku: string;
          quantity: number;
          targetDeliveryDate?: string;
          notes?: string;
        };
        if (
          !body.clientName?.trim() ||
          !body.clientPhone?.trim() ||
          !body.productSku?.trim()
        ) {
          throw new HttpError(
            400,
            "clientName, clientPhone, and productSku are required.",
          );
        }
        const targetProduct = storefrontEngine.products.find(
          (p) =>
            p.skuCode.toUpperCase() === body.productSku.trim().toUpperCase(),
        );
        if (!targetProduct) {
          throw new HttpError(404, `Product "${body.productSku}" not found.`);
        }
        if (targetProduct.customFields?.isBookable !== "true") {
          throw new HttpError(
            400,
            "This product is not enabled for advance booking.",
          );
        }
        const moq = Math.max(
          1,
          Number(targetProduct.customFields?.bookingMoq || 1),
        );
        const leadDays = Math.max(
          1,
          Number(targetProduct.customFields?.bookingLeadTimeDays || 3),
        );
        const depositPercent = Math.min(
          100,
          Math.max(
            10,
            Number(targetProduct.customFields?.bookingDepositPercent || 50),
          ),
        );
        const requestedQty = Math.max(1, Number(body.quantity) || 1);
        if (requestedQty < moq) {
          throw new HttpError(
            400,
            `Minimum booking quantity (MOQ) for ${targetProduct.name} is ${moq} units.`,
          );
        }
        const minDeliveryDate = new Date(
          Date.now() + leadDays * 24 * 60 * 60 * 1000,
        )
          .toISOString()
          .slice(0, 10);
        const deliveryDate =
          body.targetDeliveryDate && body.targetDeliveryDate >= minDeliveryDate
            ? body.targetDeliveryDate
            : minDeliveryDate;

        const totalAmountNaira =
          Math.round(Number(targetProduct.basePriceKobo) / 100) * requestedQty;
        const depositAmountNaira = Math.round(
          (totalAmountNaira * depositPercent) / 100,
        );

        let created: any;
        if (isDatabaseMode) {
          const reference = `BKG-${Math.floor(1000 + Math.random() * 9000)}`;
          const requestedAt = new Date().toISOString().replace("T", " ").slice(0, 16);
          const row = await prisma.wholesaleBooking.create({
            data: {
              vendorId: storefrontEngine.vendor.id,
              reference,
              clientName: body.clientName.trim(),
              clientOrganization: body.clientOrganization?.trim() || null,
              clientPhone: body.clientPhone.trim(),
              clientType: body.clientType || "VIP_BUYER",
              channel: "PORTAL",
              productSku: targetProduct.skuCode,
              productName: targetProduct.name || "Wholesale Merchandise",
              quantity: requestedQty,
              unitPriceNaira: Math.round(Number(targetProduct.basePriceKobo) / 100),
              totalAmountNaira,
              depositRequiredNaira: depositAmountNaira,
              depositPaidNaira: 0,
              depositStatus: "UNPAID",
              targetDeliveryDate: deliveryDate,
              requestedAt,
              status: "DEPOSIT_PENDING",
              notes: body.notes?.trim() || "Submitted via Storefront (Awaiting Deposit Payment)",
            },
          });
          created = {
            id: row.id,
            reference: row.reference,
            clientName: row.clientName,
            clientOrganization: row.clientOrganization || undefined,
            clientPhone: row.clientPhone,
            clientType: row.clientType,
            channel: row.channel,
            productSku: row.productSku,
            productName: row.productName,
            quantity: row.quantity,
            unitPriceNaira: row.unitPriceNaira,
            totalAmountNaira: row.totalAmountNaira,
            depositRequiredNaira: row.depositRequiredNaira,
            depositPaidNaira: row.depositPaidNaira,
            depositStatus: row.depositStatus,
            targetDeliveryDate: row.targetDeliveryDate,
            requestedAt: row.requestedAt,
            status: row.status,
            notes: row.notes || undefined,
          };
        } else {
          created = storefrontEngine.saveWholesaleBooking({
            clientName: body.clientName.trim(),
            clientOrganization: body.clientOrganization?.trim(),
            clientPhone: body.clientPhone.trim(),
            clientType: body.clientType || "VIP_BUYER",
            channel: "PORTAL",
            productSku: targetProduct.skuCode,
            quantity: requestedQty,
            targetDeliveryDate: deliveryDate,
            notes: body.notes?.trim() || "Submitted via Storefront (Awaiting Deposit Payment)",
          });
          // Payment validates booking: keep booking in DEPOSIT_PENDING until upfront deposit is settled
          created.status = "DEPOSIT_PENDING";
          await storefrontEngine.flushPersistence();
        }
        return sendJson(res, 201, {
          status: "awaiting_payment",
          booking: created,
          depositPercent,
          depositAmountNaira,
          totalAmountNaira,
          paymentRequired: true,
        });
      }

      // 15g-sf2c. Public Storefront Booking Deposit Payment Confirmation (`POST /api/v1/public/storefront/:slug/bookings/:bookingCode/pay`)
      if (
        req.method === "POST" &&
        path.startsWith("/api/v1/public/storefront/") &&
        path.includes("/bookings/") &&
        path.endsWith("/pay")
      ) {
        const rest = path.slice("/api/v1/public/storefront/".length);
        const parts = rest.split("/");
        const slugParam = decodeURIComponent(parts[0] || "").trim();
        const bookingCode = decodeURIComponent(parts[2] || "").trim();
        const loaded = isDatabaseMode
          ? await tenantPool.getOrLoadBySlug(slugParam, true)
          : engine;
        if (!loaded) {
          throw new HttpError(404, `Storefront "${slugParam}" was not found.`);
        }
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          paymentMethod?: "CARD" | "BANK_TRANSFER";
          paymentReference?: string;
          depositAmountNaira?: number;
        };
        let targetBooking: any = null;
        let dbBookingRow: any = null;
        if (isDatabaseMode) {
          const cleanCode = bookingCode.trim();
          const isUuid = /^[0-9a-fA-F-]{36}$/.test(cleanCode);
          dbBookingRow = await prisma.wholesaleBooking.findFirst({
            where: {
              vendorId: loaded.vendor.id,
              OR: [
                { reference: cleanCode.toUpperCase() },
                ...(isUuid ? [{ id: cleanCode }] : []),
              ],
            },
          });
        }
        if (!dbBookingRow) {
          targetBooking = loaded.getWholesaleBookings().find(
            (b) =>
              b.reference.toUpperCase() === bookingCode.toUpperCase() ||
              b.id === bookingCode,
          );
        }
        if (!targetBooking && !dbBookingRow) {
          throw new HttpError(404, `Booking "${bookingCode}" was not found. If this booking was created before the latest update, please submit the booking again.`);
        }
        const current = dbBookingRow || targetBooking;
        const paidNaira =
          body.depositAmountNaira && body.depositAmountNaira > 0
            ? Math.round(body.depositAmountNaira)
            : Number(current.depositRequiredNaira || 0);
        const nextDepositStatus =
          paidNaira >= Number(current.depositRequiredNaira || 0) ? "PAID" : "PARTIAL";
        const nextNotes = `${current.notes ? `${current.notes} · ` : ""}Validated via ${body.paymentMethod || "CARD"} (${body.paymentReference || `BKPAY-${Date.now().toString(36).toUpperCase()}`})`;

        if (dbBookingRow) {
          const updated = await prisma.wholesaleBooking.update({
            where: { id: dbBookingRow.id },
            data: {
              depositPaidNaira: paidNaira,
              depositStatus: nextDepositStatus,
              status: "DEPOSIT_PAID",
              notes: nextNotes,
            },
          });
          targetBooking = {
            id: updated.id,
            reference: updated.reference,
            clientName: updated.clientName,
            clientOrganization: updated.clientOrganization || undefined,
            clientPhone: updated.clientPhone,
            clientType: updated.clientType,
            channel: updated.channel,
            productSku: updated.productSku,
            productName: updated.productName,
            quantity: updated.quantity,
            unitPriceNaira: updated.unitPriceNaira,
            totalAmountNaira: updated.totalAmountNaira,
            depositRequiredNaira: updated.depositRequiredNaira,
            depositPaidNaira: updated.depositPaidNaira,
            depositStatus: updated.depositStatus,
            targetDeliveryDate: updated.targetDeliveryDate,
            requestedAt: updated.requestedAt,
            status: updated.status,
            notes: updated.notes || undefined,
          };
        } else {
          targetBooking.depositPaidNaira = paidNaira;
          targetBooking.depositStatus = nextDepositStatus;
          targetBooking.status = "DEPOSIT_PAID";
          targetBooking.notes = nextNotes;
          await loaded.flushPersistence();
        }

        if (isDatabaseMode) {
          await prisma.vendorNotification
            .create({
              data: {
                vendorId: loaded.vendor.id,
                notificationKey: `booking-paid-${targetBooking.reference}`,
                title: `Booking Validated & Paid (${targetBooking.reference})`,
                message: `${targetBooking.clientName} paid ₦${paidNaira.toLocaleString()} deposit for ${targetBooking.quantity}× ${targetBooking.productName} (Target: ${targetBooking.targetDeliveryDate}).`,
                category: "ORDERS",
                targetView: "bookings",
                targetRef: targetBooking.reference,
                linkText: "Open Bookings",
                isRead: false,
                isDismissed: false,
              },
            })
            .catch(() => {});
        }
        return sendJson(res, 200, {
          status: "validated",
          booking: targetBooking,
        });
      }

      // 15i-auto. Dashboard REST API: Toggle Subscription Auto-Renew (`POST /api/v1/vendor/subscription/auto-renew`)
      if (req.method === "POST" && path === "/api/v1/vendor/subscription/auto-renew") {
        const body = JSON.parse((await readRawBody(req)) || "{}") as { autoRenew: boolean };
        const subscription = await engine.setSubscriptionAutoRenew(Boolean(body.autoRenew));
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "updated",
          subscription,
          state: engine.serializeState(),
        });
      }

      // 15g-sf3. Dashboard REST API: Get or Update Storefront & Website Config (`GET/PUT/PATCH /api/v1/vendor/storefront`)
      if (req.method === "GET" && path === "/api/v1/vendor/storefront") {
        const tierOverride = url.searchParams.get("tier") ?? undefined;
        return sendJson(res, 200, {
          storefrontConfig: engine.getStorefrontConfig(tierOverride),
        });
      }

      if (
        (req.method === "PUT" ||
          req.method === "PATCH" ||
          req.method === "POST") &&
        path === "/api/v1/vendor/storefront"
      ) {
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          config?: Record<string, unknown>;
          roleOrPlan?: string;
        } & Record<string, unknown>;
        const configPayload =
          body.config && typeof body.config === "object" ? body.config : body;
        const storefrontConfig = engine.updateStorefrontConfig(
          configPayload,
          typeof body.roleOrPlan === "string" ? body.roleOrPlan : undefined,
        );
        await engine.flushPersistence();
        return sendJson(res, 200, {
          status: "saved",
          storefrontConfig,
          state: engine.serializeState(),
        });
      }

      // 15h. Dashboard REST API: Publish Inventory to the WhatsApp Business Catalog
      if (req.method === "POST" && path === "/api/v1/vendor/catalog/sync") {
        const rawBody = await readRawBody(req);
        const body = rawBody
          ? (JSON.parse(rawBody) as { deleteMissing?: boolean })
          : {};
        const result = await engine.syncWhatsAppCatalog({
          deleteMissing: body.deleteMissing ?? true,
        });
        return sendJson(res, 200, { result, state: engine.serializeState() });
      }

      // 15i. Shipbubble Logistics API: Fetch Couriers, Wallet Balance & Config (`GET /api/v1/vendor/shipbubble/couriers`)
      if (
        req.method === "GET" &&
        path === "/api/v1/vendor/shipbubble/couriers"
      ) {
        const [couriers, wallet] = await Promise.all([
          engine.shipbubble.fetchCouriers(),
          engine.shipbubble.getWalletBalance(),
        ]);
        return sendJson(res, 200, {
          mode: engine.shipbubble.getMode(),
          couriers,
          wallet,
          config: engine.getShipbubbleConfig(),
          isHighestTier: engine.isHighestSubscriptionVendor(),
        });
      }

      // 15j. Shipbubble Logistics API: Validate Vendor Pickup Address (`POST /api/v1/vendor/shipbubble/validate-address`)
      if (
        req.method === "POST" &&
        path === "/api/v1/vendor/shipbubble/validate-address"
      ) {
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          address?: string;
        };
        const result = await engine.validateVendorPickupAddress(
          body.address ?? "",
        );
        await engine.flushPersistence();
        return sendJson(res, 200, {
          ...result,
          state: engine.serializeState(),
        });
      }

      // 15k. Shipbubble Logistics API: Update Vendor Shipbubble Config (`PATCH /api/v1/vendor/shipbubble/config`)
      if (
        (req.method === "PATCH" || req.method === "POST") &&
        path === "/api/v1/vendor/shipbubble/config"
      ) {
        const body = JSON.parse((await readRawBody(req)) || "{}") as Record<
          string,
          unknown
        >;
        const config = engine.updateShipbubbleConfig(body);
        await engine.flushPersistence();
        return sendJson(res, 200, {
          config,
          state: engine.serializeState(),
        });
      }

      // 15l. Shipbubble Logistics API: Fetch Live Order Courier Rates (`POST /api/v1/vendor/orders/:code/shipbubble/rates`)
      if (
        req.method === "POST" &&
        path.startsWith("/api/v1/vendor/orders/") &&
        path.endsWith("/shipbubble/rates")
      ) {
        const shortCode = decodeURIComponent(
          path
            .replace("/api/v1/vendor/orders/", "")
            .replace("/shipbubble/rates", ""),
        );
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          deliveryAddress?: string;
          weightPreset?: "SMALL_BAG" | "SHOEBOX" | "CARTON" | "CUSTOM";
          customWeightKg?: number;
        };
        const rates = await engine.fetchOrderShipbubbleRates(shortCode, body);
        return sendJson(res, 200, rates);
      }

      // 15m. Shipbubble Logistics API: Book Courier & Generate Official Courier Receipt (`POST /api/v1/vendor/orders/:code/shipbubble/book`)
      if (
        req.method === "POST" &&
        path.startsWith("/api/v1/vendor/orders/") &&
        path.endsWith("/shipbubble/book")
      ) {
        const shortCode = decodeURIComponent(
          path
            .replace("/api/v1/vendor/orders/", "")
            .replace("/shipbubble/book", ""),
        );
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          requestToken?: string;
          courierId?: string;
          serviceCode?: string;
          deliveryAddress?: string;
          weightPreset?: "SMALL_BAG" | "SHOEBOX" | "CARTON" | "CUSTOM";
          customWeightKg?: number;
        };
        const booked = await engine.bookOrderShipbubbleCourier(shortCode, body);
        return sendJson(res, 200, {
          status: "booked",
          receipt: booked.receipt,
          state: engine.serializeState(),
        });
      }

      // 15n. Shipbubble Logistics API: Simulate / Update Courier Tracking Status (`POST /api/v1/vendor/orders/:code/shipbubble/simulate-status`)
      if (
        req.method === "POST" &&
        path.startsWith("/api/v1/vendor/orders/") &&
        path.endsWith("/shipbubble/simulate-status")
      ) {
        const shortCode = decodeURIComponent(
          path
            .replace("/api/v1/vendor/orders/", "")
            .replace("/shipbubble/simulate-status", ""),
        );
        const body = JSON.parse((await readRawBody(req)) || "{}") as {
          status:
            | "pending"
            | "confirmed"
            | "picked_up"
            | "in_transit"
            | "completed"
            | "cancelled";
        };
        const updated = await engine.handleShipbubbleWebhook({
          orderShortCode: shortCode,
          status: body.status,
        });
        return sendJson(res, 200, {
          status: updated.receipt.status,
          receipt: updated.receipt,
          state: engine.serializeState(),
        });
      }

      // 15o. Shipbubble Inbound Webhook (`POST /webhooks/shipbubble` or `POST /api/v1/integrations/shipbubble/webhook`)
      if (
        req.method === "POST" &&
        (path === "/webhooks/shipbubble" ||
          path === "/api/v1/integrations/shipbubble/webhook")
      ) {
        const rawBody = await readRawBody(req);
        const signature = req.headers["x-ship-signature"];
        if (
          typeof signature === "string" &&
          signature.length > 0 &&
          !engine.shipbubble.verifyWebhookSignature(rawBody, signature)
        ) {
          return sendJson(res, 401, {
            error: "Invalid Shipbubble x-ship-signature.",
          });
        }
        const payload = JSON.parse(rawBody || "{}") as {
          event?: string;
          status?:
            | "pending"
            | "confirmed"
            | "picked_up"
            | "in_transit"
            | "completed"
            | "cancelled";
          order_id?: string;
          orderShortCode?: string;
          tracking_url?: string;
          waybill_document?: string;
          courier?: { name?: string; tracking_code?: string };
        };
        const updated = await engine.handleShipbubbleWebhook(payload);
        return sendJson(res, 200, {
          status: "processed",
          receipt: updated.receipt,
        });
      }

      // 16. Local Simulator Endpoint: WhatsApp / Instagram / Facebook Vendor Keyword OR Buyer Inquiry (`POST /api/v1/simulate/whatsapp`)
      if (req.method === "POST" && path === "/api/v1/simulate/whatsapp") {
        const body = JSON.parse(await readRawBody(req)) as {
          role:
            | "VENDOR_KEYWORD"
            | "BUYER_INQUIRY"
            | "VENDOR_MANUAL_BUYER_REPLY";
          text: string;
          attachedImageUrl?: string;
          buyerPhone?: string;
          buyerName?: string;
          quotedStatusImagePhash?: string;
          simulateFastForwardIdleTimer?: boolean;
          sourceChannel?: "WHATSAPP" | "INSTAGRAM" | "FACEBOOK";
        };

        let attachedImageUrl = body.attachedImageUrl;
        let attachedPhash = body.quotedStatusImagePhash;

        // Extract inline image URL from message text if no explicit attachedImageUrl provided
        if (!attachedImageUrl && body.text) {
          const urlMatch =
            body.text.match(
              /https?:\/\/[^\s,]+(?:\.(?:jpg|jpeg|png|webp|gif|svg)|\?[^\s,]*)/i,
            ) || body.text.match(/https?:\/\/images\.unsplash\.com\/[^\s,]+/i);
          if (urlMatch) {
            attachedImageUrl = urlMatch[0];
          }
        }

        if (attachedImageUrl && attachedImageUrl.startsWith("data:")) {
          const saved = await mediaStore.saveDataUrl(attachedImageUrl);
          if (saved) {
            const apiBase = process.env.API_BASE_URL || "http://localhost:4000";
            attachedImageUrl = `${apiBase}/api/v1/media/${encodeURIComponent(saved.mediaId)}`;
            attachedPhash = attachedPhash || saved.phash;
          }
        } else if (attachedImageUrl && /^https?:\/\//i.test(attachedImageUrl)) {
          if (!attachedPhash) {
            try {
              const saved = await mediaStore.saveFromUrl(attachedImageUrl);
              if (saved) {
                attachedPhash = saved.phash;
              }
            } catch {
              // Non-blocking if remote host fails
            }
          }
        }

        if (body.role === "VENDOR_KEYWORD") {
          const resData = await engine.handleVendorWhatsAppKeyword(
            body.text,
            attachedImageUrl,
            attachedPhash,
          );
          return sendJson(res, 200, {
            ...resData,
            state: engine.serializeState(),
          });
        }

        if (body.role === "VENDOR_MANUAL_BUYER_REPLY") {
          if (
            body.text.trim().toLowerCase() === "resume" ||
            body.text.trim().toLowerCase() === "resume copilot"
          ) {
            await engine.handleResumeCopilot(body.buyerPhone);
          } else {
            await engine.recordVendorManualReplyInBuyerThread(
              body.text,
              body.buyerPhone,
            );
          }
          return sendJson(res, 200, { state: engine.serializeState() });
        }

        const inquiryResult = await engine.handleBuyerWhatsAppInquiry({
          buyerPhone: body.buyerPhone ?? "+2348099887766",
          buyerName: body.buyerName ?? "Chidinma Okafor",
          text: body.text,
          quotedStatusImagePhash: attachedPhash,
          attachedImageUrl,
          simulateFastForwardIdleTimer:
            body.simulateFastForwardIdleTimer ?? true,
          sourceChannel: body.sourceChannel,
        });

        return sendJson(res, 200, {
          ...inquiryResult,
          state: engine.serializeState(),
        });
      }

      // 16b. Unified Meta Messenger Platform & Instagram Direct Webhook (`GET /webhooks/meta` & `POST /webhooks/meta`)
      if (req.method === "GET" && path === "/webhooks/meta") {
        const mode = url.searchParams.get("hub.mode");
        const token = url.searchParams.get("hub.verify_token");
        const challenge = url.searchParams.get("hub.challenge");
        const expectedToken =
          process.env.META_VERIFY_TOKEN ??
          process.env.WHATSAPP_VERIFY_TOKEN ??
          "caterlog-whatsapp-verify-token";

        if (mode === "subscribe" && token === expectedToken && challenge) {
          res.writeHead(200, { "Content-Type": "text/plain" });
          res.end(challenge);
          return;
        }
        return sendJson(res, 403, {
          error: "Invalid Meta webhook verification token",
        });
      }

      if (req.method === "POST" && path === "/webhooks/meta") {
        const rawBody = await readRawBody(req);
        const body = JSON.parse(rawBody || "{}") as Parameters<
          typeof engine.handleMetaSocialWebhook
        >[0];
        const socialResult = await engine.handleMetaSocialWebhook(body);
        return sendJson(res, 200, {
          status: "acknowledged",
          ...socialResult,
          state: engine.serializeState(),
        });
      }

      // 17. Local Simulator Endpoint: Monnify Bank Transfer (`POST /api/v1/simulate/monnify-transfer`)
      if (
        req.method === "POST" &&
        path === "/api/v1/simulate/monnify-transfer"
      ) {
        if (!engine.monnify.isMockMode()) {
          throw new HttpError(
            409,
            `Manual transfer simulation is disabled while MONNIFY_MODE=${engine.monnify.getMode()}. Use the Monnify Bank Simulator for sandbox transfers, or switch MONNIFY_MODE=mock for local testing.`,
          );
        }
        const body = JSON.parse(await readRawBody(req)) as {
          orderShortCode: string;
          amountNaira: number;
          payerName?: string;
        };
        const order = engine.orders.find(
          (o) =>
            o.shortCode.toUpperCase() === body.orderShortCode.toUpperCase(),
        );
        if (!order) {
          return sendJson(res, 404, {
            error: `Order ${body.orderShortCode} not found`,
          });
        }

        const txRef = `MNFY|SIM|${order.shortCode}|${Date.now()}`;
        engine.monnify.seedMockVerifiedTransfer({
          providerTransactionRef: txRef,
          paymentReference: order.invoiceReference,
          invoiceReference: order.invoiceReference,
          paymentStatus: "PAID",
          amountPaidKobo: nairaToKobo(body.amountNaira),
          payerName: body.payerName ?? order.customerName,
          payerBankName: "OPay / GTBank",
          paymentMethod: "ACCOUNT_TRANSFER",
          serverVerifiedAt: new Date(),
          rawResponse: { simulated: true, orderShortCode: order.shortCode },
        });

        const rawPayload = JSON.stringify({
          eventType: "SUCCESSFUL_TRANSACTION",
          eventData: {
            transactionReference: txRef,
            paymentReference: order.invoiceReference,
            amountPaid: body.amountNaira,
          },
        });
        const signature = engine.monnify.signPayloadForTesting(rawPayload);

        const rec = await engine.reconcileMonnifyWebhook({
          rawBody: rawPayload,
          signatureHeader: signature,
          providerTransactionRef: txRef,
        });
        await engine.flushPersistence();

        if (isDatabaseMode) {
          const paidOrder = engine.orders.find(
            (o) => o.shortCode.toUpperCase() === order.shortCode.toUpperCase(),
          );
          const orderedItems =
            paidOrder?.items && paidOrder.items.length > 0
              ? paidOrder.items.map((it) => ({
                  productSku: it.productSku,
                  quantity: Math.max(1, Number(it.quantity) || 1),
                  variantSku: it.variantSku,
                }))
              : [
                  {
                    productSku: order.productSku,
                    quantity: Math.max(1, order.quantity),
                  },
                ];

          await syncMirroredOrderStockWithSupplier(
            engine.vendor.id,
            orderedItems,
            tenantPool,
            paidOrder
              ? {
                  shortCode: paidOrder.shortCode,
                  customerName: paidOrder.customerName,
                  customerPhone: paidOrder.customerPhone,
                  deliveryAddress: paidOrder.deliveryAddress,
                  shippingZoneName: paidOrder.shippingZoneName,
                  status: "PAID",
                  totalAmountKobo: paidOrder.totalAmountKobo,
                  shippingFeeKobo: paidOrder.shippingFeeKobo,
                  supplierShareKobo: paidOrder.supplierShareKobo ?? 0n,
                  resellerShareKobo:
                    paidOrder.resellerShareKobo ?? paidOrder.totalAmountKobo,
                  platformFeeKobo: paidOrder.platformFeeKobo ?? 0n,
                  resellerBusinessName: engine.vendor.businessName,
                  phase: "PAID",
                }
              : undefined,
          );
          for (const it of orderedItems) {
            const p = engine.products.find(
              (prod) =>
                prod.skuCode.toUpperCase() === it.productSku.toUpperCase(),
            );
            if (p && !p.customFields?.supplierSku) {
              await propagateSupplierProductUpdateToResellers(
                engine.vendor.id,
                engine.vendor.slug,
                p.skuCode,
                {
                  stockTotal: p.stockTotal,
                  stockReserved: p.stockReserved,
                },
                tenantPool,
              );
            }
          }
        }

        return sendJson(res, 200, {
          reconciliationStatus: rec.status,
          remainingBalanceKobo: rec.remainingBalanceKobo.toString(),
          state: engine.serializeState(),
        });
      }

      return sendJson(res, 404, {
        error: `Route not found: ${req.method} ${path}`,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const explicitStatus =
        err instanceof HttpError
          ? err.status
          : typeof (err as { status?: unknown })?.status === "number"
            ? Number((err as { status: number }).status)
            : 500;
      const status =
        explicitStatus >= 400 && explicitStatus < 600 ? explicitStatus : 500;
      if (status >= 500) {
        captureServerError(err, {
          route: `${req.method} ${path}`,
          vendorSlug: engine.vendor.slug,
          ipAddress: clientIp,
        });
      }
      return sendJson(res, status, { error: message });
    }
  });

  return { server, engine: defaultEngine };
}

const MAX_BODY_BYTES = 25 * 1024 * 1024; // 25 MB allows high-resolution mobile camera uploads

function readRawBody(req: http.IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let rejected = false;
    req.on("data", (chunk: Buffer) => {
      if (rejected) return;
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        rejected = true;
        reject(
          new HttpError(413, "Request body exceeds the maximum 25 MB limit."),
        );
        req.resume(); // drain incoming data gracefully without destroying TCP socket
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (!rejected) {
        resolve(Buffer.concat(chunks).toString("utf8"));
      }
    });
    req.on("error", (err) => {
      if (!rejected) reject(err);
    });
  });
}

function sendJson(res: http.ServerResponse, status: number, data: unknown) {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(
    JSON.stringify(data, (_key, value) =>
      typeof value === "bigint" ? value.toString() : value,
    ),
  );
}

/**
 * Applies CORS headers to EVERY response (success, error, preflight, boot failure) so the
 * browser always sees the real API status instead of an opaque "CORS error".
 * The caller's Origin is reflected (required when `credentials: "include"` is used) and the
 * exact headers requested in the preflight are allowed.
 */
function applyCorsHeaders(req: http.IncomingMessage, res: http.ServerResponse) {
  const reqOrigin = req.headers.origin;
  if (reqOrigin) {
    res.setHeader("Access-Control-Allow-Origin", reqOrigin);
    res.setHeader("Access-Control-Allow-Credentials", "true");
    res.setHeader("Vary", "Origin, Access-Control-Request-Headers");
  } else {
    res.setHeader("Access-Control-Allow-Origin", "*");
  }
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PATCH, PUT, DELETE, OPTIONS",
  );
  const requested = req.headers["access-control-request-headers"];
  res.setHeader(
    "Access-Control-Allow-Headers",
    typeof requested === "string" && requested.trim()
      ? requested
      : "Content-Type, Authorization, x-caterlog-staff-email, x-shopper-sid, monnify-signature, x-hub-signature-256, x-ship-signature",
  );
  res.setHeader("Access-Control-Max-Age", "86400");
}

// ---------------------------------------------------------------------------
// Vercel entry point: Vercel does not run `server.listen()`; it invokes a default-exported
// (req, res) handler per request. The engine is booted lazily once per warm instance.
// Preflight (OPTIONS) is answered BEFORE booting so CORS never depends on the DB being up.
// ---------------------------------------------------------------------------
let cachedVercelServer: http.Server | null = null;
let bootingVercelServer: Promise<http.Server> | null = null;

async function getVercelServer(): Promise<http.Server> {
  if (cachedVercelServer) return cachedVercelServer;
  if (!bootingVercelServer) {
    bootingVercelServer = (async () => {
      const { engine } = await createEngineFromEnv();
      const { server } = createCaterlogApiServer(engine);
      cachedVercelServer = server;
      return server;
    })();
  }
  try {
    return await bootingVercelServer;
  } catch (err) {
    bootingVercelServer = null;
    throw err;
  }
}

export default async function vercelHandler(
  req: http.IncomingMessage,
  res: http.ServerResponse,
) {
  applyCorsHeaders(req, res);
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }
  try {
    const server = await getVercelServer();
    server.emit("request", req, res);
  } catch (err) {
    console.error("[caterlog] Failed to boot API on Vercel:", err);
    sendJson(res, 500, {
      error: `API failed to start: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
}

// Start server if invoked directly
const isDirectEntry =
  Boolean(process.argv[1]) &&
  (import.meta.url === `file://${process.argv[1]}` ||
    import.meta.url.endsWith(process.argv[1].replace(/^\.?\//, "")) ||
    process.argv[1].endsWith("server.ts"));

if (isDirectEntry) {
  const port = Number(process.env.API_PORT ?? 4000);

  const start = async () => {
    const { engine, dataMode, vendorSlug, scheduler, jobsConfig, shutdown } =
      await createEngineFromEnv();

    const { server } = createCaterlogApiServer(engine);

    // Schedule repeatable sweep via background scheduler, or fallback to interval if disabled
    let expiryTimer: NodeJS.Timeout | null = null;
    if (scheduler) {
      await scheduler.scheduleRepeat(
        "order-expiry-sweep",
        { name: "order-expiry-sweep", payload: {} },
        jobsConfig.sweepIntervalMs,
      );
    } else {
      expiryTimer = setInterval(() => {
        void engine.expireOverdueOrders().catch((err) => {
          console.error("Reservation expiry sweep failed:", err);
        });
      }, jobsConfig.sweepIntervalMs);
      expiryTimer.unref();
    }

    const shutDown = async (signal: string) => {
      console.log(`\n[caterlog] ${signal} received — shutting down...`);
      if (expiryTimer) clearInterval(expiryTimer);
      server.close();
      try {
        await shutdown();
      } catch (err) {
        console.error("[caterlog] Persistence shutdown failed:", err);
      }
      process.exit(0);
    };
    process.once("SIGINT", () => void shutDown("SIGINT"));
    process.once("SIGTERM", () => void shutDown("SIGTERM"));

    server.listen(port, () => {
      const status = engine.getIntegrationStatus();
      console.log(
        `🚀 Caterlog Stage 1 API & Webhook Server listening on http://localhost:${port}`,
      );
      console.log(
        `   • Vendor Dashboard:  ${process.env.DASHBOARD_URL ?? "http://localhost:3000"}`,
      );
      console.log(
        `   • Data mode:         ${dataMode}${dataMode === "database" ? ` (vendor: ${vendorSlug})` : ""}`,
      );
      console.log(
        `   • Jobs:              mode=${jobsConfig.mode}${scheduler ? ` (sweep every ${Math.round(jobsConfig.sweepIntervalMs / 1000)}s)` : ""}`,
      );
      console.log(
        `   • Modes:             Monnify=${status.monnify.mode}  WhatsApp=${status.whatsapp.mode}  Catalog=${status.catalog.mode}`,
      );
      for (const issue of status.issues) {
        console.warn(
          `   ⚠️  [${issue.severity}] ${issue.variable}: ${issue.message}`,
        );
      }
      console.log(
        `   • WhatsApp Webhook:  http://localhost:${port}/webhooks/whatsapp`,
      );
      console.log(
        `   • Monnify Webhook:   http://localhost:${port}/webhooks/monnify`,
      );
      console.log(
        `   • Dynamic OG Card:   http://localhost:${port}/og/product/SHOE-01`,
      );
      console.log(
        `   • Vendor State API:  http://localhost:${port}/api/v1/vendor/state`,
      );
    });
  };

  start().catch((err) => {
    console.error("Failed to start the Caterlog API:", err);
    process.exit(1);
  });
}
