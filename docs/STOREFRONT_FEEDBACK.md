Scope studied
Storefront app
- apps/storefront/src/app/page.tsx (portal entry)
- apps/storefront/src/app/[slug]/layout.tsx (SEO/OG metadata)
- apps/storefront/src/app/[slug]/page.tsx (live storefront route)
- apps/storefront/src/app/[slug]/product/[sku]/page.tsx (single-product funnel, 1638 lines)
- apps/storefront/src/app/[slug]/form/[formSlug]/page.tsx, track/[code]/page.tsx, store/[slug]/page.tsx, privacy|terms (route surface)
- apps/storefront/src/lib/storefront-blocks.ts (re-export)
Shared storefront engine
- packages/storefront-blocks/src/live-storefront-page.tsx (data load + live sync)
- packages/storefront-blocks/src/storefront-renderer.tsx (main renderer, 1349 lines)
- packages/storefront-blocks/src/types.ts (public payload/types)
- packages/storefront-blocks/src/presets.ts (mode/section/variant/preset schema; 10 presets mapped to mockups)
- packages/storefront-blocks/src/{header,hero,category-bento,catalog,checkout,product-card,brand-sections,primitives,platform-states}.tsx
- packages/shared/src/storefront.ts (config schema source)
Dashboard storefront studio (config surface)
- apps/dashboard/src/components/views/storefront-view.tsx
- apps/dashboard/src/hooks/use-storefront-state.ts
- apps/dashboard/src/hooks/use-storefront-config.ts
- apps/dashboard/src/lib/storefront/storefront-helpers.ts + storefront-presets.ts
- apps/dashboard/src/components/ui/storefront/{storefront-sections-editor,storefront-theme-editor,storefront-domain-policies-form,storefront-presets-gallery,storefront-live-preview-pane}.tsx
Designs
- design/Storefront/* (12 storefront mockups + Homepage-01 + Shoppage-01/03, used as preset references like Shoppage-01 (Stuffsus), Storefront-05 (Jenahara), Homepage-01 (Palo Santo) in presets.ts).
- Note: I could not render the JPGs in this model session, but I traced their mapping through the preset/schema names and the component variants they drive.
Current architecture (how it works)
1. Config model (packages/shared/src/storefront.ts / presets.ts): one StorefrontConfig with mode (STOREFRONT_ONLY | FULL_WEBSITE), theme tokens, per-section variant IDs, visibility flags, copy, and optional domain/policies.
2. Public runtime (apps/storefront): [slug] loads /api/v1/public/storefront/:slug via LiveStorefrontPageClient, resolves config with resolveVendorStorefrontConfig(...), renders StorefrontRenderer. Product detail is a separate bespoke page (/product/[sku]) with its own fetch/cart/booking logic.
3. Dashboard studio (storefront-view + use-storefront-state): edits a draftConfig, broadcasts draft over BroadcastChannel (STOREFRONT_CONFIG_DRAFT) for live preview, debounced auto-saves to backend, manual publish saves config.
4. Role/tier gating (today): canUseFullWebsiteMode() allows GROWTH/PRO/SCALE/ENTERPRISE/SUPPLIER; STARTER + RESELLER are treated as storefront-only. Dashboard shows an upsell banner and a “Preview Full Website” toggle for ineligible workspaces.
This is a good base (shared block package + preset system), but the boundaries between “storefront-only reseller” and “full website vendor” are leaky.
What I noticed (issues / clashes)
A. Role & configuration clashes (highest impact)
- Ineligible vendors can publish a FULL_WEBSITE config. handleApplyPreset() sets mode: FULL_WEBSITE when a starter/reseller previews a growth preset (use-storefront-state.ts), and handleManualPublish() saves draftConfig (not the clamped/effective config). previewFullWebsiteAsStarter is preview-only in name, but its state bleeds into saved draft.
- Mode is derived inconsistently. Eligibility is checked against activeWorkspace (useStorefrontState) but resolveVendorStorefrontConfig also considers plan/role; public runtime resolves by tierOverride || subscriptionPlanId || role. Workspace, role, and plan can disagree (a reseller on a paid plan, a vendor switching workspace, etc.). There is no single “capability” source.
- Resellers see configuration they should not. The studio always exposes: full preset gallery (including full-website presets), theme, section editor, domain/custom domain, Meta/TikTok/GA pixels, return/shipping policy text, and a “Preview Full Website” flow. For drop-shipper/reseller this is noise and creates invalid states.
- Auto-save amplifies the leak. Draft changes (including previewed full-website mode) are debounced auto-saved (scheduleAutoSave(draftConfig, activeWorkspace, 550)). A reseller merely previewing can persist unintended config.
- “Starter vs Dropshipper” copy is conflated. The banner labels activeWorkspace === "reseller" ? "Dropshipper Plan" : "Starter Plan", but the product rule you stated is “every other vendor except drop-shipper/resellers can configure full website”. That means STARTER is currently grouped with resellers in code, but your rule makes STARTER a full-website-capable vendor (confirm this explicitly; see “Role model” below).
B. Page / section / navigation clashes
- Page model doesn’t match mode cleanly. StorefrontRenderer forces storefront-only to shop/checkout/track, but also contains home-default logic for full website (config.mode === "FULL_WEBSITE" && ... setActivePage("home")). A leaked FULL_WEBSITE config on an ineligible vendor produces mixed behavior.
- Section tree is mode-aware, but content is not capability-aware. buildSectionTree() hides home-only sections for storefront-only mode, but the preset still carries hero/lookbook/story/testimonials copy. Switching modes/presets leaves irrelevant copy/settings around.
- Duplicate/overlapping “storefront” surfaces in dashboard code (apps/dashboard/src/components/storefront/storefront-renderer.tsx is a 1-line re-export while the real renderer lives in packages/storefront-blocks; there are also dashboard-only preview components). This is manageable, but it increases drift risk—there should be one renderer source of truth (the package).
- Single product page is a bespoke 1638-line monolith (apps/storefront/src/app/[slug]/product/[sku]/page.tsx) that reimplements fetching, cart, booking, gallery, related products, marketing popups, etc., outside StorefrontRenderer. This causes UX/design drift (header/footer/theme/checkout behavior differ from the main storefront).
C. Storefront UX / design gaps (visible from code + preset intent)
- No real “brand home” experience for full-website vendors beyond section composition: hero/collections/story exist as variants, but there’s no first-class About/Contact/Services/Booking landing structure tied to vendor type (e.g. catering/service vendor needs “Book a tasting / Schedule delivery / Request quote”).
- Cart/checkout is drawer+page but flow is fragmented: cart persists locally (caterlog_cart_<slug>), cart-hold sync exists, but product page has its own “Buy It Now / Add to bag” behavior and query-param handoff (?page=checkout). Easy to desync.
- Search/filter is basic (category + text + price range/sort in catalog) but no URL-synced filters, no empty-state guidance per mode, no collection/landing deep links.
- Trust/policy surface is weakly connected: policies/pixels are configurable in dashboard but storefront rendering of return/shipping/whatsapp/contact/booking terms is not clearly surfaced as dedicated sections/pages.
- Mobile/desktop parity risk: header has mobile menu state, but many sections are rich/absolute-positioned; needs a viewport QA pass against the mockup set (especially Jenahara/Bagkin/Kylie style hero variants).
- “Live Sync” badge is always shown in the live page; nice, but it should not mask real stale/error states (stock sync is silent and partial).
D. Booking / scheduling gaps
- Booking exists only as “Advance product booking” (MOQ + lead days + deposit %) buried in product.customFields (bookingMoq, bookingLeadTimeDays, bookingDepositPercent) and rendered ad-hoc in both the product page and checkout quick-view modal. It works as a pre-order/deposit flow, not scheduling.
- No scheduling primitives: no time slots, no calendar/availability, no service duration, no location/pickup vs delivery appointment, no blackout dates/capacity, no staff/resource assignment, no reschedule/cancel flow, no booking status page (only payment/receipt concepts).
- No booking entry point in the storefront IA: no “Book now / Schedule” CTA in header/hero/sections, no /book or /schedule route, no booking block for full-website service vendors.
- No role-aware booking rules: resellers (who only resell catalog items) shouldn’t configure service scheduling; vendors who offer services/catering should.
E. Data / consistency issues to fix
- Stock-only live patching is good (slug-scoped BroadcastChannel, silent /stock patch) — keep it. But it doesn’t reconcile deleted/hidden products the way cart-restore does.
- categories are loaded in dashboard but not meaningfully used to shape storefront navigation/collections.
- /store/[slug] route exists alongside /[slug] (potential duplicate/legacy path) — clarify canonical route.
- vendor.vacationModeEnabled hard-blocks the whole storefront (good) but there’s no “book for later / join waitlist” fallback.
Recommended role/capability model (fix the clashing at the source)
Use a single capability object (server-resolved, returned in vendor/state) and drive both dashboard and storefront from it:
type StorefrontCapability = {
  canPublishFullWebsite: boolean;   // full multi-page site
  canUseCustomDomain: boolean;
  canUseTrackingPixels: boolean;
  canEditPolicies: boolean;
  canUseBookingScheduling: boolean; // service/appointment scheduling
  canUseAdvancedMarketing: boolean; // upsells/campaigns/popups beyond basics
  storefrontModeAllowed: "STOREFRONT_ONLY" | "FULL_WEBSITE";
};
Apply your stated rule (recommended):
- Drop-shipper / Reseller (role=RESELLER or dropshipper workspace): STOREFRONT_ONLY only. Can configure: profile/brand basics shown on storefront, preset (storefront-only presets only), accent/font/card tone, catalog banner + product card style, simple copy (announcement/hero banner text), WhatsApp/contact, shipping/pickup display toggles, and order tracking. No full-website pages (Home/Lookbook/Story as site pages), no custom domain, no pixels, no policy/legal editor (platform defaults + vendor profile), no service scheduling setup, no “preview full website” that mutates draft.
- Every other vendor (including STARTER/Solo Brand, Supplier, Growth, Pro/Concierge, Enterprise): can configure and publish Full Website (multi-page) or choose storefront-only if they want simple mode. They get domain/policies/pixels/booking blocks based on plan.
Important code/product mismatch to confirm: current code treats STARTER as storefront-only (canUseFullWebsiteMode excludes it). Your message says “except drop-shipper/resellers…” which would promote STARTER to full-website. Pick one rule and encode it once in canUseFullWebsiteMode/capability resolver (both shared and backend).
Implementation rules:
- resolveVendorStorefrontConfig must clamp mode to capability (server-truth), not only UI.
- handleApplyPreset must never set mode: FULL_WEBSITE for ineligible users; preview can be a client-only ephemeral view (previewMode) that is never written to draftConfig.mode and never auto-saved.
- saveStorefrontConfig / auto-save should send effectivePublishableConfig (clamped) or backend should reject/normalize disallowed fields.
- Gate dashboard tabs by capability: Reseller sees Presets (storefront-only) + Theme (limited) + Storefront basics + Share link; Full-website vendors see Sections/Presets/Theme/Domain & Policies/Booking.
Concrete code-level fix plan (by area)
1) Dashboard studio (stop the clash)
- use-storefront-state.ts
- Split previewMode (ephemeral) from draftConfig.mode (persisted). Remove the branch that writes mode: "FULL_WEBSITE" into draft for ineligible users.
- Compute publishableConfig = clampToCapability(draftConfig, capability); auto-save/publish use publishableConfig.
- When workspace/role is reseller, force activePreviewPage to shop and default section to shop-banner/catalog/header only.
- storefront-view.tsx
- Replace the “Preview Full Website” draft-mutating toggle with a read-only marketing preview modal (or remove). For resellers, show only the share/link + storefront settings they own.
- Hide/disable tabs by capability (no Domain/Policies/Pixels for resellers; no full-website-only section controls).
- storefront-sections-editor.tsx
- Render only sections valid for effectiveMode AND capability. For storefront-only: Header, Shop/Catalog Banner, Product Grid/Filters, Trust strip (optional/simple), Footer, (optional) WhatsApp/Contact block. Hide hero/lookbook/story/testimonials/promo-deal.
- storefront-presets-gallery.tsx (and helpers)
- Filter presets to STOREFRONT_ONLY for resellers/storefront-only capability.
- storefront-domain-policies-form.tsx
- Gate behind canUseCustomDomain/canUseTrackingPixels/canEditPolicies; for resellers show read-only “Managed by platform / available on upgrade” (no editable inputs that imply ownership).
2) Shared config/presets
- packages/shared/src/storefront.ts + packages/storefront-blocks/src/presets.ts
- Add explicit capability-aware resolver: resolveVendorStorefrontConfig(raw, capabilityOrTier, businessName) that clamps mode/sections.
- Add a storefrontType/templateIntent (e.g. catalog_reseller, brand_store, service_booking) to pick sensible defaults without overloading resellers with brand-site blocks.
- Add booking config block (see below) instead of overloading customFields.
3) Storefront renderer / IA
- storefront-renderer.tsx
- Make page registry capability-driven: STOREFRONT_ONLY => [shop, checkout, track] (+ optional booking if enabled); FULL_WEBSITE => [home, shop, collections, about, checkout, track, booking/contact].
- Remove hidden/legacy routes from nav; ensure ?page= only accepts allowed pages.
- Extract cart state into a shared hook used by both renderer and product page (single source of truth).
- apps/storefront/src/app/[slug]/product/[sku]/page.tsx
- Refactor into shared components/hooks (header, cart drawer, booking module, product gallery, related products). This is the biggest drift source; it should consume the same theme/config primitives and cart store.
- Route back to canonical /${slug}?page=checkout (and keep /store/[slug] as redirect only if needed).
- Add canonical route handling: make /[slug] canonical; redirect /store/[slug] -> /[slug].
4) Design/feature improvements (aligned to the mockups)
- Storefront-only (reseller/dropshipper): optimize for conversion speed: sticky compact header, strong search + category chips, clean product grid, quick-view/buy-now, WhatsApp CTA, trust strip (verified, delivery, secure payment), clear shipping/return microcopy, order tracking entry. No storytelling bloat.
- Full website (other vendors): use the existing preset variants as intended (Homepage-01 hero/spotlight, Jenahara/Bagkin editorial sections, Shoppage catalog patterns) but make sections purposeful: Hero -> featured collections -> best sellers -> value props -> social proof -> booking/visit/contact CTA -> footer.
- Add missing “Contact / Booking CTA” section (full website) and a small “Need help / WhatsApp / Track order” strip (storefront-only).
- Design system consistency: centralize tokens (radius/surface/font/card tone) already present in presets; ensure product page uses the same resolveSurfacePalette/headingFont/radius tokens (it partially does).
- Performance/UX: image sizes/lazy loading consistency, skeletons (product page has none), stable cart-hold feedback, and avoid full-page location assign for in-app navigation where possible.
Booking / scheduling (how to implement it properly)
What exists today
- Product-level advance pre-order only: customFields.bookingMoq/bookingLeadTimeDays/bookingDepositPercent, deposit checkout, booking codes (createPublicBookingDepositCheckout). This is useful for “made-to-order / bulk pre-order”, keep it.
What to add (real booking/scheduling)
Model two booking kinds (same module, different UI):
1. Product pre-order / advance booking (existing, formalize)
- Keep on product card/product page/quick-view.
- Move config from freeform customFields to typed product fields: preorderEnabled, moq, leadTimeDays, depositPercent, fulfillmentMode (delivery|pickup|both).
- Show “Pre-order / Book batch” badge and delivery ETA clearly.
2. Service/appointment scheduling (new, for full-website vendors)
- Vendor-level “Booking settings” (dashboard): enabled, service types (e.g. catering consult, cake tasting, delivery slot, site visit), duration, buffer, availability windows (weekly), blackout dates, capacity per slot, location options, deposit/full payment rule, cancellation/reschedule policy, confirmation channel (WhatsApp/email).
- Public routes: /[slug]/book (or /schedule) and CTA blocks on home/about/header.
- UI flow:
- Select service -> pick date (calendar) -> pick available slot -> enter details (name, phone, address/notes, quantity/guests) -> pay deposit / confirm -> receipt + track/status page.
- Backend/API (shape): 
- GET /public/storefront/:slug/booking-options (services + availability)
- GET /public/storefront/:slug/booking-slots?serviceId=&date=
- POST /public/storefront/:slug/bookings (creates hold)
- POST /public/storefront/:slug/bookings/:code/checkout (deposit/payment)
- GET /public/storefront/:slug/bookings/:code (status/track)
- Data model (minimum): BookingService, BookingAvailabilityRule, BookingBlackout, Booking, BookingPayment (or reuse order/payment primitives), status (PENDING_DEPOSIT|CONFIRMED|RESCHEDULED|CANCELLED|COMPLETED|NO_SHOW).
- Conflict safety: slot holds with TTL (reuse reservation TTL concept) + transactional capacity check.
Role rule: resellers/dropshippers do not get service scheduling configuration; they may only see product pre-order if the upstream product supports it (and only within storefront-only UI).
End-to-end user flow (recommended)
A. Vendor (full website eligible, non-reseller)
1. Onboarding/profile -> set business identity, contact, location, fulfillment.
2. Add products/services -> set price/stock/media; optionally enable pre-order or service booking.
3. Storefront Studio -> choose Full Website preset (or storefront-only) -> customize sections/copy/theme -> configure domain/policies/pixels -> configure booking (if offered) -> Publish.
4. Share /{slug} link (and custom domain when eligible).
5. Customer journey: Home/Landing -> browse collection/shop -> product detail -> add to bag / buy now / book appointment -> checkout or booking deposit -> payment -> receipt + tracking -> WhatsApp/notifications.
B. Drop-shipper / Reseller (storefront-only)
1. Onboarding/profile -> brand name, WhatsApp, pickup/delivery basics.
2. Mirror/select products (network/catalog) and set margin (existing reseller model).
3. Storefront Studio (limited) -> pick a storefront-only preset -> set accent/font/banner/copy/contact -> Publish.
4. Share /{slug} catalog link.
5. Customer journey: Catalog (shop) -> search/filter -> product quick view or product page -> add to bag / buy now -> checkout -> payment -> track order. (No home/lookbook/story builder, no domain/pixels/policy editor, no service scheduling.)
C. System guardrails (the “no clashing” rule)
- One capability resolver decides mode + allowed sections + allowed settings.
- Studio UI shows only allowed controls.
- Draft preview may simulate, but publish/save path clamps to allowed config.
- Public renderer only exposes routes/sections valid for the resolved mode.
- Product page and renderer share the same cart/booking/theme primitives.
Priority order (practical)
1. Fix capability clamp + publish/save leak (prevents wrong mode/config for resellers). 
2. Role-based studio surface (hide disallowed tabs/sections/presets; reseller = storefront-only settings only).
3. Unify product page with shared storefront primitives/cart (remove UX drift).
4. Formalize pre-order booking config (typed fields, consistent UI).
5. Add service booking/scheduling module + /book route + CTA sections for full-website vendors.
6. Design polish pass against design/Storefront mockups (spacing/type/mobile, section hierarchy, CTA consistency).
If you want, I can next implement step 1–2 (capability clamp + reseller-only studio surface) as a focused patch, then follow with the booking/scheduling data model and /book flow.