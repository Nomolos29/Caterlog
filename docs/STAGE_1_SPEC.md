# Caterlog — Technical Specification & Shared Database Schema (v2.0)

## 1. Scope & Non-Negotiable Engineering Guardrails

Caterlog operates as a **multi-tenant headless modular monolith** sharing a live **Neon PostgreSQL** database (43 Prisma models) with the **Caterlog Super Admin Control Panel**.

### Core Engineering Rules
1. **All Monetary Values in Kobo (`BIGINT`):** Never store Naira as floats. `₦25,000.00` is stored as `2500000` kobo.
2. **Accurate Tier Revenue & Split Math (`computeOrderSplit`):**
   - Platform fees (`PlatformSetting.platformFeeBps`, default `150` bps = `1.5%`) are charged strictly on merchandise subtotal (`totalAmountKobo - shippingFeeKobo`), never taxing shipping fees.
   - **Direct vendor order:** Vendor revenue excludes shipping fee.
   - **Mirrored dropship order:** Supplier receives `wholesaleSubtotalKobo + shippingFeeKobo` (and handles dispatch/shipping via linked `DS-<shortCode>` fulfillment order). Reseller receives exact remaining net margin (`totalAmountKobo - supplierShareKobo - platformFeeKobo`). Buyer receipts (`getPublicOrderReceipt`) display reseller branding and retail totals only—never leaking wholesale cost or supplier subaccount codes.
3. **Serverless DB Synchronization:** `TenantEnginePool` automatically calls `syncFromDatabase()` on cached engines (`>= 2.5s` staleness or `forceRefresh`) and on every `GET /api/v1/vendor/state` so Super Admin product edits, storefront orders, and mirrored stock updates never go stale across serverless instances.
4. **Payment-Validated Orders & Advance Bookings:** Orders transition to `PAID` only after verified payment; Storefront advance bookings start in `DEPOSIT_PENDING` and transition to `DEPOSIT_PAID` only after upfront deposit settlement via `POST /api/v1/public/storefront/:slug/bookings/:bookingCode/pay`.
5. **2-Tier Bank-Grade Session Security & 6-Digit PIN Lifecycle:**
   - `15m` idle → Standby Lock (`HTTP 423 SESSION_STANDBY_LOCKED`).
   - `2h` standby hard limit & `8h` absolute session TTL → full re-login required.
   - 6-digit PIN supports **Create**, **Deactivate** (requires current PIN), **Activate** (requires existing PIN or Forgot flow), **Change**, and **Forgot/Reset** via secondary-channel verification (**Email OTP** or **Google Authenticator RFC 6238 TOTP**) issuing a 5-minute single-use `pinResetToken`.
6. **Zero-AI Deterministic Co-Pilot & No Voice Note Transcription:** Inbound WhatsApp audio messages trigger an instant store-owner alert without paid AI transcription.

---

## 2. Shared Neon PostgreSQL Schema (`packages/database/prisma/schema.prisma`)

The database contains **43 models** synchronized across the main Caterlog app and the Super Admin Dashboard. Key models include:

| Model Group | Tables | Purpose |
| :--- | :--- | :--- |
| **Auth, Sessions & Security** | `AccountUser`, `VendorAuthSession`, `OtpVerification`, `PlatformBlacklist`, `BlockedWhatsappUser` | Password (`scrypt-v2`) & session management, Email/PIN OTPs, global bans/blacklist, WhatsApp buyer blocklist, dormancy tracking (`lastActivityAt`, `accountStatus`). |
| **Store, Catalog & Holds** | `Vendor`, `VendorConsent`, `Product`, `ProductVariant`, `ActiveCartHold`, `ResellerCatalogMirror`, `ResellerProductListing` | Multi-tenant vendor profiles, `storefrontConfig.__vendorExtendedState` (subscription, PIN hash/status, marketing CRM, bookings), Color × Size variants, `imagePhash`, cross-channel cart holds, and supplier-to-reseller catalog mirrors. |
| **Orders, Payments & Splits** | `Customer`, `Order`, `OrderItem`, `StockReservation`, `PaymentInvoice`, `PaymentTransaction`, `ShippingZone`, `Discount`, `PayoutWithdrawal`, `SubscriptionInvoice` | Order state machine, kobo financial splits (`supplierShareKobo`, `resellerShareKobo`, `platformFeeKobo`), Monnify dynamic NUBAN invoices, server-verified transactions, withdrawals, and real SaaS subscription invoices. |
| **Admin Controls & Alerts** | `PlatformSetting`, `VendorNotification`, `VendorKycSubmission`, `TeamMember`, `ChatSession`, `CommerceEvent` | Global kill-switches (`maintenanceMode`, `pauseNewSignups`, `pausePayouts`, `pauseWhatsappBot`), dynamic FX & tier USD pricing, live merchant notifications (`ANNOUNCEMENT`, `KYC`, `PAYOUTS`, `DISPUTES`, `SECURITY`, `ACCOUNT`, `ORDERS`), KYC doc URLs, and audit events. |

> **Schema Sync Caution:** Never run `prisma migrate reset` or `prisma db push --accept-data-loss`. When pulling changes from the shared Neon DB, run `npx prisma db pull && npx prisma generate` and preserve `ActiveCartHold` and Prisma relations (`AccountUser.primaryVendor`, `AccountUser.sessions`, `Vendor.accountUsers`, `VendorAuthSession.user`).

