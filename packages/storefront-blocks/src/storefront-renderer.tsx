"use client";

import React, { useCallback, useEffect, useState } from "react";
import { PlatformStateScreen } from "./platform-states";
import type {
  PublicStorefrontMarketingConfig,
  StorefrontActivePage,
  StorefrontCategoryNode,
  StorefrontDiscount,
  StorefrontOrderReceipt,
  StorefrontProduct,
  StorefrontShippingZone,
  StorefrontVendorSummary,
  StudioSectionId,
} from "./types";
import {
  resolveHeadingFontStyle,
  resolveRadiusClass,
  resolveSurfacePalette,
  type StorefrontConfig,
} from "./presets";
import {
  StorefrontFooterSection,
  StorefrontPromoDealSection,
  StorefrontSocialNewsletterSection,
  StorefrontTestimonialsSection,
  StorefrontTrustStripSection,
} from "./brand-sections";
import {
  StorefrontBlogUpdatesSection,
  StorefrontHowItWorksSection,
  StorefrontPartnerLogosSection,
  StorefrontPricingPackagesSection,
  StorefrontServicesShowcaseSection,
  StorefrontTeamSpecialistsSection,
  StorefrontWhyChooseUsSection,
} from "./service-showcase-sections";
import {
  StorefrontProductQuickViewModal,
  StorefrontShoppingBagDrawer,
  StorefrontStandardCheckoutPage,
  type StorefrontCartItem,
} from "./checkout-section";
import { StorefrontCatalogSection } from "./catalog-section";
import {
  PublicAppointmentStatusCard,
  StorefrontSchedulerSection,
  type PublicSchedulerService,
} from "./scheduler-section";
import { StorefrontCategoryBentoSection } from "./category-bento-section";
import { StorefrontHeaderSection } from "./header-section";
import {
  StorefrontHeroSection,
  StorefrontShopBannerSection,
} from "./hero-section";
import {
  StorefrontButton,
  StorefrontSectionHeading,
  resolveStorefrontApiBase,
  resolveStorefrontImageUrl,
} from "./primitives";
import { StorefrontProductCard } from "./product-card";

export interface StorefrontRendererProps {
  vendor: StorefrontVendorSummary;
  products: StorefrontProduct[];
  shippingZones: StorefrontShippingZone[];
  discounts: StorefrontDiscount[];
  config: StorefrontConfig;
  initialPage?: StorefrontActivePage;
  activePageOverride?: StorefrontActivePage;
  onActivePageChange?: (page: StorefrontActivePage) => void;
  apiBaseUrl?: string;
  isStudioMode?: boolean;
  activeStudioSection?: StudioSectionId | null;
  onSelectStudioSection?: (section: StudioSectionId) => void;
  onOrderCompleted?: () => void;
  categories?: StorefrontCategoryNode[];
  marketing?: PublicStorefrontMarketingConfig;
}

