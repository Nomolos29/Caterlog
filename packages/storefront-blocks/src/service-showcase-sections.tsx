"use client";

import React, { useMemo, useState } from "react";
import type {
  StorefrontProduct,
  StorefrontShippingZone,
  StorefrontVendorSummary,
} from "./types";
import type { PublicSchedulerService } from "./scheduler-section";
import {
  resolveHeadingFontStyle,
  resolveRadiusClass,
  resolveSurfacePalette,
  type ServicesShowcaseVariantId,
  type StorefrontCopyConfig,
  type StorefrontThemeTokens,
  type TeamSpecialistsVariantId,
  type WhyChooseUsVariantId,
} from "./presets";
import { resolveStorefrontImageUrl, StorefrontButton } from "./primitives";

function formatServiceLocation(loc?: string): string {
  if (loc === "ONLINE") return "Online / Video";
  if (loc === "HOME_VISIT") return "Home / On-Site";
  return "In-Studio";
}

// ============================================================================
// 1. PARTNER / TRUST LOGOS STRIP (Adapts to Vendor Verification & Logistics)
// ============================================================================

export interface StorefrontPartnerLogosProps {
  theme: StorefrontThemeTokens;
  vendor?: StorefrontVendorSummary;
  shippingZones?: StorefrontShippingZone[];
  label?: string;
  partners?: string[];
}

