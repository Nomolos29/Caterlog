Analyzed button.tsx:L1-16
Analyzed index.ts:L1
Ran list all files in apps/dashboard/src
Analyzed globals.css:L1-120
Ran measure line counts of dashboard view files
Ran sample button elements across dashboard components
Analyzed view-title-heading.tsx:L1-36
Used tool: invoke_subagent

Error: API error (attempt 1): transport error (Unavailable, HTTP 503): No capacity available for model gemini-4-hydrogen-medium on the server: UNAVAILABLE (code 503): No capacity available for model gemini-4-hydrogen-medium on the server (Error ID: 5018b4ee-65de-44cb-8317-042cbbdd1569-79-2010)

Ran inspect button classNames in representative dashboard files
Ran inspect button classNames using grep
Ran inspect button classes in products and auth views
Ran check existing imports of utility/button.tsx · Exited with code 1
Ran search for imports of utility/button
Edited button.tsx
Edited index.ts
Ran typecheck @caterlog/dashboard

I've updated [button.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/utility/button.tsx) and exported it from [utility/index.ts](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/utility/index.ts). Waiting for the dashboard typecheck and the view/async-hooks audit to finish.

Dashboard typecheck passed (`tsc --noEmit` exited with code 0). Waiting for the dashboard views and async operations audit to complete.

I have updated [button.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/utility/button.tsx) (and re-exported it from [utility/index.ts](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/utility/index.ts)) to match the Caterlog dashboard styling in [globals.css](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/app/globals.css) and across all views. `npm run typecheck --workspace=@caterlog/dashboard` passed with 0 errors.

### Updated `Button` Component ([button.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/utility/button.tsx))
- **Variants (`variant`):** `solid` (`#0d5c3a`), `default` (white + `border-gray-200`), `highlight` (`bg-emerald-50` + `border-emerald-300`), `danger` (solid rose), `danger-outline` (rose border), `dark` (`bg-gray-900`), `ghost`, and `link` *(renamed from `style` so it doesn't collide with `HTMLButtonElement`'s inline `style` prop)*.
- **Sizes (`size`):** `xs`, `sm`, `md` (default), `lg`, `icon`.
- **Props:** Supports `cta` or `children`, `url` (renders Next.js `<Link>` or external `<a>` when `http(s)://` / `external`), `TriggerFunc` and/or `onClick`, `loading` + `loadingText` (inline spinner), `leftIcon`, `rightIcon`, `fullWidth`, and `active` (for tab/pill toggles).

---

## 1. Refactoring Map: View → Screens/Tab-Views → Components → Reusable Components

### Shell & Global Layout
- **[dashboard.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/dashboard.tsx)** (`2034` lines) → **Screens:** 18 `NavView` routes → **Existing shell components:** `Sidebar`, `TopNav`, `ChatDrawer`, `PlatformTour`, `StandbyLockOverlay`.



### Views Breakdown (ordered by size)
1. **[settings-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/settings-view.tsx)** (`4490` lines)
   - **Screens / Tabs:** `notifications` | `setup` | `conversations` | `detail` | `shipping` | `billing` | `features` | `legal` | `general`
   - **Extractable Components:** `SettingsNotificationsTab`, `SettingsSetupTab`, `SettingsConversationsTab`, `SettingsDetailTab`, `SettingsShippingTab`, `SettingsBillingTab`, `SettingsFeaturesTab`, `SettingsLegalTab`, `SettingsGeneralTab`, `AddShippingZoneModal`, `InstagramConnectModal`, `FacebookConnectModal`, `FeatureFlagConfirmModal`, `SessionDetailModal`



2. **[analytics-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/analytics-view.tsx)** (`3483` lines)
   - **Screens:** Revenue & Kobo Ledger, Channel Attribution
   - **Extractable Components:** `AnalyticsKpiCards`, `ChannelAttributionChart`, `RevenueBreakdownTable`, `CategoryDigestModal`



3. **[network-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/network-view.tsx)** (`2738` lines)
   - **Screens / Tabs:** `my-suppliers` | `find-suppliers` | `supplier-catalog` | `my-resellers`
   - **Extractable Components:** `MySuppliersTab`, `FindSuppliersDirectoryTab`, `SupplierCatalogBrowserTab`, `MyResellersTab`, `DirectSupplierBookingModal` (`DETAILS` → `PAYMENT`), `MirrorResultModal`, `IncompatibleShippingModal`, `SupplierMessageModal`, `SupplierDetailDrawer`


