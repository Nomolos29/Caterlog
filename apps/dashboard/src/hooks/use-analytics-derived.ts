"use client";

import { useMemo } from "react";
import {
  sanitizeChatMessages,
  sanitizeOrders,
  sanitizeProducts,
  sanitizeResellerMirrors,
} from "@/lib/api-guards";
import { useAsyncMutation } from "@/hooks/use-async";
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
  const safeOrders = useMemo(() => sanitizeOrders(orders), [orders]);
  const safeProducts = useMemo(() => sanitizeProducts(products), [products]);
  const safeFilteredOrders = useMemo(
    () => sanitizeOrders(filteredOrders),
    [filteredOrders],
  );
  const safeDateFilteredOrders = useMemo(
    () => sanitizeOrders(dateFilteredOrders),
    [dateFilteredOrders],
  );
  const safeMirrors = useMemo(
    () => sanitizeResellerMirrors(resellerMirrors),
    [resellerMirrors],
  );
  const safeChatMessages = useMemo(
    () => sanitizeChatMessages(chatMessages),
    [chatMessages],
  );

  const financialHealth = useMemo(
    () => computeFinancialHealth(safeFilteredOrders),
    [safeFilteredOrders],
  );

  const funnelAndChannels = useMemo(
    () =>
      computeFunnelAndChannels(
        safeDateFilteredOrders,
        safeProducts,
        safeChatMessages,
      ),
    [safeDateFilteredOrders, safeProducts, safeChatMessages],
  );

  const merchandisingIntel = useMemo(
    () => computeMerchandisingIntel(safeProducts, safeFilteredOrders),
    [safeProducts, safeFilteredOrders],
  );

  const trustAndNetwork = useMemo(
    () =>
      computeTrustAndNetwork(
        trustTier,
        financialHealth,
        safeOrders,
        safeFilteredOrders,
        safeMirrors,
      ),
    [trustTier, financialHealth, safeOrders, safeFilteredOrders, safeMirrors],
  );

  const chartData = useMemo(
    () =>
      computeChartData({
        recordFilter,
        dateWindow,
        filteredOrders: safeFilteredOrders,
        activeChannelFilter,
        channels: funnelAndChannels.channels,
        financialHealth,
        workspaceRole,
      }),
    [
      recordFilter,
      dateWindow,
      safeFilteredOrders,
      activeChannelFilter,
      funnelAndChannels.channels,
      financialHealth,
      workspaceRole,
    ],
  );

  const exportCsvMutation = useAsyncMutation(
    async () => {
      const { exportAnalyticsCsv } = await import("@/lib/analytics/export-csv");
      exportAnalyticsCsv({
        timeRange,
        financialHealth,
        funnelAndChannels,
        merchandisingIntel,
        trustAndNetwork,
      });
    },
    {
      fallbackErrorMessage: "Failed to export analytics CSV.",
    },
  );

  const showSection = (
    sec: "PROFITABILITY" | "FUNNEL" | "MERCHANDISING" | "TRUST",
  ) => activeQuestionTab === sec;

  return {
    financialHealth,
    chartData,
    funnelAndChannels,
    merchandisingIntel,
    trustAndNetwork,
    handleExportCsv: () => void exportCsvMutation.run(),
    exportingCsv: exportCsvMutation.loading,
    showSection,
  };
}