export function StorefrontRenderer({
  vendor,
  products,
  shippingZones,
  discounts,
  config,
  initialPage,
  activePageOverride,
  onActivePageChange,
  apiBaseUrl = "",
  isStudioMode = false,
  activeStudioSection,
  onSelectStudioSection,
  onOrderCompleted,
  categories = [],
  marketing,
}: StorefrontRendererProps) {
  const palette = resolveSurfacePalette(config.theme.surfaceMode);
  const headingFont = resolveHeadingFontStyle(config.theme.fontPairing);
  const cardRadius = resolveRadiusClass(config.theme.borderRadius, "card");
  const isVerified = vendor.verificationStatus === "VERIFIED";

  // Enforce Storefront Maintenance / Vacation Mode on live customer-facing storefronts
  if (vendor.vacationModeEnabled && !isStudioMode) {
    return (
      <PlatformStateScreen
        variant="maintenance"
        storeSlug={vendor.slug}
        businessName={vendor.businessName}
        contactPhone={vendor.whatsappPhone}
      />
    );
  }

  const defaultPage: StorefrontActivePage =
    initialPage ?? (config.mode === "FULL_WEBSITE" ? "home" : "shop");

  const [internalPage, setInternalPage] =
    useState<StorefrontActivePage>(defaultPage);
  const activePage = activePageOverride ?? internalPage;

  const setActivePage = (nextPage: StorefrontActivePage) => {
    setInternalPage(nextPage);
    onActivePageChange?.(nextPage);
  };

  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Persistent Cart (survives browser reloads whether logged in or not) + Action-Driven Cart Hold
  const cartStorageKey = `caterlog_cart_${vendor.slug || "store"}`;
  const [cart, setCart] = useState<StorefrontCartItem[]>([]);
  const [cartHydrated, setCartHydrated] = useState(false);
  const [cartSyncNotice, setCartSyncNotice] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] =
    useState<StorefrontProduct | null>(null);

  // Non-reseller vendors (Solo Brand / Starter, Growth, Concierge / Pro) use the dedicated
  // Single Product Page (/slug/product/sku) instead of the Quick-View popup modal.
  const planOrRoleUpper = String(
    vendor.subscriptionPlanId || vendor.role || "GROWTH",
  ).toUpperCase();
  const useSingleProductPage =
    !isStudioMode &&
    planOrRoleUpper !== "RESELLER" &&
    planOrRoleUpper !== "FREE";

  const handleOpenProduct = (product: StorefrontProduct) => {
    if (useSingleProductPage && typeof window !== "undefined" && vendor.slug) {
      window.location.assign(
        `/${encodeURIComponent(vendor.slug)}/product/${encodeURIComponent(product.skuCode)}`,
      );
      return;
    }
    setQuickViewProduct(product);
  };

  // Honor ?page=checkout when returning from Single Product Page "Buy It Now"
  useEffect(() => {
    if (isStudioMode || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const reqPage = params.get("page") as StorefrontActivePage | null;
    if (
      reqPage &&
      [
        "home",
        "shop",
        "collections",
        "about",
        "checkout",
        "track",
        "book",
      ].includes(reqPage)
    ) {
      setActivePage(reqPage);
    }
  }, [isStudioMode]);

  // Marketing Welcome Discount Popup & UTM Campaign Hit Tracking
  const [showWelcomePopup, setShowWelcomePopup] = useState(false);
  const [popupEmail, setPopupEmail] = useState("");
  const [popupPhone, setPopupPhone] = useState("");
  const [popupSubmitted, setPopupSubmitted] = useState(false);
  const [popupError, setPopupError] = useState("");

  useEffect(() => {
    if (isStudioMode || typeof window === "undefined" || !vendor.slug) return;
    const params = new URLSearchParams(window.location.search);
    const utmCamp = params.get("utm_campaign");
    if (utmCamp) {
      window.sessionStorage.setItem(
        `caterlog_utm_active_${vendor.slug}`,
        utmCamp,
      );
      const hitKey = `caterlog_utm_${vendor.slug}_${utmCamp}`;
      if (!window.sessionStorage.getItem(hitKey)) {
        window.sessionStorage.setItem(hitKey, "1");
        const hitPath = `/api/v1/public/storefront/${encodeURIComponent(vendor.slug)}/campaign-hit`;
        fetch(`${apiBaseUrl}${hitPath}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ utmCampaign: utmCamp }),
        })
          .catch(() =>
            fetch(hitPath, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ utmCampaign: utmCamp }),
            }),
          )
          .catch(() => {});
      }
    }
  }, [apiBaseUrl, isStudioMode, vendor.slug]);

  useEffect(() => {
    if (
      isStudioMode ||
      typeof window === "undefined" ||
      !marketing?.welcomePopup?.enabled
    )
      return;
    const popupKey =
      marketing.welcomePopup.id || marketing.welcomePopup.headline || "default";
    const seenKey = `caterlog_popup_seen_${vendor.slug}_${popupKey}`;
    if (window.sessionStorage.getItem(seenKey)) return;
    const delayMs =
      Math.max(0.5, marketing.welcomePopup.delaySeconds ?? 3) * 1000;
    const timer = window.setTimeout(() => {
      window.sessionStorage.setItem(seenKey, "1");
      setShowWelcomePopup(true);
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [
    isStudioMode,
    marketing?.welcomePopup?.enabled,
    marketing?.welcomePopup?.id,
    marketing?.welcomePopup?.headline,
    marketing?.welcomePopup?.delaySeconds,
    vendor.slug,
  ]);

  const handleNewsletterSubscribe = async (
    email: string,
    source: "STOREFRONT" | "POPUP" = "STOREFRONT",
    phone?: string,
  ) => {
    if (isStudioMode || !vendor.slug) return;
    const relPath = `/api/v1/public/storefront/${encodeURIComponent(vendor.slug)}/newsletter`;
    const fetchOpts: RequestInit = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, phone, source }),
    };
    let res: Response;
    try {
      res = await fetch(`${apiBaseUrl}${relPath}`, fetchOpts);
      if (res.status === 404 && apiBaseUrl) {
        res = await fetch(relPath, fetchOpts);
      }
    } catch {
      res = await fetch(relPath, fetchOpts);
    }
    if (!res.ok) {
      const errData = (await res.json().catch(() => ({}))) as {
        error?: string;
      };
      throw new Error(errData.error || "Could not subscribe.");
    }
  };

  const getShopperSessionId = () => {
    if (typeof window === "undefined") return "ssr";
    let sid = window.localStorage.getItem("caterlog_shopper_sid");
    if (!sid) {
      sid = `shop_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem("caterlog_shopper_sid", sid);
    }
    return sid;
  };

  // Restore cart from localStorage on mount & reconcile against live catalog (drops deleted items)
  React.useEffect(() => {
    if (typeof window === "undefined" || isStudioMode) return;
    try {
      const raw = window.localStorage.getItem(cartStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as Array<{
          productId?: string;
          productSku?: string;
          variantId?: string;
          selectedColor?: string;
          quantity: number;
          // Legacy shape (older product page saved full objects)
          product?: { id?: string; skuCode?: string; name?: string };
          variant?: { id?: string };
        }>;
        if (Array.isArray(parsed) && parsed.length > 0) {
          const restored: StorefrontCartItem[] = [];
          const droppedNames: string[] = [];
          for (const saved of parsed) {
            const savedProductId = saved.productId || saved.product?.id || "";
            const savedSku = (
              saved.productSku ||
              saved.product?.skuCode ||
              ""
            ).toUpperCase();
            const savedVariantId = saved.variantId || saved.variant?.id;
            const matchedProd = products.find(
              (p) =>
                (savedProductId && p.id === savedProductId) ||
                (savedSku && p.skuCode.toUpperCase() === savedSku),
            );
            if (!matchedProd || matchedProd.availableStock <= 0) {
              if (savedSku || saved.product?.name)
                droppedNames.push(saved.product?.name || savedSku);
              continue;
            }
            const matchedVar = savedVariantId
              ? matchedProd.variants?.find((v) => v.id === savedVariantId)
              : undefined;
            restored.push({
              product: matchedProd,
              variant: matchedVar,
              selectedColor: saved.selectedColor,
              quantity: Math.min(
                Math.max(1, Number(saved.quantity) || 1),
                Math.max(1, matchedProd.availableStock),
              ),
            });
          }
          setCart(restored);
          if (droppedNames.length > 0) {
            setCartSyncNotice(
              `Some items (${droppedNames.join(", ")}) were removed because they are no longer available.`,
            );
          }
        }
      }
    } catch {
      // Ignore corrupt storage
    } finally {
      setCartHydrated(true);
    }
  }, [cartStorageKey, isStudioMode]);

  // Persist cart to localStorage on every cart change
  React.useEffect(() => {
    if (typeof window === "undefined" || isStudioMode || !cartHydrated) return;
    try {
      const minimal = cart.map((it) => ({
        productId: it.product.id,
        productSku: it.product.skuCode,
        variantId: it.variant?.id,
        selectedColor: it.selectedColor,
        quantity: it.quantity,
      }));
      window.localStorage.setItem(cartStorageKey, JSON.stringify(minimal));
    } catch {
      // Ignore quota errors
    }
  }, [cart, cartStorageKey, cartHydrated, isStudioMode]);

  // Action-driven 10-minute cart hold sync (fires ONLY on real cart changes — zero polling!)
  const pushCartHoldToServer = React.useCallback(
    async (nextCart: StorefrontCartItem[]) => {
      if (isStudioMode || !vendor.slug) return;
      try {
        const res = await fetch(
          `${apiBaseUrl}/api/v1/public/storefront/${encodeURIComponent(vendor.slug)}/cart-hold`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sessionId: getShopperSessionId(),
              items: nextCart.map((it) => ({
                productSku: it.product.skuCode,
                quantity: it.quantity,
              })),
            }),
          },
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          removedSkus?: string[];
          adjustedItems?: Array<{
            productSku: string;
            allowedQuantity: number;
            reason?: string;
          }>;
        };
        const removedSet = new Set(
          (data.removedSkus || []).map((s) => s.toUpperCase()),
        );
        const adjustMap = new Map(
          (data.adjustedItems || []).map((a) => [
            a.productSku.toUpperCase(),
            a,
          ]),
        );
        if (removedSet.size > 0 || adjustMap.size > 0) {
          const notices: string[] = [];
          setCart((curr) =>
            curr
              .filter((it) => {
                const sku = it.product.skuCode.toUpperCase();
                if (removedSet.has(sku)) {
                  notices.push(
                    `"${it.product.name}" is no longer available and was removed from your bag.`,
                  );
                  return false;
                }
                return true;
              })
              .map((it) => {
                const adj = adjustMap.get(it.product.skuCode.toUpperCase());
                if (
                  adj &&
                  adj.allowedQuantity > 0 &&
                  adj.allowedQuantity < it.quantity
                ) {
                  if (adj.reason) notices.push(adj.reason);
                  return { ...it, quantity: adj.allowedQuantity };
                }
                return it;
              }),
          );
          if (notices.length > 0) {
            setCartSyncNotice(notices[0]!);
          }
        }
      } catch {
        // Non-fatal
      }
    },
    [apiBaseUrl, isStudioMode, vendor.slug],
  );

  const [activeBookingServiceId, setActiveBookingServiceId] = useState<string | null>(null);
  const [liveServices, setLiveServices] = useState<PublicSchedulerService[]>([]);

  const handleOpenBooking = useCallback((serviceId?: string) => {
    setActiveBookingServiceId(serviceId || null);
    setActivePage("book");
  }, []);

  React.useEffect(() => {
    if (!vendor.slug) return;
    const needsServicesOnHome =
      config.visibility.showServicesGrid ||
      config.visibility.showPricingPackages ||
      config.visibility.showTeamSpecialists ||
      config.visibility.showWhyChooseUs;
    if (!needsServicesOnHome) return;

    let cancelled = false;
    const base = (apiBaseUrl ?? resolveStorefrontApiBase()).replace(/\/+$/, "");
    fetch(`${base}/api/v1/public/storefront/${encodeURIComponent(vendor.slug)}/scheduler`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && Array.isArray(data.services)) {
          setLiveServices(data.services);
        }
      })
      .catch(() => {
        // Ignore silent fetch failures in offline/studio previews
      });
    return () => {
      cancelled = true;
    };
  }, [
    apiBaseUrl,
    config.visibility.showPricingPackages,
    config.visibility.showServicesGrid,
    config.visibility.showTeamSpecialists,
    config.visibility.showWhyChooseUs,
    vendor.slug,
  ]);

  const [trackCodeInput, setTrackCodeInput] = useState("");
  const [trackedReceipt, setTrackedReceipt] =
    useState<StorefrontOrderReceipt | null>(null);
  const [trackedAppointmentCode, setTrackedAppointmentCode] = useState<
    string | null
  >(null);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackLoading, setTrackLoading] = useState(false);

  React.useEffect(() => {
    if (
      config.mode === "STOREFRONT_ONLY" &&
      activePage !== "shop" &&
      activePage !== "checkout" &&
      activePage !== "track" &&
      activePage !== "book"
    ) {
      setActivePage("shop");
    } else if (
      config.mode === "FULL_WEBSITE" &&
      !initialPage &&
      !activePageOverride &&
      activePage === "shop" &&
      selectedCategory === "ALL" &&
      !searchQuery
    ) {
      setActivePage("home");
    }
  }, [config.mode]);

  const totalCartItems = cart.reduce((sum, it) => sum + it.quantity, 0);

  const handleAddItemToCart = (incoming: StorefrontCartItem) => {
    setCart((prev) => {
      const existingIdx = prev.findIndex(
        (it) =>
          it.product.id === incoming.product.id &&
          (it.variant?.id ?? "") === (incoming.variant?.id ?? "") &&
          (it.selectedColor ?? "") === (incoming.selectedColor ?? ""),
      );
      let next: StorefrontCartItem[];
      if (existingIdx >= 0) {
        const copy = [...prev];
        const curr = copy[existingIdx]!;
        copy[existingIdx] = {
          ...curr,
          quantity: curr.quantity + incoming.quantity,
        };
        next = copy;
      } else {
        next = [...prev, incoming];
      }
      void pushCartHoldToServer(next);
      return next;
    });
  };

  const handleQuickAddProduct = (product: StorefrontProduct) => {
    if (product.variants && product.variants.length > 1) {
      setQuickViewProduct(product);
      return;
    }
    const firstInStock =
      product.variants?.find((v) => (v.availableStock ?? v.stock) > 0) ??
      product.variants?.[0];
    handleAddItemToCart({
      product,
      variant: firstInStock,
      quantity: 1,
    });
    setCartOpen(true);
  };

  const handleBuyNowProduct = (product: StorefrontProduct) => {
    if (product.variants && product.variants.length > 1) {
      setQuickViewProduct(product);
      return;
    }
    const firstInStock =
      product.variants?.find((v) => (v.availableStock ?? v.stock) > 0) ??
      product.variants?.[0];
    handleAddItemToCart({
      product,
      variant: firstInStock,
      quantity: 1,
    });
    setCartOpen(false);
    setActivePage("checkout");
  };

  const handleUpdateCartQty = (idx: number, delta: number) => {
    setCart((prev) => {
      const copy = [...prev];
      const item = copy[idx];
      if (!item) return prev;
      const nextQty = item.quantity + delta;
      if (nextQty <= 0) {
        copy.splice(idx, 1);
      } else {
        copy[idx] = { ...item, quantity: nextQty };
      }
      void pushCartHoldToServer(copy);
      return copy;
    });
  };

  const handleRemoveCartItem = (idx: number) => {
    setCart((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      void pushCartHoldToServer(next);
      return next;
    });
  };

  const handleCategoryJump = (category: string) => {
    setSelectedCategory(category);
    setActivePage("shop");
  };

  const handleLookupOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = trackCodeInput.trim().toUpperCase();
    if (!clean) return;
    setTrackError(null);
    if (clean.startsWith("APT-")) {
      setTrackedReceipt(null);
      setTrackedAppointmentCode(clean);
      return;
    }
    setTrackedAppointmentCode(null);
    setTrackLoading(true);
    try {
      const res = await fetch(
        `${apiBaseUrl}/api/v1/public/orders/${encodeURIComponent(clean)}`,
      );
      const data = await res.json();
      if (!res.ok || !data?.receipt) {
        throw new Error(data?.error || `Order "${clean}" not found.`);
      }
      setTrackedReceipt(data.receipt);
    } catch (err) {
      setTrackedReceipt(null);
      setTrackError(err instanceof Error ? err.message : "Order not found.");
    } finally {
      setTrackLoading(false);
    }
  };

  // Wrapper that enables click-to-edit section highlighting in the Dashboard Visual Studio
  const StudioWrapper = ({
    id,
    label,
    children,
  }: {
    id: StudioSectionId;
    label: string;
    children: React.ReactNode;
  }) => {
    if (!isStudioMode) return <>{children}</>;
    const isSelected = activeStudioSection === id;
    return (
      <div
        onClick={(e) => {
          if (onSelectStudioSection) {
            e.stopPropagation();
            onSelectStudioSection(id);
          }
        }}
        className={`relative group/studio transition-all ${
          isSelected
            ? "ring-2 ring-inset ring-indigo-500"
            : "hover:ring-2 hover:ring-inset hover:ring-indigo-400/60"
        }`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelectStudioSection?.(id);
          }}
          className={`absolute top-2.5 right-3 z-40 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider shadow-md transition-opacity cursor-pointer ${
            isSelected
              ? "opacity-100 bg-indigo-600 text-white"
              : "opacity-0 group-hover/studio:opacity-100 bg-gray-900/90 text-white"
          }`}
        >
          ✎ {label}
        </button>
        {children}
      </div>
    );
  };

  return (
    <div
      className="@container min-h-screen w-full overflow-x-hidden flex flex-col transition-colors duration-200"
      style={{
        backgroundColor: palette.pageBg,
        color: palette.textPrimary,
      }}
    >
      {/* 0. LIVE MARKETING ANNOUNCEMENT BAR */}
      {marketing?.announcementBar?.enabled &&
        marketing.announcementBar.text && (
          <div
            className="w-full px-4 py-2 text-center text-xs font-bold flex items-center justify-center gap-2"
            style={{
              backgroundColor: marketing.announcementBar.bgColor || "#0d5c3a",
              color: marketing.announcementBar.textColor || "#ffffff",
            }}
          >
            <span>{marketing.announcementBar.text}</span>
            {marketing.announcementBar.ctaLabel && (
              <button
                type="button"
                onClick={() => setActivePage("shop")}
                className="underline font-extrabold cursor-pointer"
              >
                {marketing.announcementBar.ctaLabel} →
              </button>
            )}
          </div>
        )}

      {/* 1. HEADER SECTION */}
      <StudioWrapper id="header" label="Edit Header">
        <StorefrontHeaderSection
          businessName={vendor.businessName}
          isVerified={isVerified}
          mode={config.mode}
          canSchedule={vendor.role !== "reseller"}
          variant={config.headerVariant}
          theme={config.theme}
          showAnnouncementBar={config.visibility.showAnnouncementBar}
          announcementText={config.copy.announcementText}
          activePage={activePage}
          onSelectPage={setActivePage}
          cartCount={totalCartItems}
          onOpenCart={() => setCartOpen(true)}
          searchQuery={searchQuery}
          onSearchChange={(q) => {
            setSearchQuery(q);
            if (activePage !== "shop") setActivePage("shop");
          }}
        />
      </StudioWrapper>

      {/* 2. PAGE BODY ROUTER */}
      <main className="flex-1">
        {/* ===================================================================
            PAGE A: STANDARD WEB CHECKOUT PAGE (`checkout`)
           =================================================================== */}
        {activePage === "checkout" && (
          <StorefrontStandardCheckoutPage
            cart={cart}
            onUpdateQuantity={handleUpdateCartQty}
            onRemoveItem={handleRemoveCartItem}
            onClearCart={() => setCart([])}
            onContinueShopping={() =>
              setActivePage(config.mode === "FULL_WEBSITE" ? "home" : "shop")
            }
            shippingZones={shippingZones}
            discounts={discounts}
            products={products}
            marketing={marketing}
            onAddToCart={handleAddItemToCart}
            theme={config.theme}
            vendorSlug={vendor.slug}
            businessName={vendor.businessName}
            apiBaseUrl={apiBaseUrl}
            onOrderCompleted={onOrderCompleted}
          />
        )}

        {/* ===================================================================
            PAGE B: INLINE ORDER TRACKER & RECEIPT LOOKUP (`track`)
           =================================================================== */}
        {activePage === "track" && (
          <section className="max-w-2xl mx-auto px-4 sm:px-8 py-14">
            <StorefrontSectionHeading
              title="Track Your Order or Appointment"
              subtitle="Enter your Order Reference (e.g. ORD-101) or Appointment Code (e.g. APT-7K4M92) to view live status, reschedule, or print your receipt."
              styleVariant="clean-centered"
              theme={config.theme}
            />
            <form
              onSubmit={handleLookupOrder}
              className={`p-6 sm:p-8 border ${cardRadius} shadow-sm space-y-4`}
              style={{
                backgroundColor: palette.cardSurfaceBg,
                borderColor: palette.borderSubtle,
              }}
            >
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={trackCodeInput}
                  onChange={(e) =>
                    setTrackCodeInput(e.target.value.toUpperCase())
                  }
                  placeholder="Enter ORD-... or APT-... code"
                  className="flex-1 px-4 py-3 text-sm font-mono font-bold rounded-xl border bg-transparent focus:outline-none"
                  style={{
                    borderColor: palette.borderSubtle,
                    color: palette.textPrimary,
                  }}
                />
                <StorefrontButton
                  type="submit"
                  theme={config.theme}
                  variant="solid"
                  size="lg"
                  disabled={trackLoading}
                >
                  {trackLoading ? "Searching..." : "Track Status →"}
                </StorefrontButton>
              </div>
              {trackError && (
                <p className="text-xs font-semibold text-red-500">
                  {trackError}
                </p>
              )}
            </form>

            {trackedAppointmentCode && (
              <div className="mt-6">
                <PublicAppointmentStatusCard
                  bookingCode={trackedAppointmentCode}
                  apiBaseUrl={apiBaseUrl}
                  theme={config.theme}
                />
              </div>
            )}

            {trackedReceipt && (
              <div
                className={`mt-6 p-6 sm:p-8 border ${cardRadius} shadow-lg space-y-6`}
                style={{
                  backgroundColor: palette.cardSurfaceBg,
                  borderColor: palette.borderSubtle,
                }}
              >
                <div
                  className="flex flex-wrap items-center justify-between gap-3 border-b pb-4"
                  style={{ borderColor: palette.borderSubtle }}
                >
                  <div>
                    <span
                      className="text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: palette.textMuted }}
                    >
                      Official Order Receipt &amp; Live Tracker
                    </span>
                    <h3 className="text-2xl font-black mt-0.5">
                      #{trackedReceipt.shortCode}
                    </h3>
                    <p
                      className="text-xs mt-0.5"
                      style={{ color: palette.textMuted }}
                    >
                      Placed{" "}
                      {new Date(trackedReceipt.createdAt).toLocaleString()} ·{" "}
                      {vendor.businessName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                        trackedReceipt.isPaid
                          ? "bg-emerald-500/15 text-emerald-700"
                          : "bg-amber-500/15 text-amber-700"
                      }`}
                    >
                      {trackedReceipt.status.replace(/_/g, " ")}
                    </span>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer hover:opacity-80"
                      style={{
                        borderColor: palette.borderSubtle,
                        color: palette.textPrimary,
                      }}
                    >
                      🖨️ Print Receipt
                    </button>
                  </div>
                </div>

                {/* 4-Step Live Order Fulfillment Timeline */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  {[
                    {
                      step: "1. Reserved",
                      done: true,
                      sub: "Stock Locked",
                    },
                    {
                      step: "2. Payment",
                      done: trackedReceipt.isPaid,
                      sub: trackedReceipt.isPaid
                        ? "Verified"
                        : "Awaiting Transfer",
                    },
                    {
                      step: "3. Dispatched",
                      done:
                        trackedReceipt.status === "OUT_FOR_DELIVERY" ||
                        trackedReceipt.status === "FULFILLED",
                      sub: trackedReceipt.dispatchedAt
                        ? "With Courier"
                        : "Preparing",
                    },
                    {
                      step: "4. Delivered",
                      done: trackedReceipt.status === "FULFILLED",
                      sub:
                        trackedReceipt.status === "FULFILLED"
                          ? "Completed"
                          : "Doorway Drop-off",
                    },
                  ].map((m, i) => (
                    <div
                      key={i}
                      className="p-3 rounded-xl border"
                      style={{
                        borderColor: m.done
                          ? config.theme.accentColor
                          : palette.borderSubtle,
                        backgroundColor: m.done
                          ? `${config.theme.accentColor}12`
                          : palette.sectionAltBg,
                      }}
                    >
                      <div className="font-extrabold flex items-center justify-between">
                        <span>{m.step}</span>
                        <span>{m.done ? "✓" : "○"}</span>
                      </div>
                      <div
                        className="text-[11px] mt-0.5"
                        style={{ color: palette.textMuted }}
                      >
                        {m.sub}
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs p-4 rounded-xl border"
                  style={{
                    borderColor: palette.borderSubtle,
                    backgroundColor: palette.sectionAltBg,
                  }}
                >
                  <div>
                    <p style={{ color: palette.textMuted }}>Customer</p>
                    <p className="font-bold text-sm">
                      {trackedReceipt.customerName}
                    </p>
                    <p
                      className="font-mono text-[11px]"
                      style={{ color: palette.textSecondary }}
                    >
                      {trackedReceipt.customerPhone}
                    </p>
                  </div>
                  <div>
                    <p style={{ color: palette.textMuted }}>
                      Delivery Destination
                    </p>
                    <p className="font-bold">
                      {trackedReceipt.deliveryAddress ||
                        trackedReceipt.shippingZoneName}
                    </p>
                    <p
                      className="text-[11px]"
                      style={{ color: palette.textSecondary }}
                    >
                      Zone: {trackedReceipt.shippingZoneName}
                    </p>
                  </div>
                  <div>
                    <p style={{ color: palette.textMuted }}>Total Amount</p>
                    <p
                      className="font-black text-base"
                      style={{ color: config.theme.accentColor }}
                    >
                      {trackedReceipt.totalAmountFormatted}
                    </p>
                    <p
                      className="text-[11px]"
                      style={{ color: palette.textSecondary }}
                    >
                      Subtotal: {trackedReceipt.subtotalFormatted} · Shipping:{" "}
                      {trackedReceipt.shippingFeeFormatted}
                    </p>
                  </div>
                  <div>
                    <p style={{ color: palette.textMuted }}>
                      Payment Verification Stamp
                    </p>
                    <p className="font-bold text-emerald-600">
                      {trackedReceipt.paymentStamp}
                    </p>
                    {!trackedReceipt.isPaid && trackedReceipt.accountNumber && (
                      <p className="font-mono text-[11px] mt-0.5">
                        Transfer to:{" "}
                        <strong>{trackedReceipt.accountNumber}</strong> (
                        {trackedReceipt.bankName})
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ===================================================================
            PAGE B2: BOOKING / SCHEDULING (`book`)
           =================================================================== */}
        {activePage === "book" && (
          <StorefrontSchedulerSection
            vendor={vendor}
            config={config}
            products={products}
            initialServiceId={activeBookingServiceId}
            apiBaseUrl={apiBaseUrl}
            isStudioMode={isStudioMode}
            onOpenProduct={handleOpenProduct}
            onBrowseCatalog={() => setActivePage("shop")}
          />
        )}

        {/* ===================================================================
            PAGE C: ABOUT / BRAND STORY & DELIVERY ZONES (`about` — Growth/Pro)
           =================================================================== */}
        {activePage === "about" && config.mode === "FULL_WEBSITE" && (
          <div>
            <StudioWrapper id="brand-story" label="Edit Brand Story">
              <StorefrontPromoDealSection
                variant="split-story-stats"
                theme={config.theme}
                copy={config.copy}
                discounts={discounts}
                products={products}
                onShopDeal={() => setActivePage("shop")}
              />
            </StudioWrapper>

            <StudioWrapper id="trust-strip" label="Edit Trust Strip">
              <StorefrontTrustStripSection
                variant="3-col-feature-cards"
                theme={config.theme}
                headingStyle={config.sectionHeadingStyle}
                isVerified={isVerified}
                cacNumber={vendor.cacNumber}
                shippingZones={shippingZones}
                reservationTtlMinutes={vendor.reservationTtlMinutes}
              />
            </StudioWrapper>

            <section className="max-w-4xl mx-auto px-4 sm:px-8 py-12">
              <StorefrontSectionHeading
                title="Delivery Zones & Shipping Rates"
                subtitle={`Dispatched directly from ${vendor.baseCity || "Ikeja"}, ${vendor.baseState || "Lagos"}`}
                styleVariant={config.sectionHeadingStyle}
                theme={config.theme}
              />
              <div
                className={`overflow-hidden border ${cardRadius}`}
                style={{
                  backgroundColor: palette.cardSurfaceBg,
                  borderColor: palette.borderSubtle,
                }}
              >
                {shippingZones.map((zone, idx) => (
                  <div
                    key={zone.id}
                    className={`px-6 py-4 flex items-center justify-between text-xs sm:text-sm ${
                      idx > 0 ? "border-t" : ""
                    }`}
                    style={{ borderColor: palette.borderSubtle }}
                  >
                    <div className="font-semibold">{zone.name}</div>
                    <div
                      className="font-bold"
                      style={{ color: config.theme.accentColor }}
                    >
                      {zone.feeFormatted}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <StudioWrapper id="testimonials" label="Edit Testimonials">
              <StorefrontTestimonialsSection
                variant={
                  config.testimonialsVariant === "none"
                    ? "numbered-3col"
                    : config.testimonialsVariant
                }
                theme={config.theme}
                headingStyle={config.sectionHeadingStyle}
                businessName={vendor.businessName}
              />
            </StudioWrapper>
          </div>
        )}

        {/* ===================================================================
            PAGE D: LOOKBOOK & COLLECTIONS (`collections` — Growth/Pro)
           =================================================================== */}
        {activePage === "collections" && config.mode === "FULL_WEBSITE" && (
          <div>
            <StudioWrapper id="category-bento" label="Edit Category Bento">
              <StorefrontCategoryBentoSection
                variant={config.categoryBentoVariant}
                headingStyle={config.sectionHeadingStyle}
                theme={config.theme}
                products={products}
                onSelectCategory={handleCategoryJump}
              />
            </StudioWrapper>

            <StudioWrapper id="catalog" label="Edit Catalog & Product Cards">
              <StorefrontCatalogSection
                title={config.copy.lookbookHeadline || "Seasonal Lookbook Edit"}
                subtitle={
                  config.copy.lookbookSubtitle ||
                  "Tap any piece to inspect options or reserve immediately"
                }
                products={products}
                categories={categories}
                filterLayout="centered-category-tabs"
                productCardVariant={config.productCardVariant}
                headingStyle={config.sectionHeadingStyle}
                theme={config.theme}
                defaultColumns={config.gridColumns}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onAddToCart={handleQuickAddProduct}
                onBuyNow={handleBuyNowProduct}
                onQuickView={handleOpenProduct}
              />
            </StudioWrapper>
          </div>
        )}

        {/* ===================================================================
            PAGE E: SHOP / CATALOG STOREFRONT (`shop` or STOREFRONT_ONLY mode)
           =================================================================== */}
        {activePage === "shop" && (
          <div>
            <StudioWrapper id="shop-banner" label="Edit Shop Banner">
              <StorefrontShopBannerSection
                businessName={vendor.businessName}
                variant={config.shopBannerVariant}
                theme={config.theme}
                copy={config.copy}
                products={products}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onSelectProduct={handleOpenProduct}
                onExploreCatalog={() => {
                  const el = document.getElementById(
                    "storefront-catalog-anchor",
                  );
                  el?.scrollIntoView({ behavior: "smooth" });
                }}
              />
            </StudioWrapper>

            {config.visibility.showTrustStrip && (
              <StudioWrapper id="trust-strip" label="Edit Trust Strip">
                <StorefrontTrustStripSection
                  variant={config.trustStripVariant}
                  theme={config.theme}
                  headingStyle={config.sectionHeadingStyle}
                  isVerified={isVerified}
                  cacNumber={vendor.cacNumber}
                  shippingZones={shippingZones}
                  reservationTtlMinutes={vendor.reservationTtlMinutes}
                />
              </StudioWrapper>
            )}

            <StudioWrapper id="catalog" label="Edit Filters & Product Cards">
              <div id="storefront-catalog-anchor">
                <StorefrontCatalogSection
                  products={products}
                  categories={categories}
                  filterLayout={config.filterLayoutVariant}
                  productCardVariant={config.productCardVariant}
                  headingStyle={config.sectionHeadingStyle}
                  theme={config.theme}
                  defaultColumns={config.gridColumns}
                  selectedCategory={selectedCategory}
                  onSelectCategory={setSelectedCategory}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  showRecommendationsRow={
                    config.visibility.showFeaturedCarousel
                  }
                  onAddToCart={handleQuickAddProduct}
                  onBuyNow={handleBuyNowProduct}
                  onQuickView={handleOpenProduct}
                />
              </div>
            </StudioWrapper>

            {config.visibility.showBlogUpdates && (
              <StudioWrapper id="blog-updates" label="Edit Tips & Updates">
                <StorefrontBlogUpdatesSection
                  theme={config.theme}
                  vendor={vendor}
                  onActionCta={() => handleOpenBooking()}
                />
              </StudioWrapper>
            )}

            {config.visibility.showSocialNewsletter && (
              <StudioWrapper id="newsletter" label="Edit Social & Newsletter">
                <StorefrontSocialNewsletterSection
                  variant={config.socialNewsletterVariant}
                  theme={config.theme}
                  copy={config.copy}
                  businessName={vendor.businessName}
                  instagramHandle={vendor.instagramHandle}
                  products={products}
                  onSelectProduct={handleOpenProduct}
                  onSubscribe={(email) => {
                    if (email === "booking-cta") {
                      setActivePage("book");
                      return;
                    }
                    return handleNewsletterSubscribe(email, "STOREFRONT");
                  }}
                />
              </StudioWrapper>
            )}
          </div>
        )}

        {/* ===================================================================
            PAGE F: FULL BRAND WEBSITE HOMEPAGE (`home` — Growth & Pro Mode)
           =================================================================== */}
        {activePage === "home" && config.mode === "FULL_WEBSITE" && (
          <div>
            <StudioWrapper id="hero" label="Edit Brand Hero">
              <StorefrontHeroSection
                businessName={vendor.businessName}
                variant={config.heroVariant}
                theme={config.theme}
                copy={config.copy}
                featuredProduct={products[0]}
                secondaryProduct={products[1]}
                totalProductsCount={products.length}
                onPrimaryCta={() =>
                  setActivePage(
                    config.heroVariant === "clinical-care-split" ||
                      config.heroVariant === "medicare-portrait-stats"
                      ? "book"
                      : "shop",
                  )
                }
                onSecondaryCta={() =>
                  setActivePage(
                    config.heroVariant === "clinical-care-split" ||
                      config.heroVariant === "medicare-portrait-stats"
                      ? "about"
                      : "collections",
                  )
                }
                onSelectProduct={handleOpenProduct}
              />
            </StudioWrapper>

            {config.visibility.showPartnerLogos && (
              <StudioWrapper id="partner-logos" label="Edit Partner Logos">
                <StorefrontPartnerLogosSection
                  theme={config.theme}
                  vendor={vendor}
                  shippingZones={shippingZones}
                />
              </StudioWrapper>
            )}

            {config.visibility.showTrustStrip && (
              <StudioWrapper id="trust-strip" label="Edit Trust Strip">
                <StorefrontTrustStripSection
                  variant={config.trustStripVariant}
                  theme={config.theme}
                  headingStyle={config.sectionHeadingStyle}
                  isVerified={isVerified}
                  cacNumber={vendor.cacNumber}
                  shippingZones={shippingZones}
                  reservationTtlMinutes={vendor.reservationTtlMinutes}
                />
              </StudioWrapper>
            )}

            {config.visibility.showServicesGrid && (
              <StudioWrapper id="services-grid" label="Edit Services Grid">
                <StorefrontServicesShowcaseSection
                  variant={config.servicesShowcaseVariant ?? "grid-8-cards"}
                  theme={config.theme}
                  vendor={vendor}
                  liveServices={liveServices}
                  products={products}
                  onBookService={handleOpenBooking}
                  onOpenProduct={handleOpenProduct}
                />
              </StudioWrapper>
            )}

            {config.visibility.showHowItWorks && (
              <StudioWrapper id="how-it-works" label="Edit How It Works">
                <StorefrontHowItWorksSection
                  theme={config.theme}
                  businessName={vendor.businessName}
                  onGetStarted={() => handleOpenBooking()}
                />
              </StudioWrapper>
            )}

            {config.visibility.showWhyChooseUs && (
              <StudioWrapper id="why-choose-us" label="Edit Why Choose Us">
                <StorefrontWhyChooseUsSection
                  variant={config.whyChooseUsVariant ?? "teal-4-cards"}
                  theme={config.theme}
                  copy={config.copy}
                  vendor={vendor}
                  shippingZones={shippingZones}
                  liveServicesCount={liveServices.length}
                  onCtaClick={() => handleOpenBooking()}
                />
              </StudioWrapper>
            )}

            {config.visibility.showTeamSpecialists && (
              <StudioWrapper
                id="team-specialists"
                label="Edit Specialists & Team"
              >
                <StorefrontTeamSpecialistsSection
                  variant={
                    config.teamSpecialistsVariant ?? "4-col-bookable-cards"
                  }
                  theme={config.theme}
                  vendor={vendor}
                  liveServices={liveServices}
                  products={products}
                  onBookNow={handleOpenBooking}
                />
              </StudioWrapper>
            )}

            {config.visibility.showPricingPackages && (
              <StudioWrapper
                id="pricing-packages"
                label="Edit Service Packages"
              >
                <StorefrontPricingPackagesSection
                  theme={config.theme}
                  vendor={vendor}
                  liveServices={liveServices}
                  products={products}
                  onSelectPlan={handleOpenBooking}
                  onOpenProduct={handleOpenProduct}
                />
              </StudioWrapper>
            )}

            {config.visibility.showCategoryBento && (
              <StudioWrapper id="category-bento" label="Edit Category Bento">
                <StorefrontCategoryBentoSection
                  variant={config.categoryBentoVariant}
                  headingStyle={config.sectionHeadingStyle}
                  theme={config.theme}
                  products={products}
                  onSelectCategory={handleCategoryJump}
                />
              </StudioWrapper>
            )}

            {config.visibility.showFeaturedCarousel && products.length > 0 && (
              <StudioWrapper
                id="featured-products"
                label="Edit Featured Products"
              >
                <section className="max-w-7xl mx-auto px-3.5 @sm:px-6 @lg:px-8 py-8 @sm:py-12">
                  <StorefrontSectionHeading
                    title="Our Featured Products"
                    subtitle="Curated best-sellers available for immediate dispatch"
                    styleVariant={config.sectionHeadingStyle}
                    theme={config.theme}
                    actionLabel="View All"
                    onAction={() => setActivePage("shop")}
                  />
                  <div
                    className={`grid ${
                      config.gridColumns === 3
                        ? "grid-cols-2 @md:grid-cols-3"
                        : "grid-cols-2 @md:grid-cols-3 @xl:grid-cols-4"
                    } gap-3.5 @sm:gap-6`}
                  >
                    {products.slice(0, config.gridColumns).map((p, idx) => (
                      <StorefrontProductCard
                        key={`feat-${p.id}`}
                        product={p}
                        index={idx}
                        variant={config.productCardVariant}
                        theme={config.theme}
                        onAddToCart={handleQuickAddProduct}
                        onBuyNow={handleBuyNowProduct}
                        onQuickView={handleOpenProduct}
                      />
                    ))}
                  </div>
                </section>
              </StudioWrapper>
            )}

            {config.visibility.showPromoDeal && (
              <StudioWrapper id="promo-deal" label="Edit Promo & Countdown">
                <StorefrontPromoDealSection
                  variant={config.promoDealVariant}
                  theme={config.theme}
                  copy={config.copy}
                  discounts={discounts}
                  products={products}
                  onShopDeal={() => setActivePage("shop")}
                />
              </StudioWrapper>
            )}

            <StudioWrapper id="catalog" label="Edit Catalog & Product Cards">
              <StorefrontCatalogSection
                title="Shop Collection"
                subtitle="Filter by category, size, color, or price"
                products={products}
                filterLayout={config.filterLayoutVariant}
                productCardVariant={config.productCardVariant}
                headingStyle={config.sectionHeadingStyle}
                theme={config.theme}
                defaultColumns={config.gridColumns}
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onAddToCart={handleQuickAddProduct}
                onBuyNow={handleBuyNowProduct}
                onQuickView={handleOpenProduct}
              />
            </StudioWrapper>

            {config.visibility.showBrandStory &&
              config.promoDealVariant !== "split-story-stats" && (
                <StudioWrapper id="brand-story" label="Edit Brand Story">
                  <StorefrontPromoDealSection
                    variant="split-story-stats"
                    theme={config.theme}
                    copy={config.copy}
                    discounts={discounts}
                    products={products}
                    onShopDeal={() => setActivePage("about")}
                  />
                </StudioWrapper>
              )}

            {config.visibility.showTestimonials && (
              <StudioWrapper id="testimonials" label="Edit Testimonials">
                <StorefrontTestimonialsSection
                  variant={config.testimonialsVariant}
                  theme={config.theme}
                  headingStyle={config.sectionHeadingStyle}
                  businessName={vendor.businessName}
                />
              </StudioWrapper>
            )}

            {config.visibility.showBlogUpdates && (
              <StudioWrapper id="blog-updates" label="Edit Tips & Updates">
                <StorefrontBlogUpdatesSection
                  theme={config.theme}
                  vendor={vendor}
                  onActionCta={() => handleOpenBooking()}
                />
              </StudioWrapper>
            )}

            {config.visibility.showSocialNewsletter && (
              <StudioWrapper id="newsletter" label="Edit Social & Newsletter">
                <StorefrontSocialNewsletterSection
                  variant={config.socialNewsletterVariant}
                  theme={config.theme}
                  copy={config.copy}
                  businessName={vendor.businessName}
                  instagramHandle={vendor.instagramHandle}
                  products={products}
                  onSelectProduct={handleOpenProduct}
                  onSubscribe={(email) => {
                    if (email === "booking-cta") {
                      setActivePage("book");
                      return;
                    }
                    return handleNewsletterSubscribe(email, "STOREFRONT");
                  }}
                />
              </StudioWrapper>
            )}
          </div>
        )}
      </main>

      {/* 3. FOOTER SECTION */}
      <StudioWrapper id="footer" label="Edit Footer">
        <StorefrontFooterSection
          variant={config.footerVariant}
          theme={config.theme}
          businessName={vendor.businessName}
          instagramHandle={vendor.instagramHandle}
          baseCity={vendor.baseCity}
          baseState={vendor.baseState}
          customDomain={config.customDomain}
          policiesAndPixels={config.policiesAndPixels}
          products={products}
          onSelectPage={setActivePage}
          onSelectProduct={handleOpenProduct}
        />
      </StudioWrapper>

      {/* 4. PRODUCT QUICK-VIEW MODAL */}
      <StorefrontProductQuickViewModal
        product={quickViewProduct}
        theme={config.theme}
        businessName={vendor.businessName}
        vendorSlug={vendor.slug}
        vendorRole={vendor.role}
        subscriptionPlanId={vendor.subscriptionPlanId}
        apiBaseUrl={apiBaseUrl}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={(item) => {
          handleAddItemToCart(item);
          setCartOpen(true);
        }}
        onBuyNow={(item) => {
          handleAddItemToCart(item);
          setCartOpen(false);
          setActivePage("checkout");
        }}
      />

      {/* 5. SLIDE-OVER SHOPPING BAG DRAWER */}
      <StorefrontShoppingBagDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onUpdateQuantity={handleUpdateCartQty}
        onRemoveItem={handleRemoveCartItem}
        onProceedToCheckout={() => setActivePage("checkout")}
        theme={config.theme}
        businessName={vendor.businessName}
      />

      {/* 6. FLEXIBLE MARKETING IMAGE + TEXT WELCOME POPUP */}
      {showWelcomePopup && marketing?.welcomePopup?.enabled && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setShowWelcomePopup(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`relative w-full ${
              marketing.welcomePopup.layout === "IMAGE_LEFT" &&
              marketing.welcomePopup.imageUrl
                ? "max-w-2xl grid grid-cols-1 sm:grid-cols-12"
                : "max-w-md"
            } ${cardRadius} overflow-hidden shadow-2xl border`}
            style={{
              backgroundColor: palette.cardSurfaceBg,
              borderColor: palette.borderSubtle,
              color: palette.textPrimary,
            }}
          >
            <button
              type="button"
              onClick={() => setShowWelcomePopup(false)}
              className="absolute top-3.5 right-3.5 z-10 w-8 h-8 rounded-full bg-black/25 hover:bg-black/40 text-white flex items-center justify-center text-xs font-bold cursor-pointer"
            >
              ✕
            </button>
            {marketing.welcomePopup.layout !== "TEXT_ONLY" &&
              marketing.welcomePopup.imageUrl && (
                <div
                  className={
                    marketing.welcomePopup.layout === "IMAGE_LEFT"
                      ? "sm:col-span-5 h-48 sm:h-auto"
                      : "w-full h-48"
                  }
                >
                  <img
                    src={marketing.welcomePopup.imageUrl}
                    alt={marketing.welcomePopup.headline || vendor.businessName}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            <div
              className={`p-6 sm:p-7 space-y-4 ${
                marketing.welcomePopup.layout === "IMAGE_LEFT" &&
                marketing.welcomePopup.imageUrl
                  ? "sm:col-span-7"
                  : ""
              }`}
            >
              {popupSubmitted ? (
                <div className="text-center space-y-3 py-3">
                  <div className="text-3xl">🎉</div>
                  <h3 className="text-lg font-black">
                    Welcome to {vendor.businessName}!
                  </h3>
                  {marketing.welcomePopup.discountCode ? (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                      <div className="text-[10px] font-bold uppercase">
                        Use this code at checkout
                      </div>
                      <div className="text-xl font-mono font-black tracking-widest mt-0.5">
                        {marketing.welcomePopup.discountCode}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs opacity-75">
                      You are now subscribed to our exclusive offers!
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowWelcomePopup(false)}
                    className="w-full py-2.5 rounded-xl font-bold text-xs text-white cursor-pointer"
                    style={{
                      backgroundColor:
                        marketing.welcomePopup.buttonColor ||
                        config.theme.accentColor,
                    }}
                  >
                    Start Shopping →
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setPopupError("");
                    try {
                      await handleNewsletterSubscribe(
                        popupEmail,
                        "POPUP",
                        popupPhone || undefined,
                      );
                      setPopupSubmitted(true);
                    } catch (err) {
                      setPopupError(
                        err instanceof Error
                          ? err.message
                          : "Enter a valid email or WhatsApp number.",
                      );
                    }
                  }}
                  noValidate
                  className="space-y-3"
                >
                  <div className="text-[10px] font-bold uppercase tracking-wider opacity-70">
                    {marketing.welcomePopup.badgeText ||
                      "Exclusive Store Offer"}
                  </div>
                  <h3 className="text-xl font-black leading-tight">
                    {marketing.welcomePopup.headline ||
                      "Unlock Your Welcome Offer"}
                  </h3>
                  <p className="text-xs leading-relaxed opacity-75">
                    {marketing.welcomePopup.subtitle}
                  </p>
                  {popupError && (
                    <div className="text-xs font-bold text-rose-600">
                      {popupError}
                    </div>
                  )}
                  <input
                    type="text"
                    required
                    placeholder="Your Email or WhatsApp *"
                    value={popupEmail}
                    onChange={(e) => setPopupEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border bg-transparent"
                    style={{ borderColor: palette.borderSubtle }}
                  />
                  {marketing.welcomePopup.collectWhatsApp && (
                    <input
                      type="tel"
                      placeholder="WhatsApp Number (Optional)"
                      value={popupPhone}
                      onChange={(e) => setPopupPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl border bg-transparent"
                      style={{ borderColor: palette.borderSubtle }}
                    />
                  )}
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl font-extrabold text-xs text-white cursor-pointer"
                    style={{
                      backgroundColor:
                        marketing.welcomePopup.buttonColor ||
                        config.theme.accentColor,
                    }}
                  >
                    {marketing.welcomePopup.ctaLabel || "Unlock Offer →"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