export function StorefrontPartnerLogosSection({
  theme,
  vendor,
  shippingZones = [],
  label = "Trusted Infrastructure",
  partners,
}: StorefrontPartnerLogosProps) {
  const palette = resolveSurfacePalette(theme.surfaceMode);

  const items = useMemo(() => {
    if (partners && partners.length > 0) return partners;
    const list = ["Monnify Escrow"];
    if (vendor?.verificationStatus === "VERIFIED") {
      list.push(vendor.cacNumber ? `CAC ${vendor.cacNumber}` : "CAC Verified");
    } else {
      list.push("Verified Storefront");
    }
    list.push("Shipbubble Logistics");
    if (shippingZones.length > 0) {
      list.push(`${shippingZones.length} Delivery Zones`);
    }
    if (vendor?.baseCity) {
      list.push(`${vendor.baseCity} Hub`);
    } else {
      list.push("Instant Checkout");
    }
    return list;
  }, [partners, shippingZones.length, vendor]);

  return (
    <section
      className="py-7 border-y"
      style={{
        backgroundColor: palette.pageBg,
        borderColor: palette.borderSubtle,
      }}
    >
      <div className="max-w-7xl mx-auto px-4 @lg:px-8 flex flex-wrap items-center justify-center @md:justify-between gap-6">
        <span
          className="text-xs font-bold uppercase tracking-[0.16em]"
          style={{ color: palette.textMuted }}
        >
          {label}
        </span>
        <div className="flex flex-wrap items-center justify-center gap-6 @md:gap-10">
          {items.map((partner) => (
            <span
              key={partner}
              className="text-sm @md:text-base font-black tracking-tight opacity-60 hover:opacity-100 transition-opacity select-none"
              style={{ color: palette.textPrimary }}
            >
              {partner}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 2. LIVE ADAPTIVE SERVICES SHOWCASE GRID (Anti 4x2 & MediCare+ 4+2 Bento)
//    Pulls real bookable services from `/scheduler`, filters by category,
//    and pre-selects the clicked service directly on `/book`!
// ============================================================================

export interface StorefrontServicesShowcaseProps {
  variant: ServicesShowcaseVariantId;
  theme: StorefrontThemeTokens;
  vendor: StorefrontVendorSummary;
  liveServices?: PublicSchedulerService[];
  products?: StorefrontProduct[];
  onBookService: (serviceId?: string) => void;
  onOpenProduct?: (product: StorefrontProduct) => void;
}

export function StorefrontServicesShowcaseSection({
  variant,
  theme,
  vendor,
  liveServices = [],
  products = [],
  onBookService,
  onOpenProduct,
}: StorefrontServicesShowcaseProps) {
  const palette = resolveSurfacePalette(theme.surfaceMode);
  const headingFont = resolveHeadingFontStyle(theme.fontPairing);
  const cardRadius = resolveRadiusClass(theme.borderRadius, "card");
  const accent = theme.accentColor;

  const [selectedCategory, setSelectedCategory] = useState("ALL");

  const serviceCategories = useMemo(
    () =>
      Array.from(
        new Set(liveServices.map((s) => s.category).filter(Boolean)),
      ),
    [liveServices],
  );

  const visibleServices = useMemo(() => {
    if (selectedCategory === "ALL") return liveServices;
    return liveServices.filter((s) => s.category === selectedCategory);
  }, [liveServices, selectedCategory]);

  // Adaptive fallback items when merchant hasn't created Services yet:
  // Uses their real catalog products if present, otherwise tailored business capabilities
  const adaptiveCards = useMemo(() => {
    if (visibleServices.length > 0) {
      return visibleServices.slice(0, 8).map((svc) => ({
        id: svc.id,
        title: svc.name,
        desc:
          svc.description ||
          `${svc.durationMinutes}-minute ${formatServiceLocation(svc.locationType).toLowerCase()} session with instant slot confirmation.`,
        meta: `${svc.priceFormatted} · ${svc.durationMinutes}m${svc.requiresDeposit ? ` · ${svc.depositFormatted} deposit` : ""}`,
        badge: svc.category || formatServiceLocation(svc.locationType),
        imageUrl: resolveStorefrontImageUrl(svc.imageUrl),
        icon: svc.locationType === "ONLINE" ? "🎥" : svc.locationType === "HOME_VISIT" ? "🏠" : "✨",
        onClick: () => onBookService(svc.id),
      }));
    }

    if (products.length > 0 && onOpenProduct) {
      return products.slice(0, 8).map((prod) => ({
        id: prod.id,
        title: prod.name,
        desc:
          prod.description ||
          `Available from ${vendor.businessName} with instant checkout & nationwide delivery.`,
        meta: `${prod.basePriceFormatted} · ${prod.availableStock > 0 ? `${prod.availableStock} in stock` : "Pre-order"}`,
        badge: prod.category || "Featured",
        imageUrl: resolveStorefrontImageUrl(prod.primaryImageUrl),
        icon: "🛍️",
        onClick: () => onOpenProduct(prod),
      }));
    }

    return [
      {
        id: "cap-1",
        title: "One-on-One Consultation",
        desc: `Book a dedicated session with ${vendor.businessName} in-studio or online.`,
        meta: "Live Slot Booking",
        badge: "In-Studio / Online",
        imageUrl: "",
        icon: "🎥",
        onClick: () => onBookService(),
      },
      {
        id: "cap-2",
        title: "Express Same-Day Visit",
        desc: `Reserve priority time slots${vendor.baseCity ? ` in ${vendor.baseCity}` : ""} with zero waiting.`,
        meta: "Instant Confirmation",
        badge: "Priority",
        imageUrl: "",
        icon: "⏱️",
        onClick: () => onBookService(),
      },
      {
        id: "cap-3",
        title: "Home & On-Site Sessions",
        desc: "Request a mobile specialist or delivery visit straight to your address.",
        meta: "Flexible Location",
        badge: "On-Site",
        imageUrl: "",
        icon: "🏠",
        onClick: () => onBookService(),
      },
      {
        id: "cap-4",
        title: "Escrow-Protected Deposits",
        desc: "Lock your slot with transparent commitment fees and instant .ics invites.",
        meta: "Monnify Protected",
        badge: "Verified",
        imageUrl: "",
        icon: "🛡️",
        onClick: () => onBookService(),
      },
    ];
  }, [onBookService, onOpenProduct, products, vendor.baseCity, vendor.businessName, visibleServices]);

  const isBento = variant === "bento-4-plus-2";
  const topCards = isBento ? adaptiveCards.slice(0, 4) : adaptiveCards;
  const bottomWideCards = isBento ? adaptiveCards.slice(4, 6) : [];

  return (
    <section
      className="py-14 @lg:py-20"
      style={{ backgroundColor: palette.pageBg }}
    >
      <div className="max-w-7xl mx-auto px-4 @lg:px-8 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <p
            className="text-xs font-extrabold uppercase tracking-[0.18em]"
            style={{ color: accent }}
          >
            {liveServices.length > 0 ? "Bookable Services" : "What We Offer"}
          </p>
          <h2
            className="text-2xl @md:text-4xl font-black tracking-tight"
            style={{ ...headingFont, color: palette.textPrimary }}
          >
            {liveServices.length > 0
              ? `Tailored Sessions at ${vendor.businessName}`
              : `Comprehensive Solutions from ${vendor.businessName}`}
          </h2>
          <p
            className="text-xs @md:text-sm"
            style={{ color: palette.textSecondary }}
          >
            {liveServices.length > 0
              ? "Click any service below to view live availability and reserve your preferred time slot."
              : `Explore curated offerings and instant online scheduling with ${vendor.businessName}.`}
          </p>
        </div>

        {/* Interactive Category Filter Pills when vendor has categorized services */}
        {serviceCategories.length > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {["ALL", ...serviceCategories].map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className="px-3.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer transition-all"
                  style={{
                    borderColor: active ? accent : palette.borderSubtle,
                    backgroundColor: active ? accent : palette.cardSurfaceBg,
                    color: active ? "#ffffff" : palette.textSecondary,
                  }}
                >
                  {cat === "ALL" ? `All Services (${liveServices.length})` : cat}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-4 gap-4">
          {topCards.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              className={`${cardRadius} border overflow-hidden text-left flex flex-col justify-between transition-all hover:-translate-y-0.5 hover:shadow-md cursor-pointer`}
              style={{
                backgroundColor: palette.cardSurfaceBg,
                borderColor: palette.borderSubtle,
              }}
            >
              <div>
                {item.imageUrl ? (
                  <div className="aspect-[16/10] bg-gray-100 overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="px-5 pt-5">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center text-lg"
                      style={{ backgroundColor: `${accent}15`, color: accent }}
                    >
                      {item.icon}
                    </div>
                  </div>
                )}
                <div className="p-5 space-y-2">
                  <span
                    className="inline-block text-[10px] font-extrabold uppercase tracking-wider"
                    style={{ color: accent }}
                  >
                    {item.badge}
                  </span>
                  <h3
                    className="text-sm font-extrabold line-clamp-1"
                    style={{ color: palette.textPrimary }}
                  >
                    {item.title}
                  </h3>
                  <p
                    className="text-xs leading-relaxed line-clamp-2"
                    style={{ color: palette.textSecondary }}
                  >
                    {item.desc}
                  </p>
                </div>
              </div>
              <div
                className="px-5 py-3 border-t flex items-center justify-between text-[11px] font-bold"
                style={{
                  borderColor: palette.borderSubtle,
                  color: accent,
                }}
              >
                <span className="truncate">{item.meta}</span>
                <span className="shrink-0 ml-2">Book →</span>
              </div>
            </button>
          ))}
        </div>

        {bottomWideCards.length > 0 && (
          <div className="grid grid-cols-1 @md:grid-cols-2 gap-4 max-w-4xl mx-auto">
            {bottomWideCards.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className={`${cardRadius} border p-5 flex items-center gap-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md cursor-pointer`}
                style={{
                  backgroundColor: palette.cardSurfaceBg,
                  borderColor: palette.borderSubtle,
                }}
              >
                {item.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    loading="lazy"
                    decoding="async"
                    className="w-16 h-16 rounded-xl object-cover shrink-0"
                  />
                ) : (
                  <div
                    className="w-12 h-12 rounded-2xl shrink-0 flex items-center justify-center text-xl"
                    style={{ backgroundColor: `${accent}15`, color: accent }}
                  >
                    {item.icon}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3
                    className="text-sm font-extrabold truncate"
                    style={{ color: palette.textPrimary }}
                  >
                    {item.title}
                  </h3>
                  <p
                    className="text-xs mt-1 line-clamp-2"
                    style={{ color: palette.textSecondary }}
                  >
                    {item.desc}
                  </p>
                  <div
                    className="text-[11px] font-bold mt-1.5"
                    style={{ color: accent }}
                  >
                    {item.meta} →
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}

        <div className="text-center pt-2">
          <StorefrontButton
            theme={theme}
            variant="solid"
            size="md"
            onClick={() => onBookService()}
          >
            {liveServices.length > 0
              ? `View All ${liveServices.length} Services & Live Slots →`
              : "Schedule an Appointment →"}
          </StorefrontButton>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 3. HOW IT WORKS — 4-STEP HORIZONTAL PROCESS FLOW
// ============================================================================

export interface StorefrontHowItWorksProps {
  theme: StorefrontThemeTokens;
  businessName: string;
  onGetStarted: () => void;
}

export function StorefrontHowItWorksSection({
  theme,
  businessName,
  onGetStarted,
}: StorefrontHowItWorksProps) {
  const palette = resolveSurfacePalette(theme.surfaceMode);
  const headingFont = resolveHeadingFontStyle(theme.fontPairing);
  const accent = theme.accentColor;

  const steps = [
    {
      num: "01",
      icon: "✨",
      title: "Choose Your Service",
      desc: `Browse live offerings, transparent pricing, and durations from ${businessName}.`,
    },
    {
      num: "02",
      icon: "📅",
      title: "Pick Date & Open Slot",
      desc: "Select an available day on the live calendar and lock in your exact time.",
    },
    {
      num: "03",
      icon: "🛡️",
      title: "Instant Confirmation",
      desc: "Get your #APT booking code, escrow deposit receipt, and .ics calendar invite.",
    },
    {
      num: "04",
      icon: "💚",
      title: "Attend or Manage Online",
      desc: "Show up with zero wait time, or reschedule/cancel self-service via OTP.",
    },
  ];

  return (
    <section
      className="py-14 @lg:py-20"
      style={{ backgroundColor: palette.sectionAltBg }}
    >
      <div className="max-w-7xl mx-auto px-4 @lg:px-8 space-y-10">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <p
            className="text-xs font-extrabold uppercase tracking-[0.18em]"
            style={{ color: accent }}
          >
            How It Works
          </p>
          <h2
            className="text-2xl @md:text-4xl font-black tracking-tight"
            style={{ ...headingFont, color: palette.textPrimary }}
          >
            Book with {businessName} in 4 Easy Steps
          </h2>
        </div>

        <div className="grid grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-4 gap-6">
          {steps.map((step) => (
            <div
              key={step.num}
              className="flex flex-col items-center text-center space-y-3 px-2"
            >
              <div
                className="w-14 h-14 rounded-full flex items-center justify-center text-xl shadow-xs border"
                style={{
                  backgroundColor: palette.cardSurfaceBg,
                  borderColor: `${accent}30`,
                }}
              >
                {step.icon}
              </div>
              <span
                className="text-[11px] font-black font-mono"
                style={{ color: accent }}
              >
                {step.num}
              </span>
              <h3
                className="text-sm font-extrabold"
                style={{ color: palette.textPrimary }}
              >
                {step.title}
              </h3>
              <p
                className="text-xs leading-relaxed max-w-[230px]"
                style={{ color: palette.textSecondary }}
              >
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="text-center">
          <StorefrontButton
            theme={theme}
            variant="solid"
            size="md"
            onClick={onGetStarted}
          >
            Book Your Slot Now →
          </StorefrontButton>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 4. WHY CHOOSE US (Adapts to Vendor Verification, Delivery & Booking Facts +
//    Interactive Story Modal on Play Click)
// ============================================================================

export interface StorefrontWhyChooseUsProps {
  variant: WhyChooseUsVariantId;
  theme: StorefrontThemeTokens;
  copy: StorefrontCopyConfig;
  vendor: StorefrontVendorSummary;
  shippingZones?: StorefrontShippingZone[];
  liveServicesCount?: number;
  onCtaClick: () => void;
}

export function StorefrontWhyChooseUsSection({
  variant,
  theme,
  copy,
  vendor,
  shippingZones = [],
  liveServicesCount = 0,
  onCtaClick,
}: StorefrontWhyChooseUsProps) {
  const palette = resolveSurfacePalette(theme.surfaceMode);
  const headingFont = resolveHeadingFontStyle(theme.fontPairing);
  const cardRadius = resolveRadiusClass(theme.borderRadius, "card");
  const accent = theme.accentColor;
  const [showStoryModal, setShowStoryModal] = useState(false);

  const checklist = [
    vendor.verificationStatus === "VERIFIED"
      ? `CAC-verified merchant${vendor.cacNumber ? ` (${vendor.cacNumber})` : ""} with escrow protection`
      : "Protected payments & transparent upfront pricing",
    liveServicesCount > 0
      ? `${liveServicesCount} live bookable ${liveServicesCount === 1 ? "service" : "services"} with real-time slot capacity`
      : "Instant online scheduling & downloadable .ics calendar invites",
    shippingZones.length > 0
      ? `${shippingZones.length} active delivery ${shippingZones.length === 1 ? "zone" : "zones"}${vendor.baseCity ? ` from ${vendor.baseCity}` : ""}`
      : `Dedicated support${vendor.baseCity ? ` based in ${vendor.baseCity}` : ""} via WhatsApp & storefront`,
    `${vendor.reservationTtlMinutes || 30}-minute protected checkout & deposit hold window`,
  ];

  if (variant === "dark-video-split") {
    return (
      <section className="py-12 @lg:py-16" style={{ backgroundColor: palette.pageBg }}>
        <div className="max-w-7xl mx-auto px-4 @lg:px-8">
          <div
            className={`${cardRadius} overflow-hidden p-6 @md:p-10 @lg:p-12 grid @lg:grid-cols-12 gap-8 items-center text-white`}
            style={{ backgroundColor: accent }}
          >
            <div className="@lg:col-span-6 relative">
              <div
                className={`${cardRadius} overflow-hidden aspect-[16/10] bg-black/20 relative`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={
                    resolveStorefrontImageUrl(copy.storyImageUrl) ||
                    resolveStorefrontImageUrl(copy.heroImageUrl) ||
                    "https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=1100&q=80"
                  }
                  alt={vendor.businessName}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setShowStoryModal(true)}
                  aria-label="Open studio overview"
                  className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-white text-gray-900 shadow-xl flex items-center justify-center text-lg font-black cursor-pointer hover:scale-105 transition-transform"
                >
                  ▶
                </button>
              </div>
            </div>

            <div className="@lg:col-span-6 space-y-5">
              <span className="inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/15 text-white">
                Why Choose {vendor.businessName}
              </span>
              <h2
                className="text-2xl @md:text-4xl font-black leading-tight"
                style={headingFont}
              >
                {copy.storyHeadline || `Why Trust ${vendor.businessName}?`}
              </h2>
              <p className="text-xs @md:text-sm text-white/85 leading-relaxed">
                {copy.storyDescription}
              </p>
              <ul className="space-y-2 text-xs @md:text-sm">
                {checklist.map((line) => (
                  <li key={line} className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[11px] font-bold shrink-0">
                      ✓
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onCtaClick}
                  className="px-5 py-2.5 rounded-xl bg-white text-gray-900 text-xs font-extrabold cursor-pointer hover:opacity-90 transition-opacity"
                >
                  Book a Session →
                </button>
                <button
                  type="button"
                  onClick={() => setShowStoryModal(true)}
                  className="px-4 py-2.5 rounded-xl border border-white/35 text-white text-xs font-bold cursor-pointer hover:bg-white/10"
                >
                  Studio Highlights
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Studio Highlights Modal */}
        {showStoryModal && (
          <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={() => setShowStoryModal(false)}
          >
            <div
              className="bg-white text-gray-900 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span
                    className="text-[10px] font-extrabold uppercase tracking-wider"
                    style={{ color: accent }}
                  >
                    About {vendor.businessName}
                  </span>
                  <h3 className="text-lg font-black mt-0.5">
                    {copy.storyHeadline || `Welcome to ${vendor.businessName}`}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowStoryModal(false)}
                  className="w-8 h-8 rounded-full bg-gray-100 text-gray-600 text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">
                {copy.storyDescription}
              </p>
              <ul className="space-y-2 text-xs text-gray-700 bg-gray-50 p-4 rounded-xl border border-gray-100">
                {checklist.map((line) => (
                  <li key={line} className="flex items-center gap-2">
                    <span style={{ color: accent }} className="font-bold">
                      ✓
                    </span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowStoryModal(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowStoryModal(false);
                    onCtaClick();
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-extrabold text-white cursor-pointer"
                  style={{ backgroundColor: accent }}
                >
                  Book Appointment →
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    );
  }

  // Default: "teal-4-cards" (Anti Telehealth banner)
  const highlights = [
    {
      icon: "✓",
      title: vendor.verificationStatus === "VERIFIED" ? "CAC Verified" : "Trusted Quality",
      desc:
        vendor.verificationStatus === "VERIFIED"
          ? `Registered business${vendor.baseCity ? ` in ${vendor.baseCity}` : ""} with escrow-backed bookings.`
          : `Dedicated service & verified order fulfillment from ${vendor.businessName}.`,
    },
    {
      icon: "🔒",
      title: "Secure & Private",
      desc: "OTP-protected appointment management and private customer records.",
    },
    {
      icon: "⏱️",
      title: "Live Slot Availability",
      desc:
        liveServicesCount > 0
          ? `${liveServicesCount} bookable services updated in real time with calendar sync.`
          : "Real-time slot capacity with instant confirmation and .ics invites.",
    },
    {
      icon: "💳",
      title: "Transparent Pricing",
      desc: "Clear upfront pricing with optional protected commitment deposits.",
    },
  ];

  return (
    <section className="py-10 @lg:py-14" style={{ backgroundColor: palette.pageBg }}>
      <div className="max-w-7xl mx-auto px-4 @lg:px-8">
        <div
          className={`${cardRadius} p-6 @md:p-10 space-y-8 text-white`}
          style={{ backgroundColor: accent }}
        >
          <div className="text-center space-y-1.5">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/75">
              Why Choose {vendor.businessName}
            </p>
            <h2
              className="text-2xl @md:text-3xl font-black tracking-tight"
              style={headingFont}
            >
              {copy.storyHeadline || "Your Experience, Our Priority"}
            </h2>
          </div>

          <div className="grid grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-4 gap-4">
            {highlights.map((h) => (
              <div
                key={h.title}
                className={`${cardRadius} bg-white text-gray-900 p-5 space-y-2.5 shadow-sm`}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-lg font-bold"
                  style={{ backgroundColor: `${accent}15`, color: accent }}
                >
                  {h.icon}
                </div>
                <h3 className="text-sm font-extrabold">{h.title}</h3>
                <p className="text-xs text-gray-600 leading-relaxed">{h.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 5. TEAM / FEATURED SESSIONS SHOWCASE (Adapts to Real Services & Vendor)
// ============================================================================

export interface StorefrontTeamSpecialistsProps {
  variant: TeamSpecialistsVariantId;
  theme: StorefrontThemeTokens;
  vendor: StorefrontVendorSummary;
  liveServices?: PublicSchedulerService[];
  products?: StorefrontProduct[];
  onBookNow: (serviceId?: string) => void;
}

export function StorefrontTeamSpecialistsSection({
  variant,
  theme,
  vendor,
  liveServices = [],
  products = [],
  onBookNow,
}: StorefrontTeamSpecialistsProps) {
  const palette = resolveSurfacePalette(theme.surfaceMode);
  const headingFont = resolveHeadingFontStyle(theme.fontPairing);
  const cardRadius = resolveRadiusClass(theme.borderRadius, "card");
  const accent = theme.accentColor;

  const cards = useMemo(() => {
    if (liveServices.length > 0) {
      return liveServices.slice(0, 4).map((svc, idx) => ({
        id: svc.id,
        name: svc.name,
        role: `${svc.category || formatServiceLocation(svc.locationType)} · ${svc.durationMinutes}m`,
        meta: svc.requiresDeposit
          ? `${svc.priceFormatted} (${svc.depositFormatted} deposit)`
          : svc.priceFormatted,
        photo:
          resolveStorefrontImageUrl(svc.imageUrl) ||
          resolveStorefrontImageUrl(products[idx]?.primaryImageUrl) ||
          "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=600&q=80",
        serviceId: svc.id,
      }));
    }

    const locationLabel = vendor.baseCity
      ? `${vendor.baseCity}${vendor.baseState ? `, ${vendor.baseState}` : ""}`
      : "Verified Studio";

    return [
      {
        id: "team-1",
        name: `${vendor.businessName} Lead`,
        role: `Senior Specialist · ${locationLabel}`,
        meta: "★ 4.9 · Instant Booking",
        photo:
          resolveStorefrontImageUrl(products[0]?.primaryImageUrl) ||
          "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=600&q=80",
        serviceId: undefined,
      },
      {
        id: "team-2",
        name: "Consultation Desk",
        role: "Online & In-Studio Sessions",
        meta: "★ 4.9 · Fast Response",
        photo:
          resolveStorefrontImageUrl(products[1]?.primaryImageUrl) ||
          "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=600&q=80",
        serviceId: undefined,
      },
      {
        id: "team-3",
        name: "Client Care Team",
        role: "Follow-ups & Custom Requests",
        meta: "★ 4.8 · WhatsApp Concierge",
        photo:
          resolveStorefrontImageUrl(products[2]?.primaryImageUrl) ||
          "https://images.unsplash.com/photo-1594824476967-48c8b964273f?auto=format&fit=crop&w=600&q=80",
        serviceId: undefined,
      },
      {
        id: "team-4",
        name: "Fulfillment & Studio",
        role: "Protected Escrow & Dispatch",
        meta: "★ 4.9 · Verified Quality",
        photo:
          resolveStorefrontImageUrl(products[3]?.primaryImageUrl) ||
          "https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=600&q=80",
        serviceId: undefined,
      },
    ];
  }, [liveServices, products, vendor.baseCity, vendor.baseState, vendor.businessName]);

  if (variant === "split-clinic-spotlight") {
    const lead = cards[0]!;
    const second = cards[1] ?? lead;
    return (
      <section
        className="py-14 @lg:py-20"
        style={{ backgroundColor: palette.pageBg }}
      >
        <div className="max-w-7xl mx-auto px-4 @lg:px-8 grid @lg:grid-cols-12 gap-8 items-center">
          <div className="@lg:col-span-3">
            <div
              className={`${cardRadius} overflow-hidden aspect-[3/4] border shadow-sm`}
              style={{ borderColor: palette.borderSubtle }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={lead.photo}
                alt={lead.name}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="@lg:col-span-5 space-y-4">
            <span
              className="text-xs font-extrabold uppercase tracking-[0.16em]"
              style={{ color: accent }}
            >
              {liveServices.length > 0 ? "Signature Session" : "Meet Our Studio"}
            </span>
            <h2
              className="text-2xl @md:text-3xl font-black tracking-tight"
              style={{ ...headingFont, color: palette.textPrimary }}
            >
              {lead.name}
            </h2>
            <p
              className="text-xs @md:text-sm leading-relaxed"
              style={{ color: palette.textSecondary }}
            >
              At {vendor.businessName}, every appointment is tailored around
              your schedule with transparent pricing, real-time slot confirmation,
              and dedicated follow-up support.
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-3">
              <StorefrontButton
                theme={theme}
                variant="solid"
                size="md"
                onClick={() => onBookNow(lead.serviceId)}
              >
                Book Now →
              </StorefrontButton>
              {vendor.whatsappPhone && (
                <a
                  href={`https://wa.me/${vendor.whatsappPhone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(`Hi ${vendor.businessName}, I'd like to inquire about booking.`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2.5 rounded-xl border text-xs font-bold hover:opacity-80"
                  style={{
                    borderColor: palette.borderSubtle,
                    color: palette.textPrimary,
                  }}
                >
                  WhatsApp Concierge
                </a>
              )}
            </div>
          </div>

          <div className="@lg:col-span-4">
            <div
              className={`${cardRadius} overflow-hidden aspect-[4/5] border shadow-md`}
              style={{ borderColor: palette.borderSubtle }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={second.photo}
                alt={second.name}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      className="py-14 @lg:py-20"
      style={{ backgroundColor: palette.pageBg }}
    >
      <div className="max-w-7xl mx-auto px-4 @lg:px-8 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p
              className="text-xs font-extrabold uppercase tracking-[0.18em]"
              style={{ color: accent }}
            >
              {liveServices.length > 0 ? "Featured Sessions" : "Our Studio Team"}
            </p>
            <h2
              className="text-2xl @md:text-4xl font-black tracking-tight mt-1"
              style={{ ...headingFont, color: palette.textPrimary }}
            >
              {liveServices.length > 0
                ? "Book Directly with Us"
                : `Meet ${vendor.businessName}`}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onBookNow()}
            className="text-xs font-extrabold underline cursor-pointer"
            style={{ color: accent }}
          >
            View Live Calendar →
          </button>
        </div>

        <div className="grid grid-cols-1 @sm:grid-cols-2 @lg:grid-cols-4 gap-5">
          {cards.map((card) => (
            <div
              key={card.id}
              className={`${cardRadius} border overflow-hidden flex flex-col`}
              style={{
                backgroundColor: palette.cardSurfaceBg,
                borderColor: palette.borderSubtle,
              }}
            >
              <div className="aspect-[4/4] bg-gray-100 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={card.photo}
                  alt={card.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between space-y-3 text-center">
                <div>
                  <h3
                    className="text-sm font-extrabold truncate"
                    style={{ color: palette.textPrimary }}
                  >
                    {card.name}
                  </h3>
                  <p
                    className="text-xs mt-0.5 truncate"
                    style={{ color: palette.textSecondary }}
                  >
                    {card.role}
                  </p>
                  <div
                    className="text-[11px] font-semibold mt-1.5"
                    style={{ color: palette.textMuted }}
                  >
                    {card.meta}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onBookNow(card.serviceId)}
                  className="w-full py-2 rounded-xl text-xs font-extrabold text-white cursor-pointer hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: accent }}
                >
                  Book Now
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 6. 3-TIER PRICING / SERVICE PACKAGES (Dynamically Derived from Live Services)
// ============================================================================

export interface StorefrontPricingPackagesProps {
  theme: StorefrontThemeTokens;
  vendor: StorefrontVendorSummary;
  liveServices?: PublicSchedulerService[];
  products?: StorefrontProduct[];
  onSelectPlan: (serviceId?: string) => void;
  onOpenProduct?: (product: StorefrontProduct) => void;
}

export function StorefrontPricingPackagesSection({
  theme,
  vendor,
  liveServices = [],
  products = [],
  onSelectPlan,
  onOpenProduct,
}: StorefrontPricingPackagesProps) {
  const palette = resolveSurfacePalette(theme.surfaceMode);
  const headingFont = resolveHeadingFontStyle(theme.fontPairing);
  const cardRadius = resolveRadiusClass(theme.borderRadius, "card");
  const accent = theme.accentColor;

  const tiers = useMemo(() => {
    if (liveServices.length > 0) {
      const sorted = [...liveServices]
        .sort((a, b) => a.priceNaira - b.priceNaira)
        .slice(0, 3);
      const popularIdx = sorted.length === 3 ? 1 : 0;
      return sorted.map((svc, idx) => ({
        id: svc.id,
        name: svc.name,
        price: svc.priceFormatted,
        cadence: `/ ${svc.durationMinutes} mins`,
        popular: idx === popularIdx,
        ctaLabel: svc.requiresDeposit
          ? `Book (${svc.depositFormatted} Deposit)`
          : "Book This Session",
        features: [
          `${formatServiceLocation(svc.locationType)} appointment`,
          svc.bufferMinutes > 0
            ? `Includes ${svc.bufferMinutes}m dedicated prep buffer`
            : "Dedicated one-on-one time slot",
          svc.requiresDeposit
            ? `${svc.depositFormatted} commitment deposit (${svc.depositHoldMinutes}m hold)`
            : "No upfront deposit required",
          svc.cancelCutoffHours
            ? `Free self-service reschedule up to ${svc.cancelCutoffHours}h prior`
            : "Instant .ics calendar invite included",
        ],
        onClick: () => onSelectPlan(svc.id),
      }));
    }

    if (products.length >= 2 && onOpenProduct) {
      const sorted = [...products]
        .sort((a, b) => a.basePriceNaira - b.basePriceNaira)
        .slice(0, 3);
      return sorted.map((p, idx) => ({
        id: p.id,
        name: p.name,
        price: p.basePriceFormatted,
        cadence: p.category ? `· ${p.category}` : "",
        popular: idx === 1,
        ctaLabel: "Inspect & Order",
        features: [
          p.availableStock > 0
            ? `${p.availableStock} units ready for dispatch`
            : "Available for advance pre-order",
          "Monnify escrow-protected checkout",
          `Dispatched by ${vendor.businessName}`,
        ],
        onClick: () => onOpenProduct(p),
      }));
    }

    return [
      {
        id: "tier-1",
        name: "Standard Session",
        price: "₦15,000",
        cadence: "/ session",
        popular: false,
        ctaLabel: "Book Standard",
        features: [
          "1-on-1 Session (45 mins)",
          "Instant booking confirmation",
          "Downloadable .ics calendar invite",
        ],
        onClick: () => onSelectPlan(),
      },
      {
        id: "tier-2",
        name: "Signature Experience",
        price: "₦35,000",
        cadence: "/ session",
        popular: true,
        ctaLabel: "Book Signature",
        features: [
          "Extended 90-min tailored session",
          "Priority slot scheduling",
          "Dedicated WhatsApp follow-up",
          "Protected escrow deposit hold",
        ],
        onClick: () => onSelectPlan(),
      },
      {
        id: "tier-3",
        name: "VIP / Group Package",
        price: "₦65,000",
        cadence: "/ package",
        popular: false,
        ctaLabel: "Book VIP Package",
        features: [
          "Multi-guest or on-site visit option",
          "Priority weekend availability",
          "Custom add-ons & concierge care",
        ],
        onClick: () => onSelectPlan(),
      },
    ];
  }, [liveServices, onOpenProduct, onSelectPlan, products, vendor.businessName]);

  return (
    <section
      className="py-14 @lg:py-20"
      style={{ backgroundColor: palette.sectionAltBg }}
    >
      <div className="max-w-6xl mx-auto px-4 @lg:px-8 space-y-10">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <p
            className="text-xs font-extrabold uppercase tracking-[0.18em]"
            style={{ color: accent }}
          >
            Transparent Pricing
          </p>
          <h2
            className="text-2xl @md:text-4xl font-black tracking-tight"
            style={{ ...headingFont, color: palette.textPrimary }}
          >
            {liveServices.length > 0
              ? "Popular Bookable Packages"
              : `Plans & Offerings at ${vendor.businessName}`}
          </h2>
        </div>

        <div
          className={`grid grid-cols-1 ${
            tiers.length === 2 ? "@md:grid-cols-2 max-w-4xl mx-auto" : "@md:grid-cols-3"
          } gap-6 items-stretch`}
        >
          {tiers.map((pkg) => (
            <div
              key={pkg.id}
              className={`${cardRadius} border-2 p-6 @md:p-7 flex flex-col justify-between space-y-6 relative`}
              style={{
                backgroundColor: palette.cardSurfaceBg,
                borderColor: pkg.popular ? accent : palette.borderSubtle,
              }}
            >
              {pkg.popular && (
                <span
                  className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider text-white"
                  style={{ backgroundColor: accent }}
                >
                  Most Popular
                </span>
              )}

              <div className="space-y-4">
                <div>
                  <h3
                    className="text-sm font-extrabold"
                    style={{ color: palette.textPrimary }}
                  >
                    {pkg.name}
                  </h3>
                  <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
                    <span
                      className="text-3xl font-black"
                      style={{ color: palette.textPrimary }}
                    >
                      {pkg.price}
                    </span>
                    {pkg.cadence && (
                      <span
                        className="text-xs"
                        style={{ color: palette.textMuted }}
                      >
                        {pkg.cadence}
                      </span>
                    )}
                  </div>
                </div>

                <ul className="space-y-2.5 text-xs">
                  {pkg.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2"
                      style={{ color: palette.textSecondary }}
                    >
                      <span
                        className="font-black shrink-0"
                        style={{ color: accent }}
                      >
                        ✓
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={pkg.onClick}
                className="w-full py-2.5 rounded-xl text-xs font-extrabold border cursor-pointer transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: pkg.popular ? accent : "transparent",
                  borderColor: pkg.popular ? accent : palette.borderSubtle,
                  color: pkg.popular ? "#ffffff" : palette.textPrimary,
                }}
              >
                {pkg.ctaLabel}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ============================================================================
// 7. INTERACTIVE EDITORIAL TIPS & UPDATES SECTION (With Article Reader Modal)
// ============================================================================

export interface StorefrontBlogUpdatesProps {
  theme: StorefrontThemeTokens;
  vendor: StorefrontVendorSummary;
  onActionCta: () => void;
}

interface EditorialPost {
  id: string;
  tag: string;
  title: string;
  date: string;
  image: string;
  summary: string;
  body: string[];
}

export function StorefrontBlogUpdatesSection({
  theme,
  vendor,
  onActionCta,
}: StorefrontBlogUpdatesProps) {
  const palette = resolveSurfacePalette(theme.surfaceMode);
  const headingFont = resolveHeadingFontStyle(theme.fontPairing);
  const cardRadius = resolveRadiusClass(theme.borderRadius, "card");
  const accent = theme.accentColor;

  const [activePost, setActivePost] = useState<EditorialPost | null>(null);

  const posts = useMemo<EditorialPost[]>(
    () => [
      {
        id: "guide-1",
        tag: "Client Guide",
        title: `How to Prepare for Your Visit to ${vendor.businessName}`,
        date: "Essential Checklist",
        image:
          "https://images.unsplash.com/photo-1490645935967-10de6ba17061?auto=format&fit=crop&w=800&q=80",
        summary:
          "Arrive relaxed and get the most out of your session with our quick preparation checklist.",
        body: [
          `Before your scheduled appointment with ${vendor.businessName}, double-check your #APT confirmation code and add the .ics calendar invite to your phone.`,
          "If your chosen service includes a commitment deposit, completing payment within the hold window automatically locks your preferred time slot.",
          "Need to adjust your time? Simply verify your phone number via 6-digit OTP on the booking tracker page to reschedule or cancel within our cutoff window.",
        ],
      },
      {
        id: "guide-2",
        tag: "Scheduling",
        title: "Why Real-Time Slot Booking Beats Back-and-Forth Messaging",
        date: "Featured Guide",
        image:
          "https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=800&q=80",
        summary:
          "See live open hours, transparent pricing, and instant confirmation without waiting on replies.",
        body: [
          "Our live availability calendar automatically accounts for session duration, prep buffers, daily breaks, and holiday overrides so every open slot you see is genuinely free.",
          "Once you reserve, you receive a direct tracking link and downloadable calendar invite in seconds — no double-bookings and no guesswork.",
        ],
      },
      {
        id: "guide-3",
        tag: "Trust & Escrow",
        title: "How Escrow-Protected Deposits & Instant Receipts Work",
        date: "Client Protection",
        image:
          "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=800&q=80",
        summary:
          "Transparent commitment fees protect both your reserved slot and your payment receipt.",
        body: [
          `Every online order and commitment deposit placed with ${vendor.businessName} generates an official invoice reference and timestamped receipt.`,
          "You can track your live status anytime from the Track Order / My Appointments portal using your reference code or verified phone number.",
        ],
      },
    ],
    [vendor.businessName],
  );

  return (
    <section
      className="py-14 @lg:py-20"
      style={{ backgroundColor: palette.pageBg }}
    >
      <div className="max-w-7xl mx-auto px-4 @lg:px-8 space-y-10">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <p
            className="text-xs font-extrabold uppercase tracking-[0.18em]"
            style={{ color: accent }}
          >
            Guides &amp; Journal
          </p>
          <h2
            className="text-2xl @md:text-4xl font-black tracking-tight"
            style={{ ...headingFont, color: palette.textPrimary }}
          >
            {vendor.businessName} Tips &amp; Updates
          </h2>
        </div>

        <div className="grid grid-cols-1 @md:grid-cols-3 gap-6">
          {posts.map((post) => (
            <article
              key={post.id}
              onClick={() => setActivePost(post)}
              className={`${cardRadius} border overflow-hidden flex flex-col cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md`}
              style={{
                backgroundColor: palette.cardSurfaceBg,
                borderColor: palette.borderSubtle,
              }}
            >
              <div className="aspect-[16/10] bg-gray-100 overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.image}
                  alt={post.title}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span
                      className="px-2.5 py-0.5 rounded-full font-bold"
                      style={{
                        backgroundColor: `${accent}15`,
                        color: accent,
                      }}
                    >
                      {post.tag}
                    </span>
                    <span style={{ color: palette.textMuted }}>{post.date}</span>
                  </div>
                  <h3
                    className="text-sm font-extrabold leading-snug"
                    style={{ color: palette.textPrimary }}
                  >
                    {post.title}
                  </h3>
                  <p
                    className="text-xs line-clamp-2"
                    style={{ color: palette.textSecondary }}
                  >
                    {post.summary}
                  </p>
                </div>
                <span
                  className="text-xs font-extrabold"
                  style={{ color: accent }}
                >
                  Read Guide →
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Interactive Article Reader Modal */}
      {activePost && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActivePost(null)}
        >
          <div
            className="bg-white text-gray-900 rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-44 overflow-hidden relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={activePost.image}
                alt={activePost.title}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setActivePost(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 text-gray-800 text-xs font-bold cursor-pointer shadow"
              >
                ✕
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <span
                  className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full"
                  style={{ backgroundColor: `${accent}15`, color: accent }}
                >
                  {activePost.tag}
                </span>
                <h3 className="text-lg font-black mt-2">{activePost.title}</h3>
              </div>
              <div className="space-y-3 text-xs text-gray-600 leading-relaxed">
                {activePost.body.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setActivePost(null)}
                  className="px-4 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivePost(null);
                    onActionCta();
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-extrabold text-white cursor-pointer"
                  style={{ backgroundColor: accent }}
                >
                  Book a Slot →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
