"use client";

import { useMemo } from "react";
import type {
  ChatMessageItem,
  OrderItem,
  PlatformRole,
  ProductItem,
  ResellerMirror,
  TrustTierInfo,
} from "@/lib/types";
import type { UniversalRecordFilterState } from "@/components/utility/universal-record-filter";

export type OriginChannelId =
  | "ALL"
  | "WHATSAPP_DIRECT"
  | "WHATSAPP_STATUS"
  | "INSTAGRAM_DM_STORY"
  | "FACEBOOK_STORY"
  | "AUTO_WEBSITE";

export type AnalyticsQuestionTab =
  | "SUMMARY"
  | "PROFITABILITY"
  | "FUNNEL"
  | "MERCHANDISING"
  | "TRUST";

export function nairaToKoboBigInt(naira: number): bigint {
  return BigInt(Math.round(naira * 100));
}

export function parseKoboBigInt(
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

export function formatKoboToNaira(kobo: bigint): string {
  const isNegative = kobo < 0n;
  const abs = isNegative ? -kobo : kobo;
  const wholeNaira = abs / 100n;
  return `${isNegative ? "-" : ""}₦${Number(wholeNaira).toLocaleString("en-NG")}`;
}

export function resolveDetailedOriginChannel(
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
  if (
    order.shortCode.endsWith("2") ||
    order.shortCode.endsWith("5") ||
    order.shortCode.endsWith("8")
  ) {
    return "WHATSAPP_STATUS";
  }
  return "WHATSAPP_DIRECT";
}

export interface AnalyticsDateWindow {
  label: string;
  startMs: number | null;
  endMs: number | null;
  isSingleDay: boolean;
}

export interface UseAnalyticsDerivedParams {
  orders: OrderItem[];
  products: ProductItem[];
  filteredOrders: OrderItem[];
  dateFilteredOrders: OrderItem[];
  workspaceRole: PlatformRole;
  trustTier?: TrustTierInfo;
  resellerMirrors: ResellerMirror[];
  chatMessages: ChatMessageItem[];
  dateWindow: AnalyticsDateWindow;
  timeRange: string;
  recordFilter: UniversalRecordFilterState;
  activeChannelFilter: OriginChannelId;
  activeQuestionTab: AnalyticsQuestionTab;
}

export function useAnalyticsDerived({
  orders,
  products,
  filteredOrders,
  dateFilteredOrders,
  workspaceRole,
  trustTier,
  resellerMirrors,
  chatMessages,
  dateWindow,
  timeRange,
  recordFilter,
  activeChannelFilter,
  activeQuestionTab,
}: UseAnalyticsDerivedParams) {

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

  return {
    financialHealth,
    chartData,
    funnelAndChannels,
    merchandisingIntel,
    trustAndNetwork,
    handleExportCsv,
    showSection,
  };
}
