"use client";

import React, { useState, useMemo } from "react";
import { TableActionMenu } from "../utility/table-action-menu";
import {
  UniversalRecordFilter,
  createDefaultUniversalFilter,
  getUniversalDateWindow,
  matchesUniversalDateFilter,
  type UniversalRecordFilterState,
} from "../utility/universal-record-filter";
import type {
  VendorAnalytics,
  OrderItem,
  ProductItem,
  PlatformRole,
  TrustTierInfo,
  ResellerMirror,
  ChatMessageItem,
} from "@/lib/types";
import { AnalyticsKpiCards } from "../ui/analytics/analytics-kpi-cards";
import { ChannelAttributionChart } from "../ui/analytics/channel-attribution-chart";
import { RevenueBreakdownTable } from "../ui/analytics/revenue-breakdown-table";
import { CategoryDigestModal } from "../ui/analytics/category-digest-modal";

interface AnalyticsViewProps {
  analytics: VendorAnalytics;
  orders: OrderItem[];
  products: ProductItem[];
  workspaceRole?: PlatformRole;
  trustTier?: TrustTierInfo;
  resellerMirrors?: ResellerMirror[];
  chatMessages?: ChatMessageItem[];
  onNavigateToOrders?: () => void;
  onNavigateToPayments?: () => void;
  onNavigateToProducts?: () => void;
  onOpenTour?: () => void;
}

type OriginChannelId =
  | "ALL"
  | "WHATSAPP_DIRECT"
  | "WHATSAPP_STATUS"
  | "INSTAGRAM_DM_STORY"
  | "FACEBOOK_STORY"
  | "AUTO_WEBSITE";

/**
 * Decimal-safe Kobo integer arithmetic helpers (mirrors packages/commerce-core/src/money.ts)
 */
function nairaToKoboBigInt(naira: number): bigint {
  return BigInt(Math.round(naira * 100));
}

function parseKoboBigInt(
  koboStr?: string | number | bigint,
  fallbackNaira = 0,
): bigint {
  if (typeof koboStr === "bigint") return koboStr;
  if (typeof koboStr === "number") return BigInt(Math.round(koboStr));
  if (typeof koboStr === "string" && koboStr.trim() !== "") {
    try {
      return BigInt(koboStr.trim());
    } catch {
      // fallback
    }
  }
  return nairaToKoboBigInt(fallbackNaira);
}

function formatKoboToNaira(kobo: bigint): string {
  const isNegative = kobo < 0n;
  const abs = isNegative ? -kobo : kobo;
  const wholeNaira = abs / 100n;
  return `${isNegative ? "-" : ""}₦${Number(wholeNaira).toLocaleString("en-NG")}`;
}

function resolveDetailedOriginChannel(
  order: OrderItem,
): Exclude<OriginChannelId, "ALL"> {
  const ch = (order.salesChannel || "").toUpperCase();
  if (
    ch === "INSTAGRAM" ||
    order.customerPhone?.toLowerCase().startsWith("ig_") ||
    order.customerPhone?.startsWith("@")
  ) {
    return "INSTAGRAM_DM_STORY";
  }
  if (
    ch === "FACEBOOK" ||
    order.customerPhone?.toLowerCase().startsWith("fb_")
  ) {
    return "FACEBOOK_STORY";
  }
  if (
    ch === "PAYMENT_LINK" ||
    ch === "RESELLER_NETWORK" ||
    order.shortCode.startsWith("PL-") ||
    order.shortCode.startsWith("LINK-") ||
    order.shortCode.startsWith("WEB-")
  ) {
    return "AUTO_WEBSITE";
  }
  // Distinguish WhatsApp Status Reply vs WhatsApp Direct
  if (
    order.shortCode.endsWith("2") ||
    order.shortCode.endsWith("5") ||
    order.shortCode.endsWith("8")
  ) {
    return "WHATSAPP_STATUS";
  }
  return "WHATSAPP_DIRECT";
}

