"use client";

import dynamic from "next/dynamic";
import { QuickActionsBar } from "@/components/ui/overview/quick-actions-bar";
import { OverviewKpiGrid } from "@/components/ui/overview/overview-kpi-grid";
import { useOverviewState } from "@/hooks/use-overview-state";
import type { OverviewViewProps } from "@/lib/overview/overview-helpers";

const ChannelBreakdownCard = dynamic(
  () =>
    import("@/components/ui/overview/channel-breakdown-card").then(
      (m) => m.ChannelBreakdownCard,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 rounded-2xl border border-gray-100 bg-white animate-pulse" />
    ),
  },
);

const RecentOrdersTable = dynamic(
  () =>
    import("@/components/ui/overview/recent-orders-table").then(
      (m) => m.RecentOrdersTable,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-56 rounded-2xl border border-gray-100 bg-white animate-pulse" />
    ),
  },
);

export function OverviewView({
  analytics,
  vendor,
  workspaceRole,
  orders,
  products = [],
  onSelectOrder,
  onViewAllOrders,
  onNavigateToPayments,
  onFilterOrdersByStatus,
  onNavigateToProducts,
  onNavigateToNetwork,
  onNavigateToSettings,
  onOpenSimulator,
  onOpenTour,
}: OverviewViewProps) {
  const ov = useOverviewState({
    analytics,
    workspaceRole,
    orders,
    products,
  });

  return (
    <div className="space-y-6 sm:space-y-8 max-w-7xl mx-auto">
      <QuickActionsBar
        vendor={vendor}
        isReseller={ov.isReseller}
        productsCount={products.length}
        hasProducts={ov.hasProducts}
        hasOrders={ov.hasOrders}
        completedSteps={ov.completedSteps}
        onOpenTour={onOpenTour}
        onViewAllOrders={onViewAllOrders}
        onNavigateToPayments={onNavigateToPayments}
        onNavigateToProducts={onNavigateToProducts}
        onNavigateToNetwork={onNavigateToNetwork}
        onNavigateToSettings={onNavigateToSettings}
        onOpenSimulator={onOpenSimulator}
      />

      <OverviewKpiGrid
        analytics={analytics}
        workspaceRole={workspaceRole}
        ordersCount={orders.length}
        processingOrdersCount={ov.processingOrdersCount}
        onNavigateToPayments={onNavigateToPayments}
        onFilterOrdersByStatus={onFilterOrdersByStatus}
        onViewAllOrders={onViewAllOrders}
      />

      <ChannelBreakdownCard
        ordersCount={orders.length}
        period={ov.period}
        onPeriodChange={ov.setPeriod}
        revenueCurve={ov.revenueCurve}
        recentActivityOrders={ov.recentActivityOrders}
        onSelectOrder={onSelectOrder}
      />

      <RecentOrdersTable
        needsAttention={ov.needsAttention}
        onSelectOrder={onSelectOrder}
        onViewAllOrders={onViewAllOrders}
      />
    </div>
  );
}
