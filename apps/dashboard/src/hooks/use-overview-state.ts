"use client";

import { useMemo, useState } from "react";
import { isResellerRole } from "@/lib/types";
import type {
  OrderItem,
  PlatformRole,
  ProductItem,
  VendorAnalytics,
} from "@/lib/types";
import {
  buildOverviewRevenueCurve,
  type OverviewPeriod,
} from "@/lib/overview/overview-helpers";

interface UseOverviewStateParams {
  analytics: VendorAnalytics;
  workspaceRole?: PlatformRole;
  orders: OrderItem[];
  products: ProductItem[];
}

export function useOverviewState({
  analytics,
  workspaceRole,
  orders,
  products,
}: UseOverviewStateParams) {
  const isReseller = isResellerRole(workspaceRole);
  const [period, setPeriod] = useState<OverviewPeriod>("Today");

  const pendingOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.status === "PENDING_PAYMENT" || o.status === "PARTIALLY_PAID",
      ),
    [orders],
  );

  const processingOrders = useMemo(
    () =>
      orders.filter(
        (o) => o.status === "PROCESSING" || o.status === "OUT_FOR_DELIVERY",
      ),
    [orders],
  );

  const hasProducts = products.length > 0;
  const hasOrders = orders.length > 0 || analytics.paidOrdersCount > 0;
  const completedSteps = 1 + (hasProducts ? 1 : 0) + (hasOrders ? 1 : 0);

  const needsAttention = useMemo(
    () => pendingOrders.slice(0, 5),
    [pendingOrders],
  );

  const recentActivityOrders = useMemo(() => orders.slice(0, 5), [orders]);

  const revenueCurve = useMemo(
    () => buildOverviewRevenueCurve(orders, period, workspaceRole),
    [orders, period, workspaceRole],
  );

  return {
    isReseller,
    period,
    setPeriod,
    processingOrdersCount: processingOrders.length,
    hasProducts,
    hasOrders,
    completedSteps,
    needsAttention,
    recentActivityOrders,
    revenueCurve,
  };
}