4. **[marketing-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/marketing-view.tsx)** (`2707` lines)
   - **Screens / Tabs:** `funnels` | `forms` | `bar-popup` | `newsletter` | `abandoned` | `campaigns` | `segments`
   - **Extractable Components:** `FunnelsUpsellsTab`, `LeadFormsBuilderTab`, `AnnouncementBarAndPopupTab`, `NewsletterSubscribersTab`, `AbandonedCartsTab`, `MarketingCampaignsTab`, `CustomerSegmentsTab`



5. **[orders-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/orders-view.tsx)** (`2614` lines)
   - **Screens:** Orders List (with status/channel/date/zone filters) & Order Detail Panel
   - **Extractable Components:** `OrdersTable`, `OrderBulkActionBar`, `OrderDetailDrawer`, `PrintWaybillModal`, `OrderAdvancedFilterModal`, `OrderDispatchModal`, `OrderRefundModal`, `ShipbubbleCourierModal`, `CourierReceiptModal`



6. **[market-boost-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/market-boost-view.tsx)** (`2505` lines)
   - **Screens / Tabs:** `visibility` | `setup`
   - **Extractable Components:** `MarketplaceVisibilityTab`, `MarketBoostSetupTab`, `PublishConfirmModal`, `DirectoryPreviewModal`, `MirrorDetailModal`



7. **[products-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/products-view.tsx)** (`2426` lines) + **[product-editor-modal.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/product-editor-modal.tsx)** (`1881` lines) + **[product-categories-tab.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/product-categories-tab.tsx)** (`352` lines)
   - **Screens / Tabs:** `all` | `my-inventory` | `categories` | `wholesale` | `reselling` | `exceptions` | `mirror-wizard`
   - **Extractable Components:** `AllProductsTab`, `MyInventoryTab`, `WholesaleCatalogRulesTab`, `ResellingCatalogTab`, `PriceStockExceptionsTab`, `MirrorWizardTab`, `QuickAddProductForm`, `SupplierMessageModal`, and inside `ProductEditorModal`: `ProductMediaGalleryPicker`, `ProductVariantsTable`, `StructuredSkuPreview`, `ProductCategorySelector`



8. **[payments-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/payments-view.tsx)** (`2392` lines)
   - **Screens / Tabs:** `splits` | `accounts` | `detail` | `rules`
   - **Extractable Components:** `PayoutSplitsLedgerTab`, `BankAccountsTab`, `SettlementDetailTab`, `SplitRulesConfigTab`, `WithdrawFundsModal`, `BankVerificationModal`



9. **[storefront-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/storefront-view.tsx)** (`2200` lines)
   - **Screens / Tabs:** `sections` | `presets` | `theme` | `domain-policies` (+ mobile `editor` / `preview` pane toggle)
   - **Extractable Components:** `StorefrontSectionsEditor`, `StorefrontPresetsGallery`, `StorefrontThemeEditor`, `StorefrontDomainPoliciesForm`, `StorefrontLivePreviewFrame`



10. **[billing-subscription-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/billing-subscription-view.tsx)** (`1412` lines)
    - **Screens:** Billing Overview, Bank Account Change, Emergency Freeze, Auto-Renew
    - **Extractable Components:** `CardPaymentModal`, `BankChangeModal`, `SubscriptionInvoicesTable`



11. **[customers-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/customers-view.tsx)** (`1321` lines)
    - **Screens / Tabs:** Directory + Customer Detail (`overview` | `orders` | `notes`)
    - **Extractable Components:** `CustomersDirectoryTable`, `CustomerDetailPanel`, `AddCustomerModal`, `CustomerBroadcastModal`



12. **[team-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/team-view.tsx)** (`1254` lines)
    - **Screens / Tabs:** `roles` | `audit`
    - **Extractable Components:** `StaffRolesAndMembersTab`, `TeamAuditLogTab`, `InviteStaffModal`, `UpgradeStaffCapModal`



13. **[auth-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/auth-view.tsx)** (`1156` lines)
    - **Screens / Steps:** `LOGIN` | `FORGOT_PASSWORD` | `RESET_PASSWORD` | `SIGNUP_ACCOUNT` | `SIGNUP_VERIFY_EMAIL` | `SIGNUP_STORE_PATH` | `SIGNUP_OPTIONAL_SOCIALS`
    - **Extractable Components:** `LoginForm`, `ForgotPasswordFlow`, `SignupWizardSteps`



