# Caterlog — Live WhatsApp & Monnify Testing Guide (v2.0)

This guide explains how to test Caterlog's **Zero-AI Deterministic WhatsApp Co-Pilot** and **Monnify Payment Reconciliation** in two modes:
1. **Mode 1: Local Sandbox Simulator Mode (`WHATSAPP_SANDBOX_MOCK="true"` & `MONNIFY_SANDBOX_MOCK="true"`)** — Zero external API keys required; test everything locally on `localhost`.
2. **Mode 2: Physical WhatsApp Phone Testing (`WHATSAPP_SANDBOX_MOCK="false"`)** — Connect your real Nigerian WhatsApp number (`+234...`) to Caterlog using Meta's free Cloud API Test Number.

> **Important Production Behaviors:**
> - **Zero Paid AI Credits:** All buyer intent matching (`"I want to checkout"`, tracking, delivery fees, color/size selection, cart summary) is 100% deterministic—no LLM API keys required.
> - **Dashboard as Single Source of Truth:** Product images, prices, and variant stock are always served from the Caterlog Dashboard (never scraped from WhatsApp Catalog).
> - **Voice Notes Policy:** Inbound customer voice/audio messages are **not** transcribed. Caterlog simply sends an instant alert to the store owner that a customer sent an audio message.
> - **Admin Safety Controls:** Incoming webhooks check `PlatformSetting.pauseWhatsappBot`, `Vendor.storePaused`, and `BlockedWhatsappUser` (global & per-vendor) before replying, and update `Vendor.lastWebhookAt` (or `Vendor.whatsappStatus = "TOKEN_EXPIRED"` on Meta HTTP 401 / error 190).

---

## Mode 1: Local Sandbox Simulator (Zero API Keys Required)

By default, `.env.example` sets:
```env
WHATSAPP_SANDBOX_MOCK="true"
MONNIFY_SANDBOX_MOCK="true"
```
In this mode (available on `localhost` only; dev simulators are hidden in production):
- Send simulated WhatsApp Vendor Keyword messages (`shipping add Lekki 3500`, `discount add PAYDAY 10%`, `stock SHOE-01 12`, `sales`, `mode copilot 60s`, `hold 20`, `dashboard`) and Buyer product inquiries directly from the **Vendor Command Dashboard (`http://localhost:3000`)** or via `POST http://localhost:4000/api/v1/simulate/whatsapp`.
- Trigger **Simulate Monnify Transfer** (Full, Partial, or Overpayment) to fire an `HMAC-SHA512`-signed webhook to `POST /webhooks/monnify`, triggering server-to-server verification and posting the `✅ PAID` receipt into the WhatsApp thread.

Start locally with:
```bash
npm run dev
# API: http://localhost:4000
# Dashboard: http://localhost:3000
# Storefront (optional): npm run dev --workspace=@caterlog/storefront
```

---

## Mode 2: Testing on Your Physical WhatsApp Phone (Meta Free Test Number)

> **Signature enforcement:** With `WHATSAPP_SANDBOX_MOCK="false"`, inbound `POST /webhooks/whatsapp` requests must carry a valid `x-hub-signature-256` HMAC generated with `WHATSAPP_APP_SECRET`. Unsigned or forged requests are rejected with `401`.

### Step 1: Expose `localhost:4000` via HTTPS (or Deploy `apps/api`)
Meta requires a public `https://` URL for webhook verification (`GET /webhooks/whatsapp`) and inbound events (`POST /webhooks/whatsapp`):
```bash
npx cloudflared tunnel --url http://localhost:4000
# OR
ngrok http 4000
```

### Step 2: Configure Meta Developer App (Free Test Number)
1. Go to [developers.facebook.com/apps](https://developers.facebook.com/apps) → **Create App** → **Other** → **Business**.
2. Add **WhatsApp** and open **WhatsApp → API Setup**:
   - Copy **Access Token** → `WHATSAPP_ACCESS_TOKEN`
   - Copy **Phone Number ID** → `WHATSAPP_PHONE_NUMBER_ID`
   - Add your personal WhatsApp number (`+234...`) under **Manage phone number list** and confirm the 6-digit code.
3. Open **App Settings → Basic** → copy **App Secret** → `WHATSAPP_APP_SECRET`.
4. Set `VENDOR_WHATSAPP_PHONE="+23480XXXXXXXX"` in `.env` so Caterlog distinguishes vendor commands from buyer inquiries.

### Step 3: Register Webhook in Meta & Update `.env`
1. Open **WhatsApp → Configuration → Webhook → Edit**:
   - **Callback URL:** `https://<your-api-host>/webhooks/whatsapp`
   - **Verify Token:** Must match `WHATSAPP_VERIFY_TOKEN` in `.env` (e.g. `caterlog-whatsapp-verify-token`).
2. Click **Verify and save**, then subscribe to `messages` and `message_echoes`.

```env
WHATSAPP_SANDBOX_MOCK="false"
WHATSAPP_ACCESS_TOKEN="<Your Meta Access Token>"
WHATSAPP_PHONE_NUMBER_ID="<Your Meta Phone Number ID>"
WHATSAPP_APP_SECRET="<Your Meta App Secret>"
WHATSAPP_VERIFY_TOKEN="caterlog-whatsapp-verify-token"
VENDOR_WHATSAPP_PHONE="+23480XXXXXXXX"
```

### Step 4: Test Live Flows from Your Phone

#### A. Dual-Access Vendor Keywords (from `VENDOR_WHATSAPP_PHONE`)
- `sales`, `sales today`, `sales week`, `sales month`
- `shipping add Lekki 3500`
- `discount add PAYDAY 10%`
- `stock SHOE-01 15`
- `mode copilot 90s` / `mode auto` / `mode off`
- `hold 20`
- `dashboard`

#### B. Natural Buyer Intents & Checkout
- Ask naturally: `"Do you have black heels size 40?"`, `"How much is delivery to Lekki?"`, `"Show my cart"`, `"I want to checkout"`, or `"Track CAT-1234"`.
- Confirm checkout to receive:
  1. **Formatted Invoice Bubble** (itemized retail total, delivery fee, Verified Seller badge, and stock hold window).
  2. **1-Tap Copyable NUBAN Bubble** containing only the 10-digit account number for instant paste into OPay, Moniepoint, Kuda, or GTBank.

---

## Mode 3: Connecting Monnify Sandbox / Live Keys

1. Log in to [app.monnify.com](https://app.monnify.com) (toggle **Test Mode** for Sandbox).
2. Copy `MONNIFY_API_KEY`, `MONNIFY_SECRET_KEY`, and `MONNIFY_CONTRACT_CODE` into `.env`.
3. Set the Monnify Webhook URL to `https://<your-api-host>/webhooks/monnify`.
4. Set `MONNIFY_SANDBOX_MOCK="false"` in `.env` and restart `apps/api`.
