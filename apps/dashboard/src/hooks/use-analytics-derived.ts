"use client";

import { useCallback, useMemo } from "react";
import type {
  ChatMessageItem,
  OrderItem,
  PlatformRole,
  ProductItem,
  ResellerMirror,
  TrustTierInfo,
} from "@/lib/types";
import type { UniversalRecordFilterState } from "@/components/utility/universal-record-filter";
import { computeChartData } from "@/lib/analytics/chart-series";
import { computeFinancialHealth } from "@/lib/analytics/financial-health";
import { computeFunnelAndChannels } from "@/lib/analytics/funnel-channels";
import {
  type AnalyticsDateWindow,
  type AnalyticsQuestionTab,
  type OriginChannelId,
} from "@/lib/analytics/kobo";
import { computeMerchandisingIntel } from "@/lib/analytics/merchandising";
import { computeTrustAndNetwork } from "@/lib/analytics/trust-network";

export {
  nairaToKoboBigInt,
  parseKoboBigInt,
  formatKoboToNaira,
  resolveDetailedOriginChannel,
  type OriginChannelId,
  type AnalyticsQuestionTab,
  type AnalyticsDateWindow,
} from "@/lib/analytics/kobo";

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
  const financialHealth = useMemo(
    () => computeFinancialHealth(filteredOrders),
    [filteredOrders],
  );

  const funnelAndChannels = useMemo(
    () => computeFunnelAndChannels(dateFilteredOrders, products, chatMessages),
    [dateFilteredOrders, products, chatMessages],
  );

  const merchandisingIntel = useMemo(
    () => computeMerchandisingIntel(products, filteredOrders),
    [products, filteredOrders],
  );

  const trustAndNetwork = useMemo(
    () =>
      computeTrustAndNetwork(
        trustTier,
        financialHealth,
        orders,
        filteredOrders,
        resellerMirrors,
      ),
    [trustTier, financialHealth, orders, filteredOrders, resellerMirrors],
  );

  const chartData = useMemo(
    () =>
      computeChartData({
        recordFilter,
        dateWindow,
        filteredOrders,
        activeChannelFilter,
        channels: funnelAndChannels.channels,
        financialHealth,
        workspaceRole,
      }),
    [
      recordFilter,
      dateWindow,
      filteredOrders,
      activeChannelFilter,
      funnelAndChannels.channels,
      financialHealth,
      workspaceRole,
    ],
  );

  const handleExportCsv = useCallback(() => {
    void import("@/lib/analytics/export-csv").then(({ exportAnalyticsCsv }) => {
      exportAnalyticsCsv({
        timeRange,
        financialHealth,
        funnelAndChannels,
        merchandisingIntel,
        trustAndNetwork,
      });
    });
  }, [
    timeRange,
    financialHealth,
    funnelAndChannels,
    merchandisingIntel,
    trustAndNetwork,
  ]);

  const showSection = (
    sec: "PROFITABILITY" | "FUNNEL" | "MERCHANDISING" | "TRUST",
  ) => activeQuestionTab === sec;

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
