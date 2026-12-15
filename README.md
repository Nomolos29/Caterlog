# Caterlog

**Commerce, Dropshipping & Conversion Infrastructure for Chat-First African Vendors**

[![Status](https://img.shields.io/badge/Status-Production%20Beta-emerald)](#9-implementation-roadmap--repository-status)
[![Architecture](https://img.shields.io/badge/Architecture-Multi--Tenant%20Headless%20Monolith-blue)](#3-system-architecture--topology)
[![Database](https://img.shields.io/badge/Database-Neon%20PostgreSQL%20%2B%20Prisma%20(43%20Models)-indigo)](#7-database-schema--monetary-integrity)
[![Compliance](https://img.shields.io/badge/Security-Bank--Grade%202--Tier%20Session%20%2B%20NDPR-orange)](#5-security-authentication--admin-controls)

> *"We don't want to build the next marketplace. We want to give every WhatsApp, Instagram, and solo brand vendor the commerce, dropshipping, and conversion backend of a real marketplace — without forcing paid AI credit costs or asking them to change how they sell."*

---

## Table of Contents

1. [Overview & Core Value Proposition](#1-overview--core-value-proposition)
2. [Subscription Tiers & Platform Capabilities](#2-subscription-tiers--platform-capabilities)
3. [System Architecture & Topology](#3-system-architecture--topology)
4. [Zero-AI WhatsApp Co-Pilot & Multi-Channel Sync](#4-zero-ai-whatsapp-co-pilot--multi-channel-sync)
5. [Security, Authentication & Super Admin Controls](#5-security-authentication--admin-controls)
6. [Repository Structure (Monorepo Map)](#6-repository-structure-monorepo-map)
7. [Database Schema & Monetary Integrity](#7-database-schema--monetary-integrity)
8. [Quick Start, Testing & Deployment](#8-quick-start-testing--deployment)
9. [Implementation Roadmap & Repository Status](#9-implementation-roadmap--repository-status)
10. [Documentation Index](#10-documentation-index)

---

## 1. Overview & Core Value Proposition

Most retail commerce in Nigeria and across Africa happens inside **WhatsApp chats, WhatsApp Status replies, and Instagram DMs**. Vendors post product photos, buyers ask *"How much?"* or *"Send account,"* transfers happen manually, and stock is tracked in notebooks.

**Caterlog** drops a complete, multi-tenant commerce, storefront, dropship network, and CRM funnel layer directly underneath the channels vendors already use:

- **In-Chat Bank Transfer & Card Automation:** Generates dynamic 10-digit NUBAN virtual accounts (via Monnify) directly inside WhatsApp and Web Storefronts, verifies payments server-to-server, and issues tamper-evident receipts.
- **Zero-AI Deterministic Co-Pilot:** Built without paid LLM APIs to keep merchant subscriptions affordable. Matches product queries, Color × Size variants, WhatsApp Status photos (`pHash`), delivery zones, and natural intents (`"I want to checkout"`, tracking, delivery fees) in milliseconds—always pulling product images from the Caterlog Dashboard as the single source of truth.
- **Auto-Generated Storefronts & Dedicated Single Product Pages:** Every vendor instantly gets a live multi-tenant website (`/[slug]`), dedicated **Single Product Pages** (`/[slug]/product/[sku]`) for meaningful product flier sharing, dynamic OpenGraph store preview cards, and real-time PostgreSQL cart-hold stock synchronization.
- **CartFlows-Style Marketing & Funnels CRM:** Built-in **Upsells / Order Bumps**, **Product Combos ("Frequently Bought Together")**, **Automatic Quantity / Volume Discounts**, **Image + Text Welcome Popups**, **Top Announcement Bar**, **Dynamic Lead Capture Forms** (`/[slug]/form/[formSlug]`), **Newsletter & Email Broadcasts**, **Abandoned Checkout Recovery**, **Campaign UTM Tracking**, and **Smart Customer Segments**.
- **Dropship Network & Automated Split Settlements:** Resellers mirror inventory from verified Growth & Concierge suppliers with real-time stock propagation. When a mirrored order is paid, Monnify splits settle **wholesale cost + shipping fee** directly to the supplier (who manages dispatch & courier fulfillment, auto-propagating shipment status back to the reseller) while the reseller keeps their exact net margin.
- **Payment-Validated Advance Product Booking:** Supports both B2B supplier bulk bookings (via Business Wallet, Card, or Bank Transfer) and public Storefront advance bookings with MOQ, lead-time, and upfront deposit validation.

---

## 2. Subscription Tiers & Platform Capabilities

Pricing is dynamically synced from the shared `PlatformSetting` table (`ngnUsdtRate`, `fxBufferPercent`, `platformFeeBps`, and tier USD prices), with automated **1-week, 3-day, and 1-day** renewal reminders, optional **Auto-Renew**, a **7-day adaptive grace period**, and real-time `SubscriptionInvoice` logging.

| Tier | Role Key | Default Price | Key Capabilities |
| :--- | :--- | :--- | :--- |
| **Reseller** | `reseller` | `$5 / mo` | Mirror inventory from nationwide suppliers, storefront catalog, automated margin splits, supplier-managed shipping, newsletter & lead capture, UTM links. |
| **Solo Brand (Starter)** | `starter` | `$10 / mo` | Own product catalog with Color × Size variant matrix, Storefront & Single Product Pages, Payment-Validated Advance Bookings, Full Marketing & Funnels CRM, Email Broadcasts, Shipbubble / Rider Dispatch. |
| **Growth** | `growth` | `$15 / mo` | Everything in Starter + Full Brand Website Studio, Supplier Network publishing (resellers can mirror your catalog), Market Boost, Advanced Analytics, and Team & Audit (up to 4 staff). |
| **Concierge (Pro)** | `pro` | `$20 / mo` | Everything in Growth + Dedicated Reseller Distribution Network, Wholesale Bookings Hub, Priority Trust & Settlement Controls, and Unlimited Team Seats. |

---

## 3. System Architecture & Topology

Caterlog is a **Multi-Tenant Headless Modular Monolith** powered by a shared **Neon PostgreSQL** database (43 Prisma models) and synchronized with the **Caterlog Super Admin Control Panel**.

```mermaid
flowchart TD
    subgraph Channels["Client & Channel Surfaces"]
        WA["WhatsApp Cloud API\n(Zero-AI Co-Pilot + Vendor CLI)"]
        Dashboard["Vendor Command Dashboard (Next.js)\n(Orders, Catalog, Marketing CRM, Bookings, Security)"]
        Storefront["Multi-Tenant Storefront (Next.js)\n(/[slug], /product/[sku], /form/[formSlug], /track/[code])"]
    end

    subgraph API["Caterlog API & Multi-Tenant Engine (apps/api)"]
        Router["HTTP REST API & Webhook Gateway\n(CORS, Security Headers, HMAC Verification)"]
        Pool["TenantEnginePool\n(DB-Synced Multi-Tenant LRU Cache)"]
        Marketing["Marketing & Funnels CRM\n(Upsells, Combos, Auto Discounts, Forms, Popups)"]
        Auth["Production Auth & 6-Digit PIN Engine\n(scrypt-v2, 2-Tier Standby Lock, Email OTP, TOTP)"]
        AdminSync["Super Admin Controls Cache\n(Kill-Switches, Blacklist, Blocklist, Dynamic FX)"]
    end

    subgraph Storage["Shared Persistence & Media"]
        Neon[("Neon PostgreSQL\n(43 Prisma Models)")]
        ObjectStore[("S3 / Neon Object Storage\n(Product & Popup Media)")]
    end

    subgraph Providers["External Integrations"]
        Monnify["Monnify API\n(Dynamic NUBAN, Card & Split Settlements)"]
        Shipbubble["Shipbubble Logistics\n(Live Courier Rates & Waybills)"]
        Resend["Resend Email\n(Verification OTP, PIN Reset, Broadcasts)"]
    end

    WA <--> Router
    Dashboard <--> Router
    Storefront <--> Router

    Router --> AdminSync
    Router --> Auth
    Router --> Marketing
    Router --> Pool

    Pool --> Neon
    Marketing --> Neon
    Auth --> Neon
    AdminSync --> Neon
    Router --> ObjectStore

    Pool <--> Monnify
    Pool <--> Shipbubble
    Auth --> Resend
    Marketing --> Resend
```

### Non-Negotiable Engineering Principles
1. **Kobo-Only Financial Math:** All monetary values (`basePriceKobo`, `shippingFeeKobo`, `discountAmountKobo`, `totalAmountKobo`, `supplierShareKobo`, `resellerShareKobo`, `platformFeeKobo`) use integer kobo (`₦1.00 = 100 kobo`).
2. **Accurate Tier Revenue Calculation:** Shipping fees are never inflated into merchant revenue, and platform fees (`platformFeeBps`) are charged strictly on merchandise subtotal (`totalAmountKobo - shippingFeeKobo`). Reseller revenue reflects exact net margin after wholesale cost, shipping, and platform fees.
3. **Serverless DB Synchronization:** `TenantEnginePool` continuously syncs fresh snapshots from Neon PostgreSQL (`syncFromDatabase()`) so product edits (including Super Admin price overrides), storefront orders, and mirrored stock updates never drift across warm Lambda instances.
4. **Supplier-Owned Dropship Fulfillment:** Resellers never trigger shipping for mirrored products; suppliers receive wholesale cost + shipping fee, handle dispatch via Shipbubble or local rider, and automatically propagate `OUT_FOR_DELIVERY` / `FULFILLED` updates back to the reseller's order and buyer tracking page.

---

## 4. Zero-AI WhatsApp Co-Pilot & Multi-Channel Sync

- **Dashboard as Single Source of Truth:** Product photos, prices, Color × Size variants, and stock always come directly from the Caterlog Dashboard (never scraped from WhatsApp Catalog).
- **Natural Deterministic Intent Recognition:** Recognizes natural phrases (`"I want to checkout"`, `"how much is delivery"`, `"track my order"`, `"show my cart"`, token-scored color & size matching) with zero AI credit overhead.
- **Voice Notes Policy:** Inbound customer audio/voice notes are **not** transcribed via AI—Caterlog immediately sends a clean alert to the store owner that a customer sent a voice/audio message requiring their attention.
- **WhatsApp Health & Blocklist Telemetry:** Enforces global and per-vendor `BlockedWhatsappUser` filtering at the top of the webhook handler, updates `Vendor.lastWebhookAt`, and marks `Vendor.whatsappStatus = "TOKEN_EXPIRED"` on Meta HTTP 401 / error 190.
- **Cross-Channel Cart Holds:** Storefront checkouts hold stock in PostgreSQL (`ActiveCartHold`) so simultaneous WhatsApp and Web shoppers cannot oversell the last unit.

---

## 5. Security, Authentication & Super Admin Controls

### Bank-Grade 2-Tier Session Security
- **Email Verification on Signup:** New accounts verify a 6-digit OTP code sent to their email before account creation.
- **Tier 1 — Inactivity Standby Lock (`15m`):** After 15 minutes of inactivity (or manual **🔒 Lock Screen**), protected business endpoints return HTTP `423 SESSION_STANDBY_LOCKED` until unlocked with the 6-digit Security PIN.
- **Tier 2 — Hard Standby & Session Expiry (`2h` Standby / `8h` Absolute):** Exceeding the 2-hour standby window or 8-hour absolute session lifetime revokes the session and requires a full password login.

### Complete 6-Digit Security PIN Lifecycle
- **Create PIN:** Requires 6 non-weak digits (blocks `000000`, `123456`, etc.), confirmation, and account password (or verified reset token).
- **Deactivate PIN:** Requires current 6-digit PIN (preserves hashed PIN so reactivation can verify it).
- **Activate / Re-Enable PIN:** Requests existing 6-digit PIN, or routes through **Forgot your PIN?**.
- **Change PIN:** Requires current PIN + new PIN confirmation (rejects reusing the same PIN).
- **Forgot / Reset PIN (Secondary-Channel Verification):** Available in **Settings → Security** and on the **Standby Lock Overlay**. Users verify identity via **Email OTP** (10-min TTL) or **Google Authenticator (RFC 6238 TOTP)** to receive a single-use 5-minute `pinResetToken` and set a new PIN.

### Super Admin Control Panel Sync (Shared Neon DB)
- **Global Kill-Switches (`PlatformSetting`):** `maintenanceMode`, `pauseNewSignups`, `pausePayouts`, `pauseWhatsappBot` (cached 45s).
- **Permanent Ban & Anti-Re-Registration (`PlatformBlacklist`):** Blocks banned emails, phones, `kycIdentityHash`, `cacNumber`, and `bankAccountNum` on signup and KYC submission; blocks `BANNED` / `DELETED` / `lockedUntil` accounts on login.
- **Store Pause & Conservatorship:** Respects `Vendor.storePaused` on public storefronts/checkouts/bookings and `Vendor.conservatorshipActive` on merchant logins.
- **Dormancy Auto-Wake:** Updates `AccountUser.lastActivityAt` and automatically reactivates `DORMANT` merchants upon login.
- **Dynamic Trust Levels (`Vendor.trustLevel`):** `0` = release on `DELIVERED`, `1` = release on `PICKED_UP`, `2` = instant Monnify split at checkout.

---

## 6. Repository Structure (Monorepo Map)

```text
caterlog/
├── apps/
│   ├── api/                      # Multi-tenant HTTP API, Webhooks, Auth/PIN, Marketing CRM, Cron & OG Cards
│   ├── dashboard/                # Next.js Vendor Command Dashboard (Overview, Orders, Products, Marketing & Funnels, Bookings, Network, Notifications, Settings)
│   └── storefront/               # Next.js Multi-Tenant Storefront (/[slug], /[slug]/product/[sku], /[slug]/form/[formSlug], /track/[shortCode], /terms, /privacy)
├── packages/
│   ├── database/                 # Shared 43-model Prisma PostgreSQL Schema, Migrations & Seed Data
│   ├── commerce-core/            # Pure Hexagonal Domain Services, State Machine & Keyword Parser
│   ├── integrations/             # Monnify, WhatsApp Cloud API & Shipbubble Adapters
│   ├── storefront-blocks/        # Shared Themeable Storefront UI, Quick-View, Booking Modal, Popups & Live Sync
│   └── shared/                   # Framework-free kobo money math & shared utilities
├── docs/
│   ├── PLATFORM_CONCEPT.md       # Platform Vision, 4-Tier Model & 6-Layer Architecture
│   ├── STAGE_1_SPEC.md           # Technical Specification, 43-Model Schema & REST/Keyword Contracts
│   └── WHATSAPP_TESTING_GUIDE.md # Simulator & Live Meta WhatsApp Cloud API Testing Guide
└── README.md                     # Living Repository Documentation
```

---

## 7. Database Schema & Monetary Integrity

The shared Neon PostgreSQL schema ([`packages/database/prisma/schema.prisma`](packages/database/prisma/schema.prisma)) defines **43 Prisma models**, including:

- **Auth & Security:** `AccountUser`, `VendorAuthSession`, `OtpVerification`, `PlatformBlacklist`, `BlockedWhatsappUser`.
- **Store & Catalog:** `Vendor`, `VendorConsent`, `Product`, `ProductVariant`, `ActiveCartHold`, `ResellerCatalogMirror`, `ResellerProductListing`.
- **Orders & Payments:** `Customer`, `Order`, `OrderItem`, `StockReservation`, `PaymentInvoice`, `PaymentTransaction`, `ShippingZone`, `Discount`, `PayoutWithdrawal`, `SubscriptionInvoice`.
- **Operations & Admin Sync:** `VendorNotification`, `PlatformSetting`, `VendorKycSubmission`, `TeamMember`, `ChatSession`, `CommerceEvent`.

> **Shared DB Rule:** Never run `prisma migrate reset` or `prisma db push --accept-data-loss` against the shared Neon database. Use `npx prisma db pull && npx prisma generate` when pulling Super Admin schema updates.

---

## 8. Quick Start, Testing & Deployment

### Prerequisites
- **Node.js `>= 22.6.0`** (required for `--experimental-strip-types` used by `dev:api`, `check:env`, and `test`) and **npm**
- **PostgreSQL 16+** (native WSL PostgreSQL or Docker)
- **Redis** *(optional — only needed if running BullMQ queues with `JOBS_MODE=redis`)*

### 1. Install Dependencies & Generate Prisma Client
```bash
npm install
npm run db:generate
```

### 2. Configure Local Environment (`.env.local`)
`npm run dev` and `npm run db:*` automatically load `.env.local` when present (falling back to `.env` if `.env.local` does not exist).

Copy `.env.example` to `.env.local` and configure for isolated local development:
```bash
cp .env.example .env.local
```

Key local settings in `.env.local`:
- **Database:** `DATA_MODE="database"`, `DATABASE_URL` and `DATABASE_URL_UNPOOLED` pointing to your local PostgreSQL instance (e.g. `postgresql://caterlog:caterlog_dev_pass@localhost:5432/caterlog_dev?schema=public`), and `PERSISTENCE_VENDOR_SLUG="amaka-shoes"`.
  *(To run without a database, set `DATA_MODE="memory"`.)*
- **Local Service URLs:** `API_PORT=4000`, `API_BASE_URL="http://localhost:4000"`, `DASHBOARD_URL="http://localhost:3000"`, `STOREFRONT_URL="http://localhost:3001"`, `NEXT_PUBLIC_API_BASE_URL="http://localhost:4000"`, `NEXT_PUBLIC_STOREFRONT_URL="http://localhost:3001"`.
- **Safe Mock Integrations:** `MONNIFY_MODE="mock"`, `WHATSAPP_MODE="mock"`, `WHATSAPP_CATALOG_MODE="mock"` (prevents live charges or Meta API calls).
- **Optional Live Integrations:** `RESEND_API_KEY` & `EMAIL_FROM` (OTPs & broadcasts), `SHIPBUBBLE_*` (courier rates), `SENTRY_DSN` (telemetry).

Verify your environment configuration at any time:
```bash
npm run check:env
```

### 3. Start & Initialize the Local Database
Start your local PostgreSQL server:

- **Native WSL PostgreSQL:**
  ```bash
  sudo service postgresql start
  pg_isready -h localhost -p 5432
  ```
- **Or Docker Compose** *(ensure `DATABASE_URL` / `DATABASE_URL_UNPOOLED` in `.env.local` match the `caterlog` user/password/db in `docker-compose.yml`)*:
  ```bash
  docker compose up -d
  ```

Push the Prisma schema and seed the local development database:
```bash
npm run db:push
npm run db:seed
```

### 4. Run in Development Mode
Start the full local stack simultaneously — **API (`http://localhost:4000`)**, **Dashboard (`http://localhost:3000`)**, and **Storefront (`http://localhost:3001`)**:
```bash
npm run dev
```

Or run individual workspaces:
```bash
npm run dev:api
npm run dev:dashboard
npm run dev:storefront
```

> **Optional — Auto-start PostgreSQL with `npm run dev`:** Add `"db:start": "pg_isready -h localhost -p 5432 -q || sudo service postgresql start"` (or `"docker compose up -d --wait"`) and `"predev": "npm run db:start"` to `package.json` `"scripts"`.

### 5. Typecheck & Test Verification
```bash
npm run typecheck
npm test
```

### 6. Deploy Reminder
Whenever backend routes are added in `apps/api/src/server.ts` (such as `/api/v1/public/storefront/:slug/newsletter` or `/api/v1/auth/pin/*`), ensure the **`apps/api`** deployment is redeployed alongside **`apps/dashboard`** and **`apps/storefront`** so live requests hit the updated routes.

---

## 9. Implementation Roadmap & Repository Status

| Module / Capability | Status | Summary |
| :--- | :---: | :--- |
| **Headless Commerce Core & Neon Persistence** | ✅ Live | 43-model shared Prisma schema, kobo math, `TenantEnginePool` DB sync, Vercel 5m order-lifecycle cron. |
| **Zero-AI WhatsApp Co-Pilot & Webhooks** | ✅ Live | Deterministic natural intents, `pHash` status matching, dashboard-first images, buyer blocklist, audio owner alert. |
| **Multi-Tenant Storefront & Single Product Pages** | ✅ Live | `/[slug]`, `/[slug]/product/[sku]`, `/[slug]/form/[formSlug]`, `/track/[shortCode]`, dynamic OG link cards, Color × Size matrix. |
| **Marketing & Funnels CRM Studio** | ✅ Live | CartFlows-style Upsells, Product Combos, Auto Quantity Discounts, Image+Text Popups, Announcement Bar, Dynamic Lead Forms, Newsletter & Broadcasts, UTM Links, Abandoned Recovery, Smart Segments. |
| **Dropship Network & Automated Split Settlements** | ✅ Live | Nationwide supplier directory, mirrored stock sync, merchandise-only platform fee, supplier-managed dispatch & auto status propagation, receipt privacy. |
| **Payment-Validated Advance Bookings** | ✅ Live | B2B supplier bookings (Wallet/Card/Transfer) + Storefront advance bookings with MOQ, lead time, and upfront deposit validation. |
| **Bank-Grade Security & 6-Digit PIN Lifecycle** | ✅ Live | 15m Standby Lock, 2h/8h hard expiry, Create/Activate/Deactivate/Change/Reset PIN via Email OTP or Google Authenticator TOTP. |
| **Real-Time Notifications & Super Admin Sync** | ✅ Live | 8s live bell sync, 30-slot capacity meter, bulk delete, `ANNOUNCEMENT` banner, kill-switches, blacklist, dynamic pricing & trust levels. |
| **Layer 6 — Aggregate Intelligence & Financing** | 🚧 Planned | Consent-based verified revenue history exports for licensed lending partners. |

---

## 10. Documentation Index

- **[`docs/PLATFORM_CONCEPT.md`](docs/PLATFORM_CONCEPT.md):** Product vision, 4-tier subscription strategy, 6-layer architecture, and zero-AI affordability philosophy.
- **[`docs/STAGE_1_SPEC.md`](docs/STAGE_1_SPEC.md):** Technical specification, 43-model database schema, split-settlement math, 6-digit PIN security spec, and REST/WhatsApp command contracts.
- **[`docs/WHATSAPP_TESTING_GUIDE.md`](docs/WHATSAPP_TESTING_GUIDE.md):** Step-by-step guide for local sandbox testing and physical WhatsApp phone testing via Meta's Cloud API.