14. **[subscriptions-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/subscriptions-view.tsx)** (`915` lines)
    - **Extractable Components:** `PlanComparisonTable`, `PlanUpgradeConfirmModal`



15. **[bookings-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/bookings-view.tsx)** (`863` lines)
    - **Extractable Components:** `BookingsTable`, `NewWholesaleBookingModal`



16. **[overview-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/overview-view.tsx)** (`846` lines)
    - **Extractable Components:** `OverviewKpiGrid`, `ChannelBreakdownCard`, `RecentOrdersTable`, `QuickActionsBar`



17. **[notifications-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/notifications-view.tsx)** (`764` lines)
    - **Extractable Components:** `NotificationsFeedList`, `NotificationDetailModal`



18. **[verification-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/verification-view.tsx)** (`594` lines)
    - **Screens / Steps:** `1` | `2` | `3` | `4`
    - **Extractable Components:** `KycStepIndicator`, `KycBusinessDetailsStep`, `KycIdentityUploadStep`, `KycBankVerificationStep`, `KycReviewStatusStep`



19. **[payment-links-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/payment-links-view.tsx)** (`553` lines)
    - **Extractable Components:** `PaymentLinksTable`, `MultiItemInvoiceModal`, `CheckoutPreviewCard`



20. **[profile-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/profile-view.tsx)** (`503` lines) — **Tabs:** `profile` | `verification` | `billing` | `trust-tier` | `plans` (already composes sub-views)