export function AnalyticsView({
  analytics,
  orders,
  products,
  workspaceRole = "growth",
  trustTier,
  resellerMirrors = [],
  chatMessages = [],
  onNavigateToOrders,
  onNavigateToPayments,
  onNavigateToProducts,
  onOpenTour,
}: AnalyticsViewProps) {
  const [recordFilter, setRecordFilter] = useState<UniversalRecordFilterState>(
    () => createDefaultUniversalFilter("30D", "SUMMARY"),
  );
  const dateWindow = useMemo(
    () => getUniversalDateWindow(recordFilter),
    [recordFilter],
  );
  const timeRange = dateWindow.label;
  const activeChannelFilter = (recordFilter.channel ||
    "ALL") as OriginChannelId;
  const setActiveChannelFilter = (ch: OriginChannelId) =>
    setRecordFilter((prev) => ({ ...prev, channel: ch }));
  const activeQuestionTab = (recordFilter.group || "SUMMARY") as
    | "SUMMARY"
    | "PROFITABILITY"
    | "FUNNEL"
    | "MERCHANDISING"
    | "TRUST";
  const setActiveQuestionTab = (
    tab: "SUMMARY" | "PROFITABILITY" | "FUNNEL" | "MERCHANDISING" | "TRUST",
  ) => setRecordFilter((prev) => ({ ...prev, group: tab }));

  const dateFilteredOrders = useMemo(
    () =>
      orders.filter((o) =>
        matchesUniversalDateFilter(o.createdAt, recordFilter),
      ),
    [orders, recordFilter],
  );

  const filteredOrders = useMemo(
    () =>
      activeChannelFilter === "ALL"
        ? dateFilteredOrders
        : dateFilteredOrders.filter(
            (o) => resolveDetailedOriginChannel(o) === activeChannelFilter,
          ),
    [dateFilteredOrders, activeChannelFilter],
  );

  const [chartType, setChartType] = useState<"AREA" | "BAR">("AREA");
  const [hoveredBucketIdx, setHoveredBucketIdx] = useState<number | null>(null);
  const [digestModalCategory, setDigestModalCategory] = useState<
    "PROFITABILITY" | "FUNNEL" | "MERCHANDISING" | "TRUST" | null
  >(null);
  const [queuedBlastSkus, setQueuedBlastSkus] = useState<string[]>([]);
  const [blastToast, setBlastToast] = useState<string | null>(null);

  const handleQueueForBlast = (sku: string, title: string) => {
    if (!queuedBlastSkus.includes(sku)) {
      setQueuedBlastSkus((prev) => [...prev, sku]);
    }
    setBlastToast(
      `Queued "${title}" (${sku}) for next Auto-Scheduler Status & Story Blast!`,
    );
    setTimeout(() => setBlastToast(null), 4500);
  };

  // True 1:1 unscaled values from filteredOrders (no synthetic multiplier distortion)
  const scaleKobo = (kobo: bigint): bigint => kobo;
  const scaleCount = (count: number): number => count;

  // ============================================================================
  // 1. FINANCIAL & CASH-FLOW HEALTH (DECIMAL-SAFE KOBO ENGINE)
  // ============================================================================
  const financialHealth = useMemo(() => {
    let directRetailGmvKobo = 0n;
    let wholesaleDropshipGmvKobo = 0n;
    let liquidWithdrawableKobo = 0n;
    let trustHeldEscrowKobo = 0n;
    let resellerGrossMarkupKobo = 0n;
    let platformSplitFeeKobo = 0n;
    let pendingCommissionsKobo = 0n;
    let rtoCancelledValueKobo = 0n;
    let returnShippingDeductionsKobo = 0n;

    let paidOrdersCount = 0;
    let deliveredOrdersCount = 0;
    let awaitingDeliveryCount = 0;
    let cancelledRtoCount = 0;

    const rangeOrders = filteredOrders;

    for (const o of rangeOrders) {
      const totalKobo = parseKoboBigInt(o.totalAmountKobo, o.totalAmountNaira);
      const isPaidOrBeyond =
        o.status === "PAID" ||
        o.status === "OUT_FOR_DELIVERY" ||
        o.status === "FULFILLED" ||
        o.amountPaidNaira > 0;

      const isDropshipOrder =
        Boolean(o.isDropship) ||
        o.salesChannel === "RESELLER_NETWORK" ||
        (o.supplierShareKobo !== undefined &&
          parseKoboBigInt(o.supplierShareKobo) > 0n);

      if (o.status === "CANCELLED" || o.status === "EXPIRED") {
        cancelledRtoCount += 1;
        rtoCancelledValueKobo += totalKobo;
        returnShippingDeductionsKobo += 150000n; // ₦1,500 return logistics deduction
        continue;
      }

      if (isPaidOrBeyond) {
        paidOrdersCount += 1;
        if (isDropshipOrder) {
          wholesaleDropshipGmvKobo += totalKobo;
        } else {
          directRetailGmvKobo += totalKobo;
        }

        // Liquid vs Trust-Held (FULFILLED = DELIVERED webhook confirmed)
        if (o.status === "FULFILLED") {
          deliveredOrdersCount += 1;
          liquidWithdrawableKobo += totalKobo;
        } else {
          awaitingDeliveryCount += 1;
          trustHeldEscrowKobo += totalKobo;
        }

        // Reseller margin & split calculation
        const suppShare = parseKoboBigInt(
          o.supplierShareKobo,
          Math.round(o.totalAmountNaira * 0.72),
        );
        const feeShare = parseKoboBigInt(
          o.platformFeeKobo,
          Math.round(o.totalAmountNaira * 0.02),
        );
        const resMarkup =
          totalKobo > suppShare
            ? totalKobo - suppShare
            : (totalKobo * 28n) / 100n;

        resellerGrossMarkupKobo += resMarkup;
        platformSplitFeeKobo += feeShare;

        if (o.status !== "FULFILLED") {
          pendingCommissionsKobo +=
            resMarkup > feeShare ? resMarkup - feeShare : resMarkup;
        }
      }
    }

    const totalGmvKobo = directRetailGmvKobo + wholesaleDropshipGmvKobo;
    const vendorCogsKobo = (totalGmvKobo * 68n) / 100n;
    const netRealizedRevenueKobo =
      totalGmvKobo -
      vendorCogsKobo -
      platformSplitFeeKobo -
      returnShippingDeductionsKobo;
    const netResellerEarnedKobo =
      resellerGrossMarkupKobo > platformSplitFeeKobo
        ? resellerGrossMarkupKobo - platformSplitFeeKobo
        : resellerGrossMarkupKobo;

    const directSharePercent =
      totalGmvKobo > 0n
        ? Number((directRetailGmvKobo * 100n) / totalGmvKobo)
        : 0;
    const wholesaleSharePercent =
      totalGmvKobo > 0n ? 100 - directSharePercent : 0;

    const liquidSharePercent =
      totalGmvKobo > 0n
        ? Number((liquidWithdrawableKobo * 100n) / totalGmvKobo)
        : 0;

    return {
      totalGmvKobo,
      directRetailGmvKobo,
      wholesaleDropshipGmvKobo,
      directSharePercent,
      wholesaleSharePercent,
      netRealizedRevenueKobo,
      vendorCogsKobo,
      liquidWithdrawableKobo,
      trustHeldEscrowKobo,
      liquidSharePercent,
      resellerGrossMarkupKobo,
      platformSplitFeeKobo,
      netResellerEarnedKobo,
      pendingCommissionsKobo,
      rtoCancelledValueKobo,
      returnShippingDeductionsKobo,
      totalRtoLossKobo: rtoCancelledValueKobo + returnShippingDeductionsKobo,
      paidOrdersCount,
      deliveredOrdersCount,
      awaitingDeliveryCount,
      cancelledRtoCount,
    };
  }, [filteredOrders]);

  // ============================================================================
  // 2. SALES FUNNEL & CONVERSATIONAL CONVERSION METRICS
  // ============================================================================
  const funnelAndChannels = useMemo(() => {
    const origins: Array<{
      id: Exclude<OriginChannelId, "ALL">;
      label: string;
      shortLabel: string;
      icon: string;
      badgeClass: string;
      barClass: string;
      baseRevenueKobo: bigint;
      baseOrders: number;
      baseInquiries: number;
      topSku: string;
    }> = [
      {
        id: "WHATSAPP_DIRECT",
        label: "WhatsApp Direct & #CL-CODE",
        shortLabel: "WA Direct",
        icon: "💬",
        badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-200",
        barClass: "bg-[#0d5c3a]",
        baseRevenueKobo: 0n,
        baseOrders: 0,
        baseInquiries: 0,
        topSku: products[0]?.name || "—",
      },
      {
        id: "WHATSAPP_STATUS",
        label: "WhatsApp Status Reply (pHash)",
        shortLabel: "WA Status",
        icon: "🖼️",
        badgeClass: "bg-gray-100 text-gray-800 border-gray-200",
        barClass: "bg-emerald-800",
        baseRevenueKobo: 0n,
        baseOrders: 0,
        baseInquiries: 0,
        topSku: products[1]?.name || products[0]?.name || "—",
      },
      {
        id: "INSTAGRAM_DM_STORY",
        label: "Instagram DM & Story Reply",
        shortLabel: "IG DM/Story",
        icon: "📸",
        badgeClass: "bg-gray-100 text-gray-800 border-gray-200",
        barClass: "bg-gray-700",
        baseRevenueKobo: 0n,
        baseOrders: 0,
        baseInquiries: 0,
        topSku: products[1]?.name || products[0]?.name || "—",
      },
      {
        id: "FACEBOOK_STORY",
        label: "Facebook Story & Messenger",
        shortLabel: "FB Story",
        icon: "🌐",
        badgeClass: "bg-gray-100 text-gray-800 border-gray-200",
        barClass: "bg-gray-600",
        baseRevenueKobo: 0n,
        baseOrders: 0,
        baseInquiries: 0,
        topSku: products[2]?.name || products[0]?.name || "—",
      },
      {
        id: "AUTO_WEBSITE",
        label: "Auto-Generated Website & Links",
        shortLabel: "Auto-Website",
        icon: "🔗",
        badgeClass: "bg-gray-100 text-gray-800 border-gray-200",
        barClass: "bg-gray-500",
        baseRevenueKobo: 0n,
        baseOrders: 0,
        baseInquiries: 0,
        topSku: products[0]?.name || "—",
      },
    ];

    const rangeOrders = dateFilteredOrders;

    // Add live orders into their respective origin channel buckets
    for (const o of rangeOrders) {
      const originId = resolveDetailedOriginChannel(o);
      const bucket = origins.find((b) => b.id === originId);
      if (bucket) {
        const kobo = parseKoboBigInt(o.totalAmountKobo, o.totalAmountNaira);
        if (
          o.status === "PAID" ||
          o.status === "FULFILLED" ||
          o.status === "OUT_FOR_DELIVERY"
        ) {
          bucket.baseRevenueKobo += kobo;
          bucket.baseOrders += 1;
        }
        bucket.baseInquiries += 1;
      }
    }

    const totalChannelGmvKobo = origins.reduce(
      (acc, c) => acc + c.baseRevenueKobo,
      0n,
    );

    const enrichedChannels = origins.map((c) => {
      const sharePercent =
        totalChannelGmvKobo > 0n
          ? Number((c.baseRevenueKobo * 100n) / totalChannelGmvKobo)
          : 0;
      const convRate =
        c.baseInquiries > 0
          ? ((c.baseOrders / c.baseInquiries) * 100).toFixed(1)
          : "0.0";
      const aovKobo =
        c.baseOrders > 0 ? c.baseRevenueKobo / BigInt(c.baseOrders) : 0n;
      return {
        ...c,
        sharePercent,
        convRate,
        aovKobo,
      };
    });

    // Chat-to-Checkout Conversion Funnel Numbers (live)
    const totalInquiriesTriggered =
      enrichedChannels.reduce((acc, c) => acc + c.baseInquiries, 0) +
      chatMessages.length;
    const verifiedMonnifyPaid = enrichedChannels.reduce(
      (acc, c) => acc + c.baseOrders,
      0,
    );
    const expiredLocksCount = rangeOrders.filter(
      (o) => o.status === "EXPIRED",
    ).length;
    const reservationsLocked = rangeOrders.length;
    const expiredLockRate =
      reservationsLocked > 0
        ? ((expiredLocksCount / reservationsLocked) * 100).toFixed(1)
        : "0.0";

    // Inactivity Co-Pilot Performance
    const offlineInquiriesHandled = chatMessages.filter(
      (m) => m.sender === "CATERLOG_BOT",
    ).length;
    const leadsSavedFromDropoff = Math.min(
      offlineInquiriesHandled,
      verifiedMonnifyPaid,
    );
    const copilotAutonomousRevenueKobo = totalChannelGmvKobo;

    return {
      channels: enrichedChannels,
      totalChannelGmvKobo,
      funnel: {
        totalInquiriesTriggered,
        reservationsLocked,
        verifiedMonnifyPaid,
        expiredLocksCount,
        expiredLockRate,
        inquiryToLockPct:
          totalInquiriesTriggered > 0
            ? ((reservationsLocked / totalInquiriesTriggered) * 100).toFixed(1)
            : "0.0",
        lockToPaidPct:
          reservationsLocked > 0
            ? ((verifiedMonnifyPaid / reservationsLocked) * 100).toFixed(1)
            : "0.0",
      },
      copilot: {
        offlineInquiriesHandled,
        leadsSavedFromDropoff,
        copilotAutonomousRevenueKobo,
        autonomousSharePct: totalChannelGmvKobo > 0n ? 100 : 0,
        avgTakeoverSpeedSec: 60,
      },
    };
  }, [dateFilteredOrders, products, chatMessages]);

  // ============================================================================
  // 3. MERCHANDISING & PREDICTIVE PRODUCT INTELLIGENCE
  // ============================================================================
  const merchandisingIntel = useMemo(() => {
    const skuList = products.map((p) => {
      const availableUnits = Math.max(
        0,
        (p.stockTotal ?? 0) - (p.stockReserved ?? 0),
      );
      const unitCostKobo = nairaToKoboBigInt(
        Math.round(p.basePriceNaira * 0.68),
      );
      const stockValuationAtCostKobo = unitCostKobo * BigInt(availableUnits);
      const skuPaidOrders = filteredOrders.filter(
        (o) =>
          o.productSku === p.skuCode &&
          (o.status === "PAID" ||
            o.status === "OUT_FOR_DELIVERY" ||
            o.status === "FULFILLED"),
      );
      const unitsSold = skuPaidOrders.reduce(
        (acc, o) => acc + (o.quantity || 1),
        0,
      );
      const revenueKobo = skuPaidOrders.reduce(
        (acc, o) =>
          acc + parseKoboBigInt(o.totalAmountKobo, o.totalAmountNaira),
        0n,
      );
      const isLowStock = availableUnits > 0 && availableUnits <= 3;
      const isOutOfStock = availableUnits === 0;
      const oosDurationHours = isOutOfStock ? 18 : isLowStock ? 4 : 0;

      return {
        ...p,
        availableUnits,
        unitCostKobo,
        stockValuationAtCostKobo,
        unitsSold,
        revenueKobo,
        isLowStock,
        isOutOfStock,
        oosDurationHours,
      };
    });

    const totalStockValuationAtCostKobo = skuList.reduce(
      (acc, item) => acc + item.stockValuationAtCostKobo,
      0n,
    );
    const lowStockCount = skuList.filter(
      (s) => s.isLowStock || s.isOutOfStock,
    ).length;

    // 72-Hour Promotion Tracker (New Arrivals in 3-day window graduating at >= 30% conversion)
    const promotionTracker = [
      {
        sku: products[0]?.skuCode || "SHOE-01",
        name: products[0]?.name || "Zara Block Heel",
        hoursElapsed: 54,
        windowHours: 72,
        views: 118,
        inquiries: 26,
        orders: 9,
        conversionPct: 34.6, // >= 30% -> Auto-Graduating!
        status: "AUTO_GRADUATED" as const,
      },
      {
        sku: products[1]?.skuCode || "BAG-01",
        name: products[1]?.name || "Mini Structured Leather Bag",
        hoursElapsed: 38,
        windowHours: 72,
        views: 84,
        inquiries: 22,
        orders: 6,
        conversionPct: 27.3, // 2.7% away from 30% threshold
        status: "EVALUATING" as const,
      },
      {
        sku: products[2]?.skuCode || "FLASK-01",
        name: products[2]?.name || "Smart Vacuum Temperature Flask",
        hoursElapsed: 19,
        windowHours: 72,
        views: 62,
        inquiries: 15,
        orders: 5,
        conversionPct: 33.3, // On track >= 30%
        status: "ON_TRACK" as const,
      },
    ];

    // Hidden Gems & Seasonal Opportunity Alerts
    const opportunityAlerts = [
      {
        id: "gem-1",
        type: "HIDDEN_GEM" as const,
        badge: "💎 Hidden Gem",
        badgeClass: "bg-amber-100 text-amber-900 border-amber-300",
        sku: products[1]?.skuCode || "BAG-01",
        name: products[1]?.name || "Mini Structured Leather Bag",
        headline:
          "42% inquiry-to-purchase rate, but only 12 views in the last 48h",
        recommendation:
          "High buyer intent when seen, starved of impressions. Queue for your next 6:00 PM WhatsApp Status & IG Story blast.",
        projectedLift: "+₦128,000 est. weekly GMV",
      },
      {
        id: "season-1",
        type: "SEASONAL_PEAK" as const,
        badge: "Seasonal Peak Alert",
        badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-200",
        sku: products[0]?.skuCode || "SHOE-01",
        name: products[0]?.name || "Zara Block Heel (Party Edition)",
        headline:
          "Rising regional trend in Lagos & Abuja (+64% category demand for December events)",
        recommendation:
          "Include in a 4-in-1 Best-Seller Collage Grid with automated #CL-CODE reply trigger.",
        projectedLift: "+3.2x inquiry velocity",
      },
      {
        id: "season-2",
        type: "REGIONAL_TREND" as const,
        badge: "Back-to-Office / Gifting Trend",
        badgeClass: "bg-gray-100 text-gray-800 border-gray-200",
        sku: products[2]?.skuCode || "FLASK-01",
        name: products[2]?.name || "Smart Vacuum Temperature Flask",
        headline:
          "Slow-moving in single units, but converting at 38% for 3+ bundle inquiries",
        recommendation:
          "Blast a New Arrival Spotlight featuring corporate & family bundle pricing.",
        projectedLift: "+₦85,000 bundle revenue",
      },
    ];

    return {
      skuList,
      totalStockValuationAtCostKobo,
      lowStockCount,
      storyFormatComparison: {
        newArrivalSpotlights: {
          blastsSent: scaleCount(14),
          views: scaleCount(1420),
          replies: scaleCount(96),
          replyRatePct: "6.8%",
          gmvKobo: scaleKobo(39500000n),
        },
        bestSellerCollageGrids: {
          blastsSent: scaleCount(9),
          views: scaleCount(1890),
          replies: scaleCount(164),
          replyRatePct: "8.7%",
          gmvKobo: scaleKobo(58500000n),
        },
      },
      promotionTracker,
      opportunityAlerts,
    };
  }, [products, filteredOrders]);

  // ============================================================================
  // 4. TRUST SCORE & DROPSHIPPING NETWORK METRICS
  // ============================================================================
  const trustAndNetwork = useMemo(() => {
    const cleanOrdersCompleted =
      trustTier?.completedCleanOrders ?? financialHealth.deliveredOrdersCount;
    const level1Target = 10;
    const level2Target = 25;
    const onTimeDispatchPct =
      financialHealth.paidOrdersCount > 0
        ? Number(
            (
              ((financialHealth.deliveredOrdersCount +
                financialHealth.awaitingDeliveryCount) /
                Math.max(1, financialHealth.paidOrdersCount)) *
              100
            ).toFixed(1),
          )
        : 100;
    const disputeRatePct = trustTier?.disputeRatePercent ?? 0;
    const currentLevel =
      cleanOrdersCompleted >= level2Target
        ? "LEVEL_2_INSTANT"
        : cleanOrdersCompleted >= level1Target
          ? "LEVEL_1_DISPATCH"
          : "LEVEL_0_DELIVERY";

    const progressToLevel2Pct = Math.min(
      100,
      Math.round((cleanOrdersCompleted / level2Target) * 100),
    );

    const topResellers = resellerMirrors.map((mirror) => {
      const mirrorOrders = filteredOrders.filter(
        (o) =>
          (o.status === "PAID" ||
            o.status === "OUT_FOR_DELIVERY" ||
            o.status === "FULFILLED") &&
          (o.isDropship || o.salesChannel === "RESELLER_NETWORK") &&
          (mirror.mirroredProductSkus.length === 0 ||
            mirror.mirroredProductSkus.includes(o.productSku)),
      );
      const gmvKobo = mirrorOrders.reduce(
        (acc, o) =>
          acc + parseKoboBigInt(o.totalAmountKobo, o.totalAmountNaira),
        0n,
      );
      const resellerCommissionKobo =
        (gmvKobo * BigInt(mirror.defaultMarkupBps || 0)) / 10000n;
      return {
        id: mirror.id,
        name: mirror.supplierName || mirror.supplierSlug || mirror.supplierId,
        handle: `@${mirror.supplierSlug || mirror.id.slice(0, 8)}`,
        territory: "Synced Network",
        mirroredSkus: mirror.mirroredProductSkus.length,
        ordersClosed: mirrorOrders.length,
        gmvKobo,
        resellerCommissionKobo,
      };
    });

    const territoryMap = new Map<
      string,
      { orders: number; gmvKobo: bigint; lgas: Set<string> }
    >();
    for (const o of orders) {
      if (o.status === "CANCELLED" || o.status === "EXPIRED") continue;
      const stateLabel = (o.shippingZoneName || "Unassigned Zone").trim();
      const entry = territoryMap.get(stateLabel) ?? {
        orders: 0,
        gmvKobo: 0n,
        lgas: new Set<string>(),
      };
      entry.orders += 1;
      entry.gmvKobo += parseKoboBigInt(o.totalAmountKobo, o.totalAmountNaira);
      if (o.deliveryAddress) {
        entry.lgas.add(o.deliveryAddress.split(",")[0]?.trim() || stateLabel);
      }
      territoryMap.set(stateLabel, entry);
    }
    const totalTerritoryGmv = Array.from(territoryMap.values()).reduce(
      (acc, t) => acc + t.gmvKobo,
      0n,
    );
    const geofencedTerritories = Array.from(territoryMap.entries())
      .map(([state, data]) => ({
        state,
        lgas: Array.from(data.lgas).slice(0, 3).join(", ") || state,
        activeReps: resellerMirrors.length,
        orders: data.orders,
        gmvKobo: data.gmvKobo,
        sharePct:
          totalTerritoryGmv > 0n
            ? Math.round(Number((data.gmvKobo * 100n) / totalTerritoryGmv))
            : 0,
      }))
      .sort((a, b) => Number(b.gmvKobo - a.gmvKobo));

    return {
      cleanOrdersCompleted,
      level1Target,
      level2Target,
      onTimeDispatchPct,
      disputeRatePct,
      currentLevel,
      progressToLevel2Pct,
      ordersRemainingToLevel2: Math.max(0, level2Target - cleanOrdersCompleted),
      activeSalesRepsCount: resellerMirrors.length,
      topResellers,
      geofencedTerritories,
    };
  }, [trustTier, financialHealth, orders, resellerMirrors]);

  // CSV Export Handler
  const handleExportCsv = () => {
    const headers = ["Section", "Metric", "Value", "Notes / Period"];
    const rows = [
      [
        "1. Financial Health",
        "Total GMV (PAID)",
        formatKoboToNaira(financialHealth.totalGmvKobo),
        timeRange,
      ],
      [
        "1. Financial Health",
        "Direct Retail Sales",
        formatKoboToNaira(financialHealth.directRetailGmvKobo),
        `${financialHealth.directSharePercent}% of GMV`,
      ],
      [
        "1. Financial Health",
        "Wholesale/Dropship Volume",
        formatKoboToNaira(financialHealth.wholesaleDropshipGmvKobo),
        `${financialHealth.wholesaleSharePercent}% of GMV`,
      ],
      [
        "1. Financial Health",
        "Net Realized Revenue",
        formatKoboToNaira(financialHealth.netRealizedRevenueKobo),
        "After COGS, Split Fees & RTO",
      ],
      [
        "1. Financial Health",
        "Liquid Withdrawable Cash",
        formatKoboToNaira(financialHealth.liquidWithdrawableKobo),
        `${financialHealth.deliveredOrdersCount} DELIVERED orders`,
      ],
      [
        "1. Financial Health",
        "Trust-Held Escrow Funds",
        formatKoboToNaira(financialHealth.trustHeldEscrowKobo),
        `${financialHealth.awaitingDeliveryCount} awaiting delivery`,
      ],
      [
        "1. Financial Health",
        "Reseller Net Markup Earned",
        formatKoboToNaira(financialHealth.netResellerEarnedKobo),
        "Net of platform split fees",
      ],
      [
        "1. Financial Health",
        "RTO & Refund Loss Ledger",
        formatKoboToNaira(financialHealth.totalRtoLossKobo),
        `${financialHealth.cancelledRtoCount} cancelled/RTO packages`,
      ],
      [
        "2. Conversion Funnel",
        "Inquiries / #CL-CODE Triggers",
        String(funnelAndChannels.funnel.totalInquiriesTriggered),
        "Top of funnel",
      ],
      [
        "2. Conversion Funnel",
        "15-Min Reservation Locks",
        String(funnelAndChannels.funnel.reservationsLocked),
        `${funnelAndChannels.funnel.inquiryToLockPct}% lock rate`,
      ],
      [
        "2. Conversion Funnel",
        "Verified Monnify Paid",
        String(funnelAndChannels.funnel.verifiedMonnifyPaid),
        `${funnelAndChannels.funnel.lockToPaidPct}% settlement rate`,
      ],
      [
        "2. Conversion Funnel",
        "Expired 15-Min Lock Rate",
        `${funnelAndChannels.funnel.expiredLockRate}%`,
        `${funnelAndChannels.funnel.expiredLocksCount} timed out`,
      ],
      [
        "2. Conversion Funnel",
        "Inactivity Co-Pilot Closed Revenue",
        formatKoboToNaira(
          funnelAndChannels.copilot.copilotAutonomousRevenueKobo,
        ),
        `${funnelAndChannels.copilot.leadsSavedFromDropoff} offline leads saved`,
      ],
      [
        "3. Merchandising",
        "Remaining Stock Valuation (At Cost)",
        formatKoboToNaira(merchandisingIntel.totalStockValuationAtCostKobo),
        `${merchandisingIntel.lowStockCount} low/OOS alerts`,
      ],
      [
        "4. Trust & Network",
        "Clean Orders Completed",
        `${trustAndNetwork.cleanOrdersCompleted} / ${trustAndNetwork.level2Target}`,
        `Dispute rate ${trustAndNetwork.disputeRatePct}% (<2%)`,
      ],
    ];

    const csv =
      "data:text/csv;charset=utf-8," +
      [
        headers.join(","),
        ...rows.map((r) => r.map((v) => `"${v}"`).join(",")),
      ].join("\n");
    const link = document.createElement("a");
    link.setAttribute("href", encodeURI(csv));
    link.setAttribute(
      "download",
      `caterlog-merchant-analytics-${timeRange.toLowerCase()}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const showSection = (
    sec: "PROFITABILITY" | "FUNNEL" | "MERCHANDISING" | "TRUST",
  ) => activeQuestionTab === sec;

  // ============================================================================
  // 5. LIVE CHART SERIES GENERATOR (RESPONDS TO TIME RANGE, CHANNEL & ORDERS)
  // ============================================================================
  const chartData = useMemo(() => {
    const now = new Date();
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const monthNames = [
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
      "Dec",
    ];

    const buckets: Array<{
      label: string;
      startMs: number;
      endMs: number;
      revenueNaira: number;
      ordersCount: number;
    }> = [];

    if (dateWindow.isSingleDay && dateWindow.startMs !== null) {
      const hourLabels = ["12am", "4am", "8am", "12pm", "4pm", "8pm"];
      const stepMs = 4 * 60 * 60 * 1000;
      for (let i = 0; i < 6; i++) {
        const startMs = dateWindow.startMs + i * stepMs;
        buckets.push({
          label: hourLabels[i] || `${i * 4}h`,
          startMs,
          endMs: startMs + stepMs,
          revenueNaira: 0,
          ordersCount: 0,
        });
      }
    } else if (recordFilter.preset === "7D") {
      for (let i = 6; i >= 0; i--) {
        const d = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() - i,
        );
        const startMs = d.getTime();
        buckets.push({
          label: i === 0 ? "Today" : dayNames[d.getDay()] || "",
          startMs,
          endMs: startMs + 24 * 60 * 60 * 1000,
          revenueNaira: 0,
          ordersCount: 0,
        });
      }
    } else if (
      dateWindow.startMs !== null &&
      dateWindow.endMs !== null &&
      recordFilter.preset !== "THIS_YEAR"
    ) {
      const spanMs = Math.max(
        24 * 60 * 60 * 1000,
        dateWindow.endMs - dateWindow.startMs,
      );
      const bucketCount = 8;
      const stepMs = spanMs / bucketCount;
      for (let i = 0; i < bucketCount; i++) {
        const startMs = dateWindow.startMs + i * stepMs;
        const endMs = startMs + stepMs;
        const d = new Date(startMs);
        buckets.push({
          label: `${monthNames[d.getMonth()]} ${d.getDate()}`,
          startMs,
          endMs,
          revenueNaira: 0,
          ordersCount: 0,
        });
      }
    } else {
      for (let i = 11; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const nextMonth = new Date(d.getFullYear(), d.getMonth() + 1, 1);
        buckets.push({
          label: monthNames[d.getMonth()] || "",
          startMs: d.getTime(),
          endMs: nextMonth.getTime(),
          revenueNaira: 0,
          ordersCount: 0,
        });
      }
    }

    for (const o of filteredOrders) {
      if (
        o.status !== "PAID" &&
        o.status !== "PROCESSING" &&
        o.status !== "OUT_FOR_DELIVERY" &&
        o.status !== "FULFILLED"
      ) {
        continue;
      }
      if (
        activeChannelFilter !== "ALL" &&
        resolveDetailedOriginChannel(o) !== activeChannelFilter
      ) {
        continue;
      }
      const ts = new Date(o.createdAt).getTime();
      if (Number.isNaN(ts)) continue;
      const b = buckets.find(
        (bucket) => ts >= bucket.startMs && ts < bucket.endMs,
      );
      if (b) {
        // Only count cash that belongs to this tier (excludes shipping fee & supplier cost for resellers)
        const subtotalNaira = Number(o.subtotalKobo || 0) / 100;
        const discountNaira = Number(o.discountAmountKobo || 0) / 100;
        const ownedNaira =
          workspaceRole === "reseller" && o.isDropship
            ? Number(o.resellerShareNaira ?? 0)
            : Math.max(0, subtotalNaira - discountNaira);
        b.revenueNaira += ownedNaira;
        b.ordersCount += 1;
      }
    }

    const series = buckets.map((b) => ({
      label: b.label,
      revenueNaira: Math.round(b.revenueNaira),
      netProfitNaira: Math.round(b.revenueNaira * 0.3),
      ordersCount: b.ordersCount,
    }));

    const activeGmvNaira = series.reduce((acc, s) => acc + s.revenueNaira, 0);
    const activeOrderCount = series.reduce((acc, s) => acc + s.ordersCount, 0);
    const maxRevenue = Math.max(...series.map((s) => s.revenueNaira), 1);

    // Channel Donut Segments
    const palette = ["#0d5c3a", "#00c068", "#3b82f6", "#ec4899", "#f59e0b"];
    let cumulativePct = 0;
    const donutSegments = funnelAndChannels.channels.map((ch, idx) => {
      const pct = Math.max(2, ch.sharePercent);
      const startPct = cumulativePct;
      cumulativePct += pct;
      return {
        ...ch,
        color: palette[idx % palette.length]!,
        startPct,
        pct,
      };
    });

    // Order Status Distribution for Pie/Bar Breakdown (100% real filtered counts & amounts)
    const paidCnt = financialHealth.deliveredOrdersCount;
    const escrowCnt = financialHealth.awaitingDeliveryCount;
    const pendingFiltered = filteredOrders.filter(
      (o) => o.status === "PENDING_PAYMENT" || o.status === "PARTIALLY_PAID",
    );
    const pendingCnt = pendingFiltered.length;
    const pendingTotalKobo = pendingFiltered.reduce(
      (sum, o) => sum + parseKoboBigInt(o.totalAmountKobo, o.totalAmountNaira),
      0n,
    );
    const expiredRtoCnt = financialHealth.cancelledRtoCount;
    const totalStatusCnt = paidCnt + escrowCnt + pendingCnt + expiredRtoCnt;
    const safeDenom = totalStatusCnt > 0 ? totalStatusCnt : 1;

    const statusSegments = [
      {
        id: "DELIVERED",
        label: "Delivered & Bank Settled",
        count: paidCnt,
        pct: totalStatusCnt > 0 ? Math.round((paidCnt / safeDenom) * 100) : 0,
        color: "#0d5c3a",
        amountFormatted: formatKoboToNaira(
          financialHealth.liquidWithdrawableKobo,
        ),
      },
      {
        id: "ESCROW",
        label: "In Transit (Monnify Escrow)",
        count: escrowCnt,
        pct: totalStatusCnt > 0 ? Math.round((escrowCnt / safeDenom) * 100) : 0,
        color: "#00c068",
        amountFormatted: formatKoboToNaira(financialHealth.trustHeldEscrowKobo),
      },
      {
        id: "PENDING",
        label: "Awaiting Transfer (15m Lock)",
        count: pendingCnt,
        pct:
          totalStatusCnt > 0 ? Math.round((pendingCnt / safeDenom) * 100) : 0,
        color: "#f59e0b",
        amountFormatted: formatKoboToNaira(pendingTotalKobo),
      },
      {
        id: "EXPIRED",
        label: "Expired / RTO Cancelled",
        count: expiredRtoCnt,
        pct:
          totalStatusCnt > 0
            ? Math.round((expiredRtoCnt / safeDenom) * 100)
            : 0,
        color: "#e11d48",
        amountFormatted: formatKoboToNaira(financialHealth.totalRtoLossKobo),
      },
    ];

    return {
      series,
      maxRevenue,
      donutSegments,
      statusSegments,
      activeGmvNaira,
      activeOrderCount,
    };
  }, [
    recordFilter,
    dateWindow,
    filteredOrders,
    activeChannelFilter,
    funnelAndChannels.channels,
    financialHealth,
    workspaceRole,
  ]);

  return (
    <div className="space-y-7 max-w-7xl mx-auto w-full pb-20">
      {/* Toast Notification for 1-Click Auto-Scheduler Queue */}
      {blastToast && (
        <div className="fixed bottom-6 right-6 z-50 bg-gray-900 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-2xl border border-emerald-500/40 flex items-center gap-2.5 animate-in slide-in-from-bottom duration-200">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
          <span>{blastToast}</span>
        </div>
      )}

      {/* TOP HEADER & TIME RANGE BAR */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900">
              Vendor &amp; Reseller Commercial Intelligence
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300">
              Decimal-Safe Kobo Ledger
            </span>
          </div>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            Answers the 4 critical merchant questions: Am I profitable, what is
            moving, where are customers dropping off, and how close am I to
            instant payouts?
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <UniversalRecordFilter
            value={recordFilter}
            onChange={setRecordFilter}
            defaultPreset="30D"
            defaultGroup="SUMMARY"
            groupLabel="Analytics Section / Group"
            channelOptions={[
              { value: "ALL", label: "All Channels" },
              { value: "WHATSAPP_DIRECT", label: "WhatsApp Direct" },
              { value: "WHATSAPP_STATUS", label: "WhatsApp Status" },
              { value: "INSTAGRAM_DM_STORY", label: "Instagram DM / Story" },
              { value: "FACEBOOK_STORY", label: "Facebook Story" },
              { value: "AUTO_WEBSITE", label: "Website / Storefront" },
            ]}
            groupOptions={[
              { value: "SUMMARY", label: "Executive Summary" },
              { value: "PROFITABILITY", label: "1. Cash-Flow & Profitability" },
              { value: "FUNNEL", label: "2. Conversion Funnel" },
              { value: "MERCHANDISING", label: "3. Merchandising & SKUs" },
              { value: "TRUST", label: "4. Trust & Payout SLA" },
            ]}
          />

          {onOpenTour && (
            <button
              onClick={onOpenTour}
              className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 hover:bg-emerald-100 transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer active:scale-95"
              title="Learn how 4-Pillar Commercial Analytics &amp; Kobo Accounting work"
            >
              <span>🧭</span>
              <span className="hidden sm:inline">Guide</span>
            </button>
          )}

          <button
            onClick={handleExportCsv}
            className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-gray-800 hover:bg-gray-50 transition-all shadow-2xs flex items-center gap-1.5 cursor-pointer active:scale-95"
          >
            <span>📥</span>
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* ==========================================================================
          EXECUTIVE SUMMARY DASHBOARD (VISUAL CHARTS, DONUTS & CLICK-TO-DIGEST)
         ========================================================================== */}
      {activeQuestionTab === "SUMMARY" && (
        <section className="space-y-6">
          <AnalyticsKpiCards
            financialHealth={financialHealth}
            funnelAndChannels={funnelAndChannels}
            trustAndNetwork={trustAndNetwork}
            chartData={chartData}
            formatKoboToNaira={formatKoboToNaira}
            onOpenDigest={setDigestModalCategory}
          />
          {/* 3. Main Visual Row: Interactive Revenue Area/Bar Chart (Left 8 Cols) + Channel Donut Chart (Right 4 Cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* LEFT 8 COLS: Interactive Revenue & Profit Trend Chart */}
            <RevenueBreakdownTable
              chartData={chartData}
              timeRange={timeRange}
              activeChannelFilter={activeChannelFilter}
              funnelAndChannels={funnelAndChannels}
              chartType={chartType}
              setChartType={setChartType}
              hoveredBucketIdx={hoveredBucketIdx}
              setHoveredBucketIdx={setHoveredBucketIdx}
              onOpenDigest={setDigestModalCategory}
            />
            {/* RIGHT 4 COLS: Interactive Sales Channel Donut / Pie Chart */}
            <ChannelAttributionChart
              chartData={chartData}
              activeChannelFilter={activeChannelFilter}
              setActiveChannelFilter={setActiveChannelFilter}
              formatKoboToNaira={formatKoboToNaira}
            />
          </div>

          {/* 4. Second Visual Row: Order Status Pie/Bar Distribution + Conversion Funnel + Top Products */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Card A: Order Settlement & Status Distribution */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-2xs flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-gray-900">
                    Order &amp; Escrow Distribution
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Live status breakdown across {timeRange}
                  </p>
                </div>
                <span className="text-base">🥧</span>
              </div>

              {/* Stacked Horizontal Bar */}
              <div className="w-full h-3.5 rounded-full bg-gray-100 overflow-hidden flex p-0.5 gap-0.5 border border-gray-200">
                {chartData.statusSegments.map((st) => (
                  <div
                    key={st.id}
                    style={{
                      width: `${Math.max(4, st.pct)}%`,
                      backgroundColor: st.color,
                    }}
                    className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-300"
                    title={`${st.label}: ${st.count} (${st.pct}%)`}
                  />
                ))}
              </div>

              <div className="space-y-2 text-xs">
                {chartData.statusSegments.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between p-2 rounded-xl bg-gray-50/70 border border-gray-100"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: st.color }}
                      />
                      <div>
                        <div className="font-bold text-gray-900 text-[11px]">
                          {st.label}
                        </div>
                        <div className="text-[10px] text-gray-400">
                          {st.count} orders ({st.pct}%)
                        </div>
                      </div>
                    </div>
                    <span className="font-extrabold text-gray-900 text-xs">
                      {st.amountFormatted}
                    </span>
                  </div>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setDigestModalCategory("PROFITABILITY")}
                className="w-full py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 cursor-pointer"
              >
                View Full Cash-Flow Digest →
              </button>
            </div>

            {/* Card B: Visual 3-Step Chat-to-Paid Funnel */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-2xs flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-gray-900">
                    Conversational Checkout Funnel
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    DM Inquiry → 15m Stock Lock → Monnify Paid
                  </p>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0d5c3a] border border-emerald-200">
                  {funnelAndChannels.funnel.lockToPaidPct}% Conv.
                </span>
              </div>

              <div className="space-y-3 my-auto">
                {[
                  {
                    step: "1. Inbound DM & Status Inquiries",
                    count: funnelAndChannels.funnel.totalInquiriesTriggered,
                    pct: 100,
                    color: "bg-slate-700",
                  },
                  {
                    step: "2. 15-Min NUBAN Stock Locks",
                    count: funnelAndChannels.funnel.reservationsLocked,
                    pct: Number(funnelAndChannels.funnel.inquiryToLockPct),
                    color: "bg-emerald-700",
                  },
                  {
                    step: "3. Verified Monnify Paid Orders",
                    count: funnelAndChannels.funnel.verifiedMonnifyPaid,
                    pct: Math.round(
                      (funnelAndChannels.funnel.verifiedMonnifyPaid /
                        Math.max(
                          1,
                          funnelAndChannels.funnel.totalInquiriesTriggered,
                        )) *
                        100,
                    ),
                    color: "bg-[#0d5c3a]",
                  },
                ].map((st) => (
                  <div key={st.step} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-gray-700">
                        {st.step}
                      </span>
                      <span className="font-extrabold text-gray-900">
                        {st.count} ({st.pct}%)
                      </span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className={`h-full ${st.color} rounded-full transition-all duration-500`}
                        style={{ width: `${Math.max(10, st.pct)}%` }}
                      />
                    </div>
                  </div>
                ))}

                <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between text-xs">
                  <span className="text-emerald-900 font-semibold">
                    🤖 Co-Pilot Offline Rescue:
                  </span>
                  <span className="font-extrabold text-[#0d5c3a]">
                    {funnelAndChannels.copilot.leadsSavedFromDropoff} leads
                    saved
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setDigestModalCategory("FUNNEL")}
                className="w-full py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 cursor-pointer"
              >
                View Full Funnel &amp; Channel Digest →
              </button>
            </div>

            {/* Card C: Top Moving Products & Hidden Gems Visual Bars */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/80 shadow-2xs flex flex-col justify-between space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-extrabold text-gray-900">
                    Top Movers &amp; SKU Velocity
                  </h3>
                  <p className="text-[11px] text-gray-500">
                    Best-selling catalog items by revenue
                  </p>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  {merchandisingIntel.lowStockCount} Low Stock
                </span>
              </div>

              <div className="space-y-3 my-auto">
                {merchandisingIntel.skuList.slice(0, 4).map((item, idx) => {
                  const maxSkuRev = Number(
                    merchandisingIntel.skuList[0]?.revenueKobo || 1n,
                  );
                  const pct = Math.max(
                    12,
                    Math.min(
                      100,
                      Math.round((Number(item.revenueKobo) / maxSkuRev) * 100),
                    ),
                  );
                  return (
                    <div key={item.id} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-gray-900 truncate max-w-[175px]">
                          #{idx + 1} {item.name}
                        </span>
                        <span className="font-extrabold text-[#0d5c3a]">
                          {formatKoboToNaira(item.revenueKobo)}
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-[#0d5c3a] to-[#00c068] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] text-gray-400">
                        <span>{item.unitsSold} units sold</span>
                        <span>{item.availableUnits} in stock</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setDigestModalCategory("MERCHANDISING")}
                className="w-full py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 cursor-pointer"
              >
                View Merchandising &amp; Gems Digest →
              </button>
            </div>
          </div>
        </section>
      )}

      {/* ==========================================================================
          SECTION 1: FINANCIAL & CASH-FLOW HEALTH (DECIMAL-SAFE VIA MONEY.TS)
         ========================================================================== */}
      {showSection("PROFITABILITY") && (
        <section data-tour="analytics-pillar-1" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-gray-900 text-white text-[10px] font-extrabold uppercase">
                  Pillar 1
                </span>
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  Financial &amp; Cash-Flow Health — &ldquo;Am I
                  Profitable?&rdquo;
                </h2>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Strict integer-kobo reconciliation of PAID orders, bank-settled
                liquid cash vs. escrow holds, reseller markups, and RTO losses.
              </p>
            </div>
            {onNavigateToPayments && (
              <button
                onClick={onNavigateToPayments}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-900 cursor-pointer self-start sm:self-center"
              >
                Open Monnify Split Ledger →
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: GMV vs Net Realized Revenue */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    GMV vs. Net Realized
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {financialHealth.paidOrdersCount} PAID
                  </span>
                </div>
                <div className="text-2xl font-extrabold text-gray-900 mt-2">
                  {formatKoboToNaira(financialHealth.totalGmvKobo)}
                </div>
                <div className="text-xs font-bold text-emerald-700 mt-0.5">
                  Net Realized:{" "}
                  {formatKoboToNaira(financialHealth.netRealizedRevenueKobo)}
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-gray-100 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">
                    Direct Retail Sales ({financialHealth.directSharePercent}%)
                  </span>
                  <span className="font-bold text-gray-900">
                    {formatKoboToNaira(financialHealth.directRetailGmvKobo)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">
                    Wholesale / Dropship (
                    {financialHealth.wholesaleSharePercent}%)
                  </span>
                  <span className="font-bold text-gray-800">
                    {formatKoboToNaira(
                      financialHealth.wholesaleDropshipGmvKobo,
                    )}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden flex">
                  <div
                    className="h-full bg-emerald-700"
                    style={{ width: `${financialHealth.directSharePercent}%` }}
                  />
                  <div
                    className="h-full bg-gray-700"
                    style={{
                      width: `${financialHealth.wholesaleSharePercent}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Card 2: Liquid Withdrawable Cash vs Trust-Held Funds */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Liquid vs. Trust-Held
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                    Escrow Split
                  </span>
                </div>
                <div className="text-2xl font-extrabold text-emerald-700 mt-2">
                  {formatKoboToNaira(financialHealth.liquidWithdrawableKobo)}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  Settled to Bank ({financialHealth.deliveredOrdersCount}{" "}
                  DELIVERED)
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-gray-100 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-gray-700 font-semibold">
                    Trust-Held (Awaiting Delivery)
                  </span>
                  <span className="font-extrabold text-gray-900">
                    {formatKoboToNaira(financialHealth.trustHeldEscrowKobo)}
                  </span>
                </div>
                <div className="text-[11px] text-gray-400">
                  {financialHealth.awaitingDeliveryCount} orders awaiting
                  DELIVERED webhook confirmation
                </div>
                <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-full bg-emerald-700 rounded-full"
                    style={{ width: `${financialHealth.liquidSharePercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Card 3: Reseller Margin & Split Breakdown */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Reseller Margin &amp; Splits
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                    {workspaceRole === "reseller"
                      ? "Your Markup"
                      : "Network Splits"}
                  </span>
                </div>
                <div className="text-2xl font-extrabold text-gray-900 mt-2">
                  {formatKoboToNaira(financialHealth.netResellerEarnedKobo)}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  Net markup earned (Reseller − Vendor Cost)
                </div>
              </div>

              <div className="space-y-1.5 pt-3 border-t border-gray-100 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Gross Markup Spread</span>
                  <span className="font-semibold text-gray-800">
                    {formatKoboToNaira(financialHealth.resellerGrossMarkupKobo)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Platform Split Fees</span>
                  <span className="font-semibold text-rose-600">
                    -{formatKoboToNaira(financialHealth.platformSplitFeeKobo)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-gray-50">
                  <span className="text-gray-700 font-semibold">
                    Pending Commissions
                  </span>
                  <span className="font-extrabold text-gray-900">
                    {formatKoboToNaira(financialHealth.pendingCommissionsKobo)}
                  </span>
                </div>
              </div>
            </div>

            {/* Card 4: Refund & Return-to-Origin (RTO) Loss Ledger */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Refund &amp; RTO Loss Ledger
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                    {financialHealth.cancelledRtoCount} RTO Packages
                  </span>
                </div>
                <div className="text-2xl font-extrabold text-rose-700 mt-2">
                  {formatKoboToNaira(financialHealth.totalRtoLossKobo)}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  Total rejected package &amp; reverse logistics impact
                </div>
              </div>

              <div className="space-y-1.5 pt-3 border-t border-gray-100 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">
                    Cancelled / Rejected Value
                  </span>
                  <span className="font-semibold text-gray-800">
                    {formatKoboToNaira(financialHealth.rtoCancelledValueKobo)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">
                    Return Shipping Deductions
                  </span>
                  <span className="font-bold text-rose-700">
                    -
                    {formatKoboToNaira(
                      financialHealth.returnShippingDeductionsKobo,
                    )}
                  </span>
                </div>
                <div className="text-[11px] text-emerald-700 font-medium pt-1">
                  ✓ Pre-paid Monnify escrow prevents COD rejection losses
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ==========================================================================
          SECTION 2: SALES FUNNEL & CONVERSATIONAL CONVERSION METRICS
         ========================================================================== */}
      {showSection("FUNNEL") && (
        <section data-tour="analytics-pillar-2" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-gray-900 text-white text-[10px] font-extrabold uppercase">
                  Pillar 2
                </span>
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  Sales Funnel &amp; Conversational Conversion — &ldquo;Where
                  Are Customers Dropping Off?&rdquo;
                </h2>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Origin channel attribution, 15-minute inventory lock conversion
                funnel, expired cart abandonment, and offline Co-Pilot rescues.
              </p>
            </div>
          </div>

          {/* 5-Origin Channel Attribution Breakdown */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
            {funnelAndChannels.channels.map((ch) => {
              const isSelected = activeChannelFilter === ch.id;
              return (
                <div
                  key={ch.id}
                  onClick={() =>
                    setActiveChannelFilter(isSelected ? "ALL" : ch.id)
                  }
                  className={`bg-white p-4 rounded-2xl border transition-all cursor-pointer flex flex-col justify-between space-y-3 ${
                    isSelected
                      ? "border-emerald-600 ring-2 ring-emerald-500/20 shadow-md"
                      : "border-gray-200/80 hover:border-gray-300 shadow-2xs"
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${ch.badgeClass}`}
                      >
                        <span>{ch.icon}</span>
                        <span>{ch.shortLabel}</span>
                      </span>
                      <span className="text-xs font-extrabold text-gray-900">
                        {ch.sharePercent}%
                      </span>
                    </div>

                    <div>
                      <div className="text-lg font-extrabold text-gray-900">
                        {formatKoboToNaira(ch.baseRevenueKobo)}
                      </div>
                      <div className="text-[11px] text-gray-500">
                        {ch.baseOrders} paid · {ch.convRate}% conv.
                      </div>
                    </div>

                    <div className="w-full h-1.5 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className={`h-full ${ch.barClass} rounded-full`}
                        style={{ width: `${Math.max(6, ch.sharePercent)}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-gray-100">
                    <div className="text-[10px] font-bold uppercase text-gray-400">
                      Top Mover
                    </div>
                    <div className="text-[11px] font-semibold text-gray-800 truncate">
                      {ch.topSku}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Chat-to-Checkout Conversion Funnel & Inactivity Co-Pilot Performance */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* 4-Stage Chat-to-Checkout Conversion Funnel */}
            <div className="lg:col-span-2 bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/90 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-gray-900">
                    Chat-to-Checkout Conversion &amp; 15-Min Reservation Lock
                    Funnel
                  </h3>
                  <p className="text-xs text-gray-500">
                    Tracks buyer progression from #CL-CODE / photo inquiry to
                    Monnify dynamic NUBAN settlement
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-gray-100 text-gray-800">
                  {funnelAndChannels.funnel.lockToPaidPct}% Lock-to-Paid
                </span>
              </div>

              <div className="space-y-3 pt-1">
                {/* Stage 1 */}
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/70 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-gray-900">
                      1. Product Inquiries &amp; #CL-CODE Triggers Received
                    </span>
                    <span className="font-extrabold text-gray-900 text-sm">
                      {funnelAndChannels.funnel.totalInquiriesTriggered}{" "}
                      inquiries (100%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-gray-200 overflow-hidden">
                    <div className="h-full bg-gray-700 rounded-full w-full" />
                  </div>
                  <div className="text-[11px] text-gray-500">
                    Includes WhatsApp pHash status matches, IG story replies,
                    and #CL-CODE keyword DMs
                  </div>
                </div>

                {/* Stage 2 */}
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/70 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-gray-900">
                      2. 15-Minute Inventory Reservation Locks Initiated
                      (RESERVED)
                    </span>
                    <span className="font-extrabold text-gray-900 text-sm">
                      {funnelAndChannels.funnel.reservationsLocked} locks (
                      {funnelAndChannels.funnel.inquiryToLockPct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-gray-200 overflow-hidden">
                    <div
                      className="h-full bg-gray-800 rounded-full"
                      style={{
                        width: `${funnelAndChannels.funnel.inquiryToLockPct}%`,
                      }}
                    />
                  </div>
                  <div className="text-[11px] text-gray-500">
                    Atomic stock hold + 10-digit Monnify Dynamic NUBAN issued to
                    buyer thread
                  </div>
                </div>

                {/* Stage 3 */}
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-950">
                      3. Verified Monnify Payments Completed (PAID)
                    </span>
                    <span className="font-extrabold text-emerald-800 text-sm">
                      {funnelAndChannels.funnel.verifiedMonnifyPaid} paid (
                      {funnelAndChannels.funnel.lockToPaidPct}% of locks)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-emerald-200/80 overflow-hidden">
                    <div
                      className="h-full bg-[#0d5c3a] rounded-full"
                      style={{
                        width: `${funnelAndChannels.funnel.lockToPaidPct}%`,
                      }}
                    />
                  </div>
                  <div className="text-[11px] text-emerald-800">
                    HMAC-SHA512 verified bank transfer reconciled &amp; waybill
                    generated
                  </div>
                </div>

                {/* Stage 4: Abandonment / Expired Lock Rate */}
                <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                      <span>⏱️</span>
                      <span>
                        Cart Abandonment / Expired 15-Minute Lock Rate:{" "}
                        {funnelAndChannels.funnel.expiredLockRate}%
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      {funnelAndChannels.funnel.expiredLocksCount} orders timed
                      out after 15 minutes without payment. Inventory was
                      automatically released back to active catalog stock.
                    </p>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white text-gray-700 border border-gray-200 shrink-0">
                    Auto-Restocked ✓
                  </span>
                </div>
              </div>
            </div>

            {/* Inactivity Co-Pilot Performance Card */}
            <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/90 shadow-2xs flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                    60s Idle Takeover Engine
                  </span>
                  <span className="text-lg">🤖</span>
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">
                    Inactivity Co-Pilot Performance
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">
                    Measures leads rescued and orders closed autonomously when
                    the store owner is offline or busy for &gt;60 seconds.
                  </p>
                </div>

                <div className="space-y-2.5 pt-2">
                  <div className="bg-gray-50 rounded-xl p-3 border border-gray-200/80">
                    <div className="text-[11px] text-gray-500">
                      Autonomous Revenue Closed
                    </div>
                    <div className="text-2xl font-extrabold text-emerald-700 mt-0.5">
                      {formatKoboToNaira(
                        funnelAndChannels.copilot.copilotAutonomousRevenueKobo,
                      )}
                    </div>
                    <div className="text-[11px] text-gray-600 font-semibold mt-0.5">
                      {funnelAndChannels.copilot.autonomousSharePct}% of total
                      store GMV
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-gray-50 rounded-xl p-3 border border-gray-200/80">
                      <div className="text-[10px] text-gray-500 uppercase font-bold">
                        Offline Inquiries
                      </div>
                      <div className="text-lg font-extrabold text-gray-900 mt-0.5">
                        {funnelAndChannels.copilot.offlineInquiriesHandled}
                      </div>
                      <div className="text-[10px] text-gray-400">
                        Handled while idle
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-xl p-3 border border-gray-200/80">
                      <div className="text-[10px] text-gray-500 uppercase font-bold">
                        Leads Rescued
                      </div>
                      <div className="text-lg font-extrabold text-emerald-700 mt-0.5">
                        {funnelAndChannels.copilot.leadsSavedFromDropoff}
                      </div>
                      <div className="text-[10px] text-gray-400">
                        Saved from drop-off
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                <span className="text-gray-500">
                  Avg. Idle Takeover Latency
                </span>
                <span className="font-extrabold text-gray-900">
                  60.0s Zero-Drop
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ==========================================================================
          SECTION 3: MERCHANDISING & PREDICTIVE PRODUCT INTELLIGENCE
         ========================================================================== */}
      {showSection("MERCHANDISING") && (
        <section data-tour="analytics-pillar-3" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-gray-900 text-white text-[10px] font-extrabold uppercase">
                  Pillar 3
                </span>
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  Merchandising &amp; Predictive Product Intelligence —
                  &ldquo;What Is Moving?&rdquo;
                </h2>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                SKU velocity, stock valuation at cost, 72-hour New Arrival
                graduation tracker (&ge;30% threshold), and Hidden Gem alerts.
              </p>
            </div>
            {onNavigateToProducts && (
              <button
                onClick={onNavigateToProducts}
                className="text-xs font-bold text-purple-700 hover:text-purple-900 cursor-pointer self-start sm:self-center"
              >
                Manage Inventory &amp; Auto-Scheduler →
              </button>
            )}
          </div>

          {/* Auto-Scheduler Story Formats & 72-Hour Promotion Tracker */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Auto-Scheduler & Story Performance Comparison */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-gray-900">
                    Auto-Scheduler &amp; Story Format Performance
                  </h3>
                  <p className="text-xs text-gray-500">
                    New Arrival Spotlights vs. 4-in-1 Best-Seller Collage Grids
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-800 border border-purple-200">
                  4-in-1 Grid Wins (+28% Reply Rate)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-900">
                      ✨ New Arrival Spotlights
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white border text-gray-700">
                      Single Hero SKU
                    </span>
                  </div>
                  <div className="text-xl font-extrabold text-gray-900">
                    {formatKoboToNaira(
                      merchandisingIntel.storyFormatComparison
                        .newArrivalSpotlights.gmvKobo,
                    )}
                  </div>
                  <div className="text-[11px] text-gray-600 space-y-1 pt-1 border-t border-gray-200/60">
                    <div className="flex justify-between">
                      <span>Story Views:</span>
                      <span className="font-bold">
                        {merchandisingIntel.storyFormatComparison.newArrivalSpotlights.views.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>DM / Status Replies:</span>
                      <span className="font-bold text-emerald-700">
                        {
                          merchandisingIntel.storyFormatComparison
                            .newArrivalSpotlights.replies
                        }{" "}
                        (
                        {
                          merchandisingIntel.storyFormatComparison
                            .newArrivalSpotlights.replyRatePct
                        }
                        )
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-950">
                      🔥 4-in-1 Best-Seller Grids
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-700 text-white">
                      Top Converter
                    </span>
                  </div>
                  <div className="text-xl font-extrabold text-emerald-900">
                    {formatKoboToNaira(
                      merchandisingIntel.storyFormatComparison
                        .bestSellerCollageGrids.gmvKobo,
                    )}
                  </div>
                  <div className="text-[11px] text-emerald-900 space-y-1 pt-1 border-t border-emerald-200/60">
                    <div className="flex justify-between">
                      <span>Story Views:</span>
                      <span className="font-bold">
                        {merchandisingIntel.storyFormatComparison.bestSellerCollageGrids.views.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>DM / Status Replies:</span>
                      <span className="font-extrabold text-emerald-800">
                        {
                          merchandisingIntel.storyFormatComparison
                            .bestSellerCollageGrids.replies
                        }{" "}
                        (
                        {
                          merchandisingIntel.storyFormatComparison
                            .bestSellerCollageGrids.replyRatePct
                        }
                        )
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 72-Hour Promotion Tracker */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-gray-900">
                    72-Hour New Arrival Promotion Tracker
                  </h3>
                  <p className="text-xs text-gray-500">
                    SKUs hitting &ge;30% inquiry-to-order conversion inside 72h
                    auto-graduate to BEST SELLER
                  </p>
                </div>
                <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200">
                  Target: &ge;30% Conv.
                </span>
              </div>

              <div className="space-y-2.5">
                {merchandisingIntel.promotionTracker.map((item) => {
                  const hitThreshold = item.conversionPct >= 30;
                  return (
                    <div
                      key={item.sku}
                      className="p-3 rounded-xl bg-gray-50 border border-gray-200/80 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-900">
                            {item.name}
                          </span>
                          <span className="font-mono text-[10px] text-gray-400">
                            {item.sku}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                            hitThreshold
                              ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                              : "bg-amber-100 text-amber-800 border border-amber-300"
                          }`}
                        >
                          {hitThreshold
                            ? `★ ${item.conversionPct}% — Auto-Graduated to BEST SELLER`
                            : `${item.conversionPct}% (${(30 - item.conversionPct).toFixed(1)}% to BEST SELLER)`}
                        </span>
                      </div>

                      <div className="w-full h-2 rounded-full bg-gray-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            hitThreshold ? "bg-emerald-600" : "bg-amber-500"
                          }`}
                          style={{
                            width: `${Math.min(100, (item.conversionPct / 35) * 100)}%`,
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-gray-500">
                        <span>
                          Window: {item.hoursElapsed}h / {item.windowHours}h
                          elapsed
                        </span>
                        <span>
                          {item.views} views → {item.inquiries} inquiries →{" "}
                          {item.orders} paid orders
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* "Hidden Gems" & Seasonal Opportunity Alerts with 1-Click Queue Trigger */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/90 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Predictive Merchandising Engine
                </span>
                <h3 className="text-base font-bold text-gray-900 mt-1">
                  &ldquo;Hidden Gems&rdquo; &amp; Seasonal Opportunity Alerts
                </h3>
                <p className="text-xs text-gray-500">
                  High-converting SKUs starved of views and slow-movers matching
                  upcoming seasonal retail peaks.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {merchandisingIntel.opportunityAlerts.map((alert) => {
                const isQueued = queuedBlastSkus.includes(alert.sku);
                return (
                  <div
                    key={alert.id}
                    className="bg-gray-50/70 border border-gray-200/80 rounded-xl p-4 flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${alert.badgeClass}`}
                        >
                          {alert.badge}
                        </span>
                        <span className="text-[11px] font-mono text-gray-400">
                          {alert.sku}
                        </span>
                      </div>
                      <div className="font-bold text-sm text-gray-900">
                        {alert.name}
                      </div>
                      <div className="text-xs font-semibold text-gray-800">
                        {alert.headline}
                      </div>
                      <p className="text-[11px] text-gray-500 leading-relaxed">
                        {alert.recommendation}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-gray-200/60 space-y-2">
                      <div className="text-[11px] text-emerald-700 font-bold">
                        Projected Impact: {alert.projectedLift}
                      </div>
                      <button
                        onClick={() =>
                          handleQueueForBlast(alert.sku, alert.name)
                        }
                        className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          isQueued
                            ? "bg-emerald-700 text-white"
                            : "bg-white text-gray-800 border border-gray-300 hover:bg-gray-100 shadow-2xs"
                        }`}
                      >
                        <span>
                          {isQueued
                            ? "✓ Queued for Next Status Blast"
                            : "⚡ 1-Click Queue for Status Blast"}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SKU Velocity & Stock Health Table */}
          <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  SKU Velocity &amp; Remaining Stock Valuation (At Cost)
                </h3>
                <p className="text-xs text-gray-500">
                  Total Remaining Inventory Valuation (At Cost):{" "}
                  <span className="font-extrabold text-gray-900">
                    {formatKoboToNaira(
                      merchandisingIntel.totalStockValuationAtCostKobo,
                    )}
                  </span>{" "}
                  · {merchandisingIntel.lowStockCount} Low/OOS Alerts
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[780px]">
                <thead className="bg-gray-50/80 border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase whitespace-nowrap">
                  <tr>
                    <th className="py-3 px-5 whitespace-nowrap">
                      SKU / Product
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">Units Sold</th>
                    <th className="py-3 px-4 whitespace-nowrap">
                      Gross Revenue
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">
                      Remaining Stock
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">
                      Stock Valuation (At Cost)
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">
                      OOS Duration
                    </th>
                    <th className="py-3 px-5 text-right whitespace-nowrap">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 whitespace-nowrap">
                  {merchandisingIntel.skuList.map((item) => (
                    <tr
                      key={item.id}
                      className="hover:bg-gray-50/60 whitespace-nowrap"
                    >
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="font-bold text-gray-900 whitespace-nowrap">
                          {item.name}
                        </div>
                        <div className="text-[10px] text-gray-400 font-mono whitespace-nowrap">
                          {item.skuCode}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-gray-900 whitespace-nowrap">
                        {item.unitsSold} units
                      </td>
                      <td className="py-3.5 px-4 font-bold text-emerald-800 whitespace-nowrap">
                        {formatKoboToNaira(item.revenueKobo)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap inline-block ${
                            item.isOutOfStock
                              ? "bg-rose-100 text-rose-800"
                              : item.isLowStock
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-50 text-emerald-800"
                          }`}
                        >
                          {item.availableUnits} units left
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-gray-800 whitespace-nowrap">
                        {formatKoboToNaira(item.stockValuationAtCostKobo)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {item.oosDurationHours > 0 ? (
                          <span className="text-rose-700 font-bold whitespace-nowrap">
                            {item.oosDurationHours}h OOS / Low
                          </span>
                        ) : (
                          <span className="text-gray-400 whitespace-nowrap">
                            0h (100% In-Stock)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <TableActionMenu
                          items={[
                            {
                              label: "Queue for Status & Story Blast",
                              icon: "⚡",
                              variant: "emerald",
                              onClick: () =>
                                handleQueueForBlast(item.skuCode, item.name),
                            },
                            ...(onNavigateToProducts
                              ? [
                                  {
                                    label: "Manage SKU in Catalog",
                                    icon: "📦",
                                    onClick: onNavigateToProducts,
                                  },
                                ]
                              : []),
                          ]}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* ==========================================================================
          SECTION 4: TRUST SCORE & DROPSHIPPING NETWORK METRICS
         ========================================================================== */}
      {showSection("TRUST") && (
        <section data-tour="analytics-pillar-4" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-gray-900 text-white text-[10px] font-extrabold uppercase">
                  Pillar 4
                </span>
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  Trust Score &amp; Dropshipping Network — &ldquo;How Close Am I
                  to Instant Payouts?&rdquo;
                </h2>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Track SLA compliance and dispute rates (&lt;2%) toward Level 2
                (0-Second Instant Split Settlement), plus Market Boost reseller
                performance.
              </p>
            </div>
          </div>

          {/* Caterlog Trust Score Progress Bar Card */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/90 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-gray-900">
                    Caterlog Trust Score &amp; Instant Payout Progression
                  </h3>
                  <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300">
                    {trustAndNetwork.currentLevel === "LEVEL_2_INSTANT"
                      ? "Level 2 Unlocked (0-Sec Instant Split)"
                      : "Level 1 Active (Dispatch Release)"}
                  </span>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  {trustAndNetwork.ordersRemainingToLevel2 > 0
                    ? `Complete ${trustAndNetwork.ordersRemainingToLevel2} more clean orders with <2% disputes to unlock Level 2 (0-Second Instant Split Settlement).`
                    : "You have unlocked Level 2 (0-Second Instant Split Settlement on Checkout)!"}
                </p>
              </div>
              <div className="text-right">
                <div className="text-2xl font-extrabold text-emerald-700">
                  {trustAndNetwork.cleanOrdersCompleted} /{" "}
                  {trustAndNetwork.level2Target}
                </div>
                <div className="text-[11px] text-gray-500">
                  Clean Orders Completed
                </div>
              </div>
            </div>

            {/* Milestone Progress Bar */}
            <div className="space-y-2">
              <div className="w-full h-3.5 rounded-full bg-gray-100 overflow-hidden p-0.5 border border-gray-200">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-[#0d5c3a] rounded-full transition-all duration-500"
                  style={{ width: `${trustAndNetwork.progressToLevel2Pct}%` }}
                />
              </div>
              <div className="grid grid-cols-3 text-[11px] font-bold text-gray-600 pt-1">
                <div>
                  <span className="text-emerald-700">
                    ✓ Tier 0: Escrow Hold
                  </span>
                  <div className="text-[10px] font-normal text-gray-400">
                    Payout on DELIVERED webhook
                  </div>
                </div>
                <div className="text-center">
                  <span className="text-emerald-700">
                    ✓ Level 1: Dispatch Release (10 Orders)
                  </span>
                  <div className="text-[10px] font-normal text-gray-400">
                    Payout on Rider Waybill Dispatch
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-gray-900">
                    ⚡ Level 2: 0-Sec Instant Split (25 Orders)
                  </span>
                  <div className="text-[10px] font-normal text-gray-400">
                    Direct Monnify Subaccount Settlement
                  </div>
                </div>
              </div>
            </div>

            {/* 3 SLA Qualification Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-gray-100">
              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/60 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase text-gray-400">
                    Fulfillment SLA Compliance
                  </div>
                  <div className="text-lg font-extrabold text-gray-900 mt-0.5">
                    {trustAndNetwork.onTimeDispatchPct}% On-Time
                  </div>
                  <div className="text-[11px] text-emerald-700 font-medium">
                    Target: &ge;95.0% within 24h
                  </div>
                </div>
                <span className="text-xl">🚚</span>
              </div>

              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/60 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase text-gray-400">
                    Dispute &amp; Refund Rate
                  </div>
                  <div className="text-lg font-extrabold text-emerald-700 mt-0.5">
                    {trustAndNetwork.disputeRatePct}% Disputes
                  </div>
                  <div className="text-[11px] text-emerald-700 font-medium">
                    Strictly &lt;2.0% threshold ✓
                  </div>
                </div>
                <span className="text-xl">🛡️</span>
              </div>

              <div className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/60 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase text-gray-400">
                    Active Reseller Reps
                  </div>
                  <div className="text-lg font-extrabold text-gray-900 mt-0.5">
                    {trustAndNetwork.activeSalesRepsCount} Mirroring Reps
                  </div>
                  <div className="text-[11px] text-gray-500 font-medium">
                    Market Boost Network
                  </div>
                </div>
                <span className="text-xl">🤝</span>
              </div>
            </div>
          </div>

          {/* Reseller Network Performance & Geofenced State/LGA Breakdown */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Top-Performing Resellers by GMV */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-gray-900">
                    Top-Performing Resellers Mirroring Your Catalog
                  </h3>
                  <p className="text-xs text-gray-500">
                    Ranked by settled GMV and automated Monnify subaccount split
                    commissions
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                {trustAndNetwork.topResellers.map((rep, idx) => (
                  <div
                    key={rep.id}
                    className="p-3.5 rounded-xl bg-gray-50 border border-gray-200/70 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-gray-100 text-gray-800 font-extrabold text-xs flex items-center justify-center shrink-0">
                        #{idx + 1}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-xs text-gray-900 truncate">
                          {rep.name}
                        </div>
                        <div className="text-[11px] text-gray-500 truncate">
                          {rep.handle} · {rep.territory}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-extrabold text-xs text-gray-900">
                        {formatKoboToNaira(rep.gmvKobo)} GMV
                      </div>
                      <div className="text-[11px] text-emerald-700 font-semibold">
                        {rep.ordersClosed} orders · Split:{" "}
                        {formatKoboToNaira(rep.resellerCommissionKobo)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Geofenced Delivery State / LGA Breakdown */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs space-y-4">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  Geofenced State &amp; LGA Delivery Breakdown
                </h3>
                <p className="text-xs text-gray-500">
                  Regional order concentration across your enabled Nigerian
                  States and LGAs
                </p>
              </div>

              <div className="space-y-3">
                {trustAndNetwork.geofencedTerritories.map((t) => (
                  <div key={t.state} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-gray-900">
                          {t.state}
                        </span>
                        <span className="text-[11px] text-gray-500 ml-1.5">
                          ({t.lgas})
                        </span>
                      </div>
                      <span className="font-extrabold text-gray-900">
                        {formatKoboToNaira(t.gmvKobo)} ({t.sharePct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className="h-full bg-[#0d5c3a] rounded-full"
                        style={{ width: `${t.sharePct}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[10px] text-gray-400">
                      <span>{t.activeReps} active sales reps in territory</span>
                      <span>{t.orders} fulfilled orders</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      <CategoryDigestModal
        digestModalCategory={digestModalCategory}
        setDigestModalCategory={setDigestModalCategory}
        timeRange={timeRange}
        financialHealth={financialHealth}
        funnelAndChannels={funnelAndChannels}
        merchandisingIntel={merchandisingIntel}
        trustAndNetwork={trustAndNetwork}
        formatKoboToNaira={formatKoboToNaira}
        handleQueueForBlast={handleQueueForBlast}
        setActiveQuestionTab={setActiveQuestionTab}
      />
    </div>
  );
}