---

## 3. Key REST API Endpoints (`apps/api/src/server.ts`)

### Authentication, Standby & 6-Digit PIN Lifecycle
- `POST /api/v1/auth/verify-email/request` & `/confirm` — 6-digit signup email verification.
- `POST /api/v1/auth/signup`, `/login`, `/logout`, `GET /api/v1/auth/me` — Production auth with `PlatformBlacklist`, `BANNED`/`DELETED`, `conservatorshipActive`, and `DORMANT` auto-wake enforcement.
- `POST /api/v1/auth/standby/lock` & `/unlock` — 15-minute inactivity standby lock & 6-digit passcode unlock.
- `GET /api/v1/auth/pin/status`, `POST /api/v1/auth/pin/create`, `/deactivate`, `/activate`, `/change` — Full 6-digit PIN management.
- `POST /api/v1/auth/pin/reset/request-otp`, `/verify` (`EMAIL_OTP` | `GOOGLE_AUTH`), `/confirm` — Secondary-channel PIN reset.
- `POST /api/v1/auth/totp/setup` & `/verify` — Google Authenticator (RFC 6238 TOTP).

### Storefront, Single Product Pages, Bookings & Public Marketing
- `GET /api/v1/public/storefront/:slug` — Full storefront payload (products, best sellers, shipping zones, discounts, announcement bar, welcome popup, upsells, combos, quantity discounts).
- `GET /api/v1/public/storefront/:slug/stock` & `POST /cart-hold` — Real-time cross-channel stock & PostgreSQL cart holds.
- `POST /api/v1/public/storefront/:slug/checkout` & `POST /orders/:shortCode/pay` — Storefront checkout & payment confirmation with mirrored supplier sync.
- `POST /api/v1/public/storefront/:slug/bookings` & `POST /bookings/:bookingCode/pay` — Tier-gated, MOQ-validated, payment-validated advance product booking.
- `POST /api/v1/public/storefront/:slug/newsletter` — Email/WhatsApp newsletter & popup lead capture.
- `GET /api/v1/public/storefront/:slug/forms/:formSlug` & `POST /submit` — Dynamic public lead capture forms.
- `POST /api/v1/public/storefront/:slug/campaign-hit` — UTM campaign click attribution.

### Merchant Dashboard, Marketing CRM & Operations
- `GET /api/v1/vendor/state`, `GET /api/v1/vendor/notifications/live` — DB-synced workspace state & 8-second live notification stream.
- `POST /api/v1/vendor/orders/:code/dispatch` — Supplier/brand dispatch (blocked for resellers on mirrored orders; automatically propagates `DS-XXXX` → `XXXX` shipment updates back to the reseller).
- `GET /api/v1/vendor/marketing/overview` — Subscribers, forms, submissions, bar/popup, campaigns, upsells, combos, quantity discounts, abandoned orders, and smart segments.
- `POST/DELETE /api/v1/vendor/marketing/subscribers`, `POST /broadcast`, `POST/DELETE /forms`, `PATCH /submissions/:id`, `PUT /bar-popup`, `POST/DELETE /campaigns`, `POST/DELETE /upsells`, `POST/DELETE /combos`, `POST/DELETE /quantity-discounts`.
- `POST /api/v1/vendor/bookings/pay-and-confirm` — B2B supplier booking payment via Business Wallet, Card, or Bank Transfer.
- `POST /api/v1/vendor/subscription/upgrade` & `/auto-renew` — Dynamic tier upgrades (`RESELLER` / `STARTER` / `GROWTH` / `PRO`) with `SubscriptionInvoice` persistence.
- `GET /api/v1/cron/order-lifecycle` — Automated 5-minute cron (reservation expiry, subscription reminders, grace period checks).

---

## 4. Dual-Access WhatsApp Vendor Keyword Mapping

| Domain Action | WhatsApp Keyword Syntax (Vendor Chat) | Web Dashboard Equivalent |
| :--- | :--- | :--- |
| **Passwordless Login** | `dashboard` or `login` | Auth / Session Login |
| **Revenue Breakdown** | `sales`, `sales today`, `sales week`, `sales month` | Overview Revenue Summary (`Today` default, `7D`, `30D`, `1Y`) |
| **Add / Update Product** | Send Photo + Caption: `Zara Heel, 25000, stock 5` | Products → Add/Edit Product (with Color × Size Matrix) |
| **Update Stock** | `stock SHOE-01 10` *(or reply `stock 10` to photo)* | Inline Inventory Counter |
| **Shipping Zones** | `shipping add Lekki 3500` / `shipping` / `shipping delete 2` | Settings → Shipping Zones |
| **Discounts & Promos** | `discount add PAYDAY 10%` / `discount end PAYDAY` | Discounts & Marketing Auto Quantity Rules |
| **Pending & Paid Orders** | `pending` / `paid` | Orders View (with Filters & Bulk Actions) |
| **Mark Dispatched** | `dispatch ORD-882 08031112222` | Orders → Shipbubble / Manual Rider *(Suppliers & Direct Brands only)* |
| **Co-Pilot Mode & Delay** | `mode copilot` / `mode copilot 90s` / `mode auto` / `mode off` | Settings → Co-Pilot Mode & Idle Timer |
| **Stock Hold Timer** | `hold 20` *(sets stock reservation timer to 20 mins)* | Settings → Stock Reservation TTL |
