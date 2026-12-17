"use client";

import { WhatsAppBadgeIcon } from "@/components/icons";
import { StatusBadge } from "@/components/utility";
import type { OrderItem } from "@/lib/types";
import {
  OVERVIEW_PERIODS,
  type OverviewPeriod,
  type OverviewRevenueCurve,
} from "@/lib/overview/overview-helpers";

export interface ChannelBreakdownCardProps {
  ordersCount: number;
  period: OverviewPeriod;
  onPeriodChange: (period: OverviewPeriod) => void;
  revenueCurve: OverviewRevenueCurve;
  recentActivityOrders: OrderItem[];
  onSelectOrder?: (order: OrderItem) => void;
}

export function ChannelBreakdownCard({
  ordersCount,
  period,
  onPeriodChange,
  revenueCurve,
  recentActivityOrders,
  onSelectOrder,
}: ChannelBreakdownCardProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left 2 Cols: Revenue Summary Chart */}
      <div className="lg:col-span-2 bg-white p-5 sm:p-6 rounded-2xl border border-gray-100 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-gray-900">
              Revenue Summary
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Daily performance tracking
            </p>
          </div>
          <div className="flex items-center bg-gray-50 p-1 rounded-xl border border-gray-100 text-xs font-semibold">
            {OVERVIEW_PERIODS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onPeriodChange(p)}
                className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                  period === p
                    ? "bg-emerald-600 text-white shadow-2xs"
                    : "text-gray-500 hover:text-gray-900"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Revenue Chart or Clean Zero State */}
        {ordersCount === 0 ? (
          <div className="my-8 py-10 flex flex-col items-center justify-center text-center px-4">
            <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-4 text-2xl font-bold ring-8 ring-emerald-500/[0.04]">
              📈
            </div>
            <h3 className="text-lg font-extrabold text-gray-900 tracking-tight">
              No Sales Curve Recorded Yet
            </h3>
            <p className="text-xs sm:text-sm text-gray-500 mt-1.5 max-w-md leading-relaxed font-normal">
              As buyers purchase products via your WhatsApp Co-Pilot or checkout
              links, daily revenue and volume curves will graph here
              automatically.
            </p>
            <div className="mt-8 w-full border-b border-dashed border-gray-200 relative">
              <span className="absolute -top-3 left-0 text-[10px] font-mono text-gray-400 bg-white pr-2">
                ₦0.00
              </span>
            </div>
            <div className="w-full flex justify-between text-[10px] font-semibold text-gray-300 mt-2 px-1">
              <span>Day 1</span>
              <span>Day 7</span>
              <span>Day 14</span>
              <span>Day 21</span>
              <span>Day 30</span>
            </div>
          </div>
        ) : (
          <div className="my-5 relative w-full">
            <div className="h-44 w-full relative">
              <svg
                className="w-full h-full block"
                viewBox="0 0 1000 160"
                preserveAspectRatio="none"
                fill="none"
              >
                <defs>
                  <linearGradient
                    id="overviewRevGrad"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#0d5c3a" stopOpacity="0.26" />
                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {[30, 75, 120].map((gy) => (
                  <line
                    key={gy}
                    x1="0"
                    y1={gy}
                    x2="1000"
                    y2={gy}
                    stroke="#F1F5F9"
                    strokeDasharray="6 6"
                    vectorEffect="non-scaling-stroke"
                  />
                ))}
                <path
                  d={revenueCurve.areaPath}
                  fill="url(#overviewRevGrad)"
                />
                <path
                  d={revenueCurve.linePath}
                  stroke="#0d5c3a"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
              {revenueCurve.coords.map((c, idx) => (
                <div
                  key={idx}
                  title={`${c.label}: ₦${c.val.toLocaleString()}`}
                  style={{ left: `${c.pctX}%`, top: `${c.pctY}%` }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white border-2 border-[#0d5c3a] shadow-2xs hover:scale-125 transition-transform cursor-pointer"
                />
              ))}
            </div>

            <div className="flex justify-between text-[10px] font-semibold text-gray-400 mt-3">
              {revenueCurve.coords.map((c, idx) => (
                <span key={idx}>{c.label}</span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right 1 Col: Recent Activity */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-100 shadow-2xs flex flex-col justify-between">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-gray-900">Recent Activity</h2>
          <StatusBadge label="Live" tone="emerald" />
        </div>

        <div className="space-y-3 flex-1 flex flex-col justify-center">
          {recentActivityOrders.length === 0 ? (
            <div className="py-10 text-center flex flex-col items-center justify-center px-2">
              <div className="w-14 h-14 rounded-3xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-3 text-xl font-bold ring-8 ring-emerald-500/[0.04]">
                ⚡
              </div>
              <p className="text-base font-extrabold text-gray-900 tracking-tight">
                No activity yet
              </p>
              <p className="text-xs text-gray-400 mt-1.5 max-w-[220px] leading-relaxed">
                Incoming orders, buyer WhatsApp conversations, and Monnify
                escrow payments will appear here in real time.
              </p>
            </div>
          ) : (
            recentActivityOrders.map((o, idx) => (
              <div
                key={o.id || idx}
                onClick={() => onSelectOrder?.(o)}
                className="flex items-start gap-3 p-2 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 shrink-0 flex items-center justify-center text-xs font-bold mt-0.5">
                  <WhatsAppBadgeIcon className="w-4 h-4" />
                </div>
                <div className="text-xs min-w-0 flex-1">
                  <div className="text-gray-900 truncate">
                    <span className="font-semibold">{o.customerName}</span>{" "}
                    ordered{" "}
                    <span className="font-medium">
                      {o.items && o.items.length > 1
                        ? `${o.items.length} items (${o.items[0].productName} + ${o.items.length - 1} more)`
                        : `${o.productName}${o.variantName ? ` (${o.variantName})` : ""}`}
                    </span>
                  </div>
                  <div className="text-gray-400 text-[11px] mt-0.5 flex items-center gap-1.5">
                    <span>{o.shortCode}</span>
                    <span>•</span>
                    <span className="font-medium text-gray-700">
                      {o.totalAmountFormatted}
                    </span>
                    <span>•</span>
                    <span
                      className={
                        o.status === "PAID"
                          ? "text-emerald-600 font-semibold"
                          : "text-amber-600 font-medium"
                      }
                    >
                      {o.status}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
