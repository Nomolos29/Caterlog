"use client";

import React, { useState, useMemo } from "react";
import dynamic from "next/dynamic";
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
import { ProfitabilitySection } from "../ui/analytics/profitability-section";
import { FunnelSection } from "../ui/analytics/funnel-section";
import { MerchandisingSection } from "../ui/analytics/merchandising-section";
import { TrustSection } from "../ui/analytics/trust-section";
import { AnalyticsSummarySection } from "../ui/analytics/analytics-summary-section";
import {
  useAnalyticsDerived,
  formatKoboToNaira,
  resolveDetailedOriginChannel,
  type OriginChannelId,
  type AnalyticsQuestionTab,
} from "@/hooks/use-analytics-derived";

const CategoryDigestModal = dynamic(
  () =>
    import("../modals/analytics/category-digest-modal").then((m) => ({
      default: m.CategoryDigestModal,
    })),
  { ssr: false },
);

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

  const {
    financialHealth,
    chartData,
    funnelAndChannels,
    merchandisingIntel,
    trustAndNetwork,
    handleExportCsv,
    showSection,
  } = useAnalyticsDerived({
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
    activeQuestionTab: activeQuestionTab as AnalyticsQuestionTab,
  });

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

      <AnalyticsSummarySection
        visible={activeQuestionTab === "SUMMARY"}
        financialHealth={financialHealth}
        funnelAndChannels={funnelAndChannels}
        merchandisingIntel={merchandisingIntel}
        trustAndNetwork={trustAndNetwork}
        filteredOrders={filteredOrders}
        chartData={chartData}
        chartType={chartType}
        setChartType={setChartType}
        timeRange={timeRange}
        activeChannelFilter={activeChannelFilter}
        setActiveChannelFilter={setActiveChannelFilter}
        hoveredBucketIdx={hoveredBucketIdx}
        setHoveredBucketIdx={setHoveredBucketIdx}
        formatKoboToNaira={formatKoboToNaira}
        onOpenDigest={setDigestModalCategory}
      />

      {/* ==========================================================================
          SECTION 1: FINANCIAL & CASH-FLOW HEALTH (DECIMAL-SAFE VIA MONEY.TS)
         ========================================================================== */}
      <ProfitabilitySection
        visible={showSection("PROFITABILITY")}
        financialHealth={financialHealth}
        formatKoboToNaira={formatKoboToNaira}
        workspaceRole={workspaceRole}
        onNavigateToPayments={onNavigateToPayments}
      />

      {/* ==========================================================================
          SECTION 2: SALES FUNNEL & CONVERSATIONAL CONVERSION METRICS
         ========================================================================== */}
      <FunnelSection
        visible={showSection("FUNNEL")}
        funnelAndChannels={funnelAndChannels}
        activeChannelFilter={activeChannelFilter}
        setActiveChannelFilter={setActiveChannelFilter}
        formatKoboToNaira={formatKoboToNaira}
      />

      {/* ==========================================================================
          SECTION 3: MERCHANDISING & PREDICTIVE PRODUCT INTELLIGENCE
         ========================================================================== */}
      <MerchandisingSection
        visible={showSection("MERCHANDISING")}
        merchandisingIntel={merchandisingIntel}
        formatKoboToNaira={formatKoboToNaira}
        handleQueueForBlast={handleQueueForBlast}
        queuedBlastSkus={queuedBlastSkus}
        onNavigateToProducts={onNavigateToProducts}
      />

      {/* ==========================================================================
          SECTION 4: TRUST SCORE & DROPSHIPPING NETWORK METRICS
         ========================================================================== */}
      <TrustSection
        visible={showSection("TRUST")}
        trustAndNetwork={trustAndNetwork}
        trustTier={trustTier}
        workspaceRole={workspaceRole}
        formatKoboToNaira={formatKoboToNaira}
      />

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
