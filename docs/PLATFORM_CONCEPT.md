# Caterlog — Platform Concept & Vision (v2.0)

> *"We don't want to build the next marketplace. We want to give every WhatsApp, Instagram, and solo brand vendor the commerce, dropshipping, and conversion backend of a real marketplace — without forcing paid AI credit costs or asking them to change how they sell."*

## 1. Vision
Most commerce in Nigeria (and much of Africa) happens inside WhatsApp chats, WhatsApp Status replies, and Instagram DMs. Vendors post product photos, buyers ask *"How much?"*, money moves by bank transfer, and orders live in chat threads or paper notebooks.

**Caterlog** drops a complete transaction, inventory, storefront, dropship network, and conversion-funnel layer directly beneath those conversations:
- **Zero-AI Affordability:** Rather than inflating subscription costs with paid LLM credit markups, Caterlog runs a fast, deterministic natural-intent Co-Pilot engine so every merchant tier stays affordable (`$5`–`$20/mo`).
- **One Catalog, Every Channel:** Products, Color × Size variant matrices, photos, and stock live in the Caterlog Dashboard as the single source of truth—powering WhatsApp, Auto-Generated Storefronts, Dedicated Single Product Pages (`/[slug]/product/[sku]`), and Reseller Mirrors simultaneously.
- **Built-In Growth & Conversion Funnels:** Every brand gets CartFlows-style Upsells, Product Combos ("Frequently Bought Together"), Automatic Quantity Discounts, Image + Text Popups, Dynamic Lead Forms, Newsletter Broadcasts, and Abandoned Checkout Recovery out of the box.

---

## 2. The 4-Tier Subscription Model
Pricing is governed dynamically from `PlatformSetting` (live FX + buffer + `platformFeeBps`), with 1-week / 3-day / 1-day renewal reminders, optional Auto-Renew, and a 7-day grace period.

| Tier | Role | Default Price | Target Merchant |
| :--- | :--- | :--- | :--- |
| **Reseller** | `reseller` | `$5 / mo` | Dropshippers who mirror verified supplier inventory, sell on their own storefront/WhatsApp, earn net margin splits, and let suppliers handle shipping. |
| **Solo Brand (Starter)** | `starter` | `$10 / mo` | Independent brands selling their own products with full variant matrices, Single Product Pages, Payment-Validated Advance Bookings, and Marketing & Funnels CRM. |
| **Growth** | `growth` | `$15 / mo` | Scaling brands that want Full Brand Website Studio, Supplier Network publishing (allowing resellers to mirror their inventory), Market Boost, Analytics, and up to 4 staff seats. |
| **Concierge (Pro)** | `pro` | `$20 / mo` | High-volume wholesalers & flagship suppliers managing downstream reseller networks, wholesale bookings, priority trust levels, and unlimited team seats. |

---

## 3. The 6-Layer Solution Overview

| Layer | What It Gives the Vendor | What It Gives Caterlog |
| :--- | :--- | :--- |
| **Layer 1 — Zero-AI Chat Commerce** | Instant virtual accounts (Monnify 10-digit NUBAN), natural-intent checkout, WhatsApp Status photo matching (`pHash`), atomic stock holds, and owner alerts on voice notes. | First-party transaction data: catalog, price, order, buyer. |
| **Layer 2 — Verification, Security & Trust** | NDPR-compliant KYC, Verified Seller badges, 2-Tier Bank-Grade Session Security (15m Standby Lock + 6-Digit PIN Lifecycle with Email OTP / Google Authenticator recovery), and Super Admin protection controls. | Platform-wide trust signal and low fraud/dispute rates. |
| **Layer 3 — Auto-Generated Storefront & Single Product Pages** | Instant multi-tenant website (`/[slug]`), dedicated Single Product Pages (`/[slug]/product/[sku]`) for product fliers, dynamic OpenGraph store preview cards, and public Advance Booking. | Core recurring SaaS subscription revenue. |
| **Layer 4 — Marketing & Funnels CRM** | CartFlows-style Upsells, Product Combos, Auto Quantity Discounts, Image+Text Popups, Announcement Bar, Dynamic Lead Capture Forms, Newsletter Broadcasts, UTM Links, and Abandoned Recovery. | Higher merchant GMV, conversion lift, and retention. |
| **Layer 5 — Multi-Channel Sync & Dropship Network** | Single atomic inventory across WhatsApp, Storefront, and sibling resellers; clean split settlements (supplier receives wholesale + shipping and handles dispatch; reseller receives exact net margin). | Network-effect lock-in connecting suppliers and resellers nationwide. |
| **Layer 6 — Aggregate Intelligence & Financing** | Consistent, verified transaction history unlocks working capital from licensed lending partners. | B2B data licensing and lending referral revenue without taking on banking licenses. |

---

## 4. Cross-Cutting Architectural Principles
1. **Strict separation of commerce logic from presentation** (Headless core consumed identically by WhatsApp, Dashboard, and Storefront).
2. **Server-verified state changes & payment-validated bookings** (Orders and advance bookings never confirm without verified payment).
3. **Accurate tier revenue math** (Shipping fees are never inflated into merchant revenue; platform fees apply only to product merchandise subtotal).
4. **Supplier-owned dropship fulfillment** (Resellers never manage or trigger shipping on mirrored products; supplier dispatch auto-propagates back to reseller and buyer).
5. **Data minimization, NDPR compliance & Bank-Grade Session Security** (Encrypted KYC hashes, `scrypt-v2` password/PIN hashes, inactivity standby locks, and global blacklist enforcement).
