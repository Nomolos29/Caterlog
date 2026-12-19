"use client";

import { CheckIcon, ClockIcon } from "@/components/icons";
import type { PlatformRole, VendorAnalytics } from "@/lib/types";

export interface OverviewKpiGridProps {
  analytics: VendorAnalytics;
  workspaceRole?: PlatformRole;
  ordersCount: number;
  processingOrdersCount: number;
  onNavigateToPayments?: () => void;
  onFilterOrdersByStatus?: (status: "PENDING" | "PAID" | "PROCESSING") => void;
  onViewAllOrders?: () => void;
}

export function OverviewKpiGrid({
  analytics,
  workspaceRole,
  ordersCount,
  processingOrdersCount,
  onNavigateToPayments,
  onFilterOrdersByStatus,
  onViewAllOrders,
}: OverviewKpiGridProps) {
  const handleStatusClick = (status: "PENDING" | "PAID" | "PROCESSING") => {
    if (onFilterOrdersByStatus) onFilterOrdersByStatus(status);
    else if (onViewAllOrders) onViewAllOrders();
  };

  return (
    <div
      data-tour="overview-kpi-grid"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {/* TOTAL REVENUE */}
      <div
        onClick={onNavigateToPayments}
        className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs flex flex-col justify-between cursor-pointer hover:border-emerald-300 hover:shadow-xs transition-all group"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-400 group-hover:text-emerald-700 transition-colors">
            Total Revenue
          </span>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-sm group-hover:scale-105 transition-transform">
            ₦
          </div>
        </div>
        <div className="mt-4">
          <div className="text-2xl font-extrabold text-gray-900">
            {analytics.netProductRevenueFormatted ||
              analytics.paidGrossFormatted}
          </div>
          {ordersCount === 0 ? (
            <div className="flex items-center gap-1.5 mt-1 text-xs text-gray-400 font-normal">
              <span>Awaiting first customer payment</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 mt-1 text-[11px] font-medium text-emerald-700">
              <span>
                {workspaceRole === "reseller"
                  ? "Net profit (excl. supplier & shipping)"
                  : "Net product sales (excl. shipping)"}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* PENDING */}
      <div
        onClick={() => handleStatusClick("PENDING")}
        className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs flex flex-col justify-between cursor-pointer hover:border-amber-300 hover:shadow-xs transition-all group"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-400 group-hover:text-amber-700 transition-colors">
            Pending
          </span>
          <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center group-hover:scale-105 transition-transform">
            <ClockIcon className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-4">
          <div className="text-2xl font-extrabold text-gray-900">
            {analytics.pendingOrdersCount}
          </div>
          <div className="text-xs text-gray-500 mt-1">
            Awaiting confirmation
          </div>
        </div>
      </div>

      {/* PAID */}
      <div
        onClick={() => handleStatusClick("PAID")}
        className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs flex flex-col justify-between cursor-pointer hover:border-emerald-300 hover:shadow-xs transition-all group"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-400 group-hover:text-emerald-700 transition-colors">
            Paid
          </span>
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition-transform">
            <CheckIcon className="w-4 h-4" />
          </div>
        </div>
        <div className="mt-4">
          <div className="text-2xl font-extrabold text-gray-900">
            {analytics.paidOrdersCount}
          </div>
          <div className="text-xs text-gray-500 mt-1">Confirmed payments</div>
        </div>
      </div>

      {/* PROCESSING */}
      <div
        onClick={() => handleStatusClick("PROCESSING")}
        className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs flex flex-col justify-between cursor-pointer hover:border-blue-300 hover:shadow-xs transition-all group"
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-400 group-hover:text-blue-700 transition-colors">
            Processing
          </span>
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-105 transition-transform">
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <rect x="2" y="7" width="20" height="14" rx="2" />
              <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
            </svg>
          </div>
        </div>
        <div className="mt-4">
          <div className="text-2xl font-extrabold text-gray-900">
            {String(processingOrdersCount).padStart(2, "0")}
          </div>
          <div className="text-xs text-gray-500 mt-1">In fulfillment</div>
        </div>
      </div>
    </div>
  );
}