21. **[trust-tier-view.tsx](file:///wsl.localhost/Ubuntu/home/Nomolos29/projects/NomolosProjects/caterlog/apps/dashboard/src/components/views/trust-tier-view.tsx)** (`344` lines) — single focused screen.

### Reusable Components to Add to `components/utility/`
Already present: `Button`, `ViewTitleHeading`, `EmptyState`, `TableActionMenu`, `UniversalRecordFilter`, `FeedbackProvider`.
Recommended additions (all currently duplicated across 5–45 places):
- `ModalShell` / `ConfirmDialog` (replaces 45+ inline `fixed inset-0` overlays)
- `DrawerShell` (for `orders-view`, `network-view`, `chat-drawer`)
- `DataTable` + `Pagination` (replaces 24 hand-rolled `<table` blocks; zero shared pagination exists today)
- `TabBar` (replaces inline `activeTab === ...` bars across 11 views/modals)
- `StatCard` & `StatusBadge` (KPI cards and rounded status pills)
- `CopyButton` (clipboard copy + copied state across 5+ files)
- `StepWizard` (step indicator for `verification-view`, `auth-view`, `network-view`, `payment-links-view`)
- `MediaDropzone` (`FileReader.readAsDataURL` / `/api/v1/media/upload` shared by `product-editor-modal`, `marketing-view`, `chat-drawer`)

---

## 2. Asynchronous Operations → Custom Hooks Inventory (`apps/dashboard/src/hooks/`)

| Hook | Source Files | Wrapped API / Async Operations |
|---|---|---|
| **`useAuthSession`** | `dashboard.tsx`, `auth-view.tsx`, `team-view.tsx`, `standby-lock-overlay.tsx` | `getCurrentSessionMe`, `getCurrentSession`, `verifyMagicLinkToken`, `loginWithCredentials`, `registerAccount`, `requestSignupEmailCode`, `confirmSignupEmailCode`, `requestPasswordReset`, `confirmPasswordReset`, `staffLogin`, `logoutAccount`, `lockStandbySession`, `unlockStandbySession`, `requestDemoSession`, `requestWhatsAppOtp` |



| **`useDashboardBootstrap`** | `dashboard.tsx`, `storefront-view.tsx`, `two-factor-setup-modal.tsx` | `getState`, `getNeonStatus` |



| **`useRealtimeSync`** | `dashboard.tsx`, `neon-realtime.ts`, `storefront-view.tsx`, `chat-drawer.tsx` | `sealRealtimeQuery` + `subscribeToNeonRealtime` WS, `BroadcastChannel("caterlog_realtime_sync")`, `visibilitychange`/`focus` listeners, polling/watchdog intervals |



| **`useNotifications`** | `dashboard.tsx`, `notifications-view.tsx` | `getLiveNotifications` (30s poll + focus sync), `syncNotifications` |



| **`useOrders`** | `dashboard.tsx`, `orders-view.tsx`, `manual-order-creator-modal.tsx`, `app/track/[code]/page.tsx` | `createManualOrder`, `dispatchOrder`, `refundOrder`, `expireOrder`, `getOrderWaybill`, `fetchOrderShipbubbleRates`, `bookOrderShipbubbleCourier`, `simulateOrderShipbubbleStatus`; public tracker: `getPublicOrderReceipt` (10s poll), `updatePublicOrderDelivery`, `fetchPublicOrderShipbubbleRates`, `selectPublicOrderShipbubbleRate` |



| **`useProducts`** | `dashboard.tsx`, `products-view.tsx`, `product-editor-modal.tsx`, `product-categories-tab.tsx`, `promotions-studio-modal.tsx` | `addProduct`, `updateProduct`, `updateStock`, `deleteProduct`, `getProductCartImpact`, `getVendorCategories`, `saveVendorCategory`, `deleteVendorCategory`, `applyFlashSale`, `addDiscount`, `deleteDiscount`, `syncWhatsAppCatalog` |



| **`useStorefrontConfig`** | `storefront-view.tsx`, `settings-view.tsx`, `app/store/[slug]/page.tsx` | `saveStorefrontConfig` (debounced auto-save), `getPublicStorefront`, `createPublicStorefrontOrder` |



| **`useMarketingCrm`** | `marketing-view.tsx`, `customers-view.tsx`, `chat-drawer.tsx`, `dashboard.tsx` | `getMarketingOverview`, `save/deleteMarketingUpsell`, `save/deleteMarketingCombo`, `save/deleteMarketingQuantityDiscount`, `save/deleteMarketingLeadForm`, `updateMarketingSubmissionStatus`, `save/deleteMarketingBanner`, `save/deleteMarketingPopup`, `saveMarketingBarAndPopup`, `add/removeMarketingSubscriber`, `sendMarketingBroadcast`, `create/deleteMarketingCampaign`, `toggleMarketingItem`, `upsertCustomer`, `sendCustomerBroadcast`, `sendVoiceNote`, `simulateWhatsApp` |



| **`useNetworkDropship`** | `dashboard.tsx`, `network-view.tsx`, `market-boost-view.tsx` | `mirrorSupplierCatalog`, `saveMarketBoost`, `getWholesaleSuppliers`, `payAndConfirmBooking` |



| **`useBookings`** | `bookings-view.tsx`, `settings-view.tsx` | `saveWholesaleBooking`, `updateWholesaleBookingStatus`, `updateBookingCatalogRules` |



| **`usePayoutsAndBank`** | `dashboard.tsx`, `payments-view.tsx`, `billing-subscription-view.tsx`, `payment-links-view.tsx` | `linkBankAccount`, `withdrawFunds`, `requestOtp`, `requestBankChange`, `applyPendingBankUpdate`, `emergencyFreezeStore`, `saveSplitRule`, `createPaymentLink`, `deletePaymentLink`, `simulateTransfer` |



| **`useTeamAndSecurity`** | `dashboard.tsx`, `settings-view.tsx`, `security-pin-modal.tsx`, `google-authenticator-modal.tsx`, `two-factor-setup-modal.tsx`, `social-sync-wizard-modal.tsx` | `saveTeamMember`, `deleteTeamMember`, `updateProfile`, `updateSettings`, `addShippingZone`, `deleteShippingZone`, `validateShipbubblePickupAddress`, `updateShipbubbleConfig`, `getShipbubbleCouriers`, `updateFeatureFlags`, `updateSocialChannels`, `updateSecureSettings`, `syncSocialAccount`, `setupTransactionPin`, `verifyOtp`, `setupGoogleAuthenticator`, `verifyGoogleAuthenticator`, `getSecurityPinStatus`, `create/activate/deactivate/changeSecurityPin`, `requestSecurityPinResetOtp`, `verifySecurityPinResetChannel`, `confirmSecurityPinReset` |



| **`useKycVerification` & `useTrustTier`** | `dashboard.tsx`, `verification-view.tsx`, `trust-tier-view.tsx` | `submitKyc`, `fastTrackTrustTier` |


| **`useSubscriptionBilling`** | `dashboard.tsx`, `billing-subscription-view.tsx`, `subscriptions-view.tsx` | `upgradeSubscription`, `toggleSubscriptionAutoRenew` |



| **`useMediaUpload`** | `marketing-view.tsx`, `product-editor-modal.tsx`, `chat-drawer.tsx` | `POST /api/v1/media/upload` (`fetch`) + `FileReader.readAsDataURL` |