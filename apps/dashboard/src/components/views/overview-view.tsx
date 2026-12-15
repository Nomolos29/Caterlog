import React, { useState } from "react";
import type {
  VendorAnalytics,
  OrderItem,
  VendorProfile,
  ProductItem,
  PlatformRole,
} from "@/lib/types";
import { isResellerRole } from "@/lib/types";
import { ClockIcon, CheckIcon, WhatsAppBadgeIcon } from "../icons";
import { TableActionMenu } from "../utility/table-action-menu";
import { ViewTitleHeading } from "../utility";

interface OverviewViewProps {
  analytics: VendorAnalytics;
  vendor: VendorProfile;
  workspaceRole?: PlatformRole;
  orders: OrderItem[];
  products?: ProductItem[];
  onSelectOrder?: (order: OrderItem) => void;
  onViewAllOrders?: () => void;
  onNavigateToPayments?: () => void;
  onFilterOrdersByStatus?: (status: "PENDING" | "PAID" | "PROCESSING") => void;
  onNavigateToProducts?: () => void;
  onNavigateToNetwork?: () => void;
  onNavigateToSettings?: (
    tab?: "setup" | "conversations" | "detail" | "shipping" | "general",
  ) => void;
  onOpenSimulator?: () => void;
  onOpenTour?: () => void;
}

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
  const isReseller = isResellerRole(workspaceRole);
  const [period, setPeriod] = useState<"Today" | "7D" | "30D" | "1Y">("Today");

  // Derive counts based on orders
  const pendingOrders = orders.filter(
    (o) => o.status === "PENDING_PAYMENT" || o.status === "PARTIALLY_PAID",
  );
  const paidOrders = orders.filter((o) => o.status === "PAID");
  const processingOrders = orders.filter(
    (o) => o.status === "PROCESSING" || o.status === "OUT_FOR_DELIVERY",
  );

  // Onboarding Checklist progress
  const hasProducts = products.length > 0;
  const hasOrders = orders.length > 0 || analytics.paidOrdersCount > 0;
  const completedSteps = 1 + (hasProducts ? 1 : 0) + (hasOrders ? 1 : 0);

  // Needs Attention: Unpaid or recently active pending orders
  const needsAttention = pendingOrders.slice(0, 5);

  return (
    <div className="space-y-6 sm:space-y-8 max-w-7xl mx-auto">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <ViewTitleHeading
          size="lg"
          titleHeading={"Good morning, " + vendor.businessName + "."}
          description={"Here's what's happening with your business today."}
        />
        <div className="flex items-center gap-2">
          {onOpenTour && (
            <button
              onClick={onOpenTour}
              className="text-xs font-semibold px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 hover:bg-emerald-100 transition-colors shadow-2xs flex items-center gap-1.5 cursor-pointer active:scale-95"
              title="Learn how the Overview &amp; Co-Pilot setup works"
            >
              <span>🧭</span>
              <span className="hidden sm:inline">Overview Guide</span>
              <span className="sm:hidden">Guide</span>
            </button>
          )}
          <button
            onClick={onViewAllOrders}
            className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition-colors shadow-2xs"
          >
            Manage Orders
          </button>
          <button
            onClick={onNavigateToPayments}
            className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-[#0d5c3a] text-white hover:bg-[#0b4b2f] transition-colors shadow-2xs"
          >
            View Settlements
          </button>
        </div>
      </div>

      {/* Onboarding Checklist for newly connected WhatsApp Business account */}
      {completedSteps < 3 && (
        <div
          data-tour="overview-onboarding"
          className="bg-gradient-to-r from-emerald-950 via-[#0d5c3a] to-emerald-900 text-white rounded-3xl p-6 sm:p-8 shadow-sm space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-800/80 text-emerald-200 text-xs font-semibold mb-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span>
                  WhatsApp Business Connected:{" "}
                  {vendor.whatsappPhone || "+234 Active"}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold">
                Welcome to Caterlog, {vendor.businessName}!
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 max-w-xl">
                Your store and AI Sales Co-Pilot are ready. Complete these setup
                steps to start receiving automated orders and verified Monnify
                bank transfers.
              </p>
            </div>
            <div className="text-left sm:text-right">
              <span className="text-3xl font-black text-emerald-300">
                {completedSteps}/3
              </span>
              <div className="text-[11px] text-emerald-200 uppercase tracking-wider font-bold">
                Setup Completed
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {/* Step 1: WhatsApp Connected -> Links to Co-Pilot Setup */}
            <div
              onClick={() => onNavigateToSettings?.("setup")}
              className="bg-white/10 hover:bg-white/15 active:scale-[0.99] transition-all cursor-pointer backdrop-blur-xs rounded-2xl p-4 border border-white/15 space-y-2 group shadow-xs hover:border-emerald-300/50"
              title="Configure Sales Co-Pilot & WhatsApp settings"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">
                  Step 1 · Ready
                </span>
                <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold shadow-xs">
                  ✓
                </span>
              </div>
              <div className="font-bold text-sm text-white group-hover:text-emerald-200 transition-colors flex items-center justify-between">
                <span>WhatsApp Connected</span>
                <span className="text-xs text-emerald-300 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                  →
                </span>
              </div>
              <p className="text-xs text-emerald-100/80">
                Coexistence engine connected. Tap to manage Co-Pilot auto-pilot
                rules and away hours.
              </p>
            </div>

            {/* Step 2: Add Products or Mirror Wholesale Catalog */}
            <div
              onClick={
                isReseller
                  ? onNavigateToNetwork || onNavigateToProducts
                  : onNavigateToProducts
              }
              className="bg-white/10 hover:bg-white/15 active:scale-[0.99] transition-all cursor-pointer backdrop-blur-xs rounded-2xl p-4 border border-white/15 space-y-2 group shadow-xs hover:border-amber-300/50"
              title={
                isReseller
                  ? "Mirror products from wholesale suppliers"
                  : "Manage and add store products"
              }
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-bold uppercase tracking-wider ${hasProducts ? "text-emerald-300" : "text-amber-300"}`}
                >
                  {hasProducts ? "Step 2 · Done" : "Step 2 · Action Required"}
                </span>
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shadow-xs ${
                    hasProducts
                      ? "bg-emerald-500 text-white"
                      : "bg-amber-400 text-gray-900"
                  }`}
                >
                  {hasProducts ? "✓" : "2"}
                </span>
              </div>
              <div className="font-bold text-sm text-white group-hover:text-amber-200 transition-colors flex items-center justify-between">
                <span>
                  {isReseller
                    ? "Mirror Supplier Products"
                    : "Add Store Products"}
                </span>
                <span className="text-xs text-amber-300 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                  →
                </span>
              </div>
              <p className="text-xs text-emerald-100/80">
                {isReseller
                  ? hasProducts
                    ? `${products.length} supplier items mirrored. Tap to adjust your retail markup prices.`
                    : "Connect with verified Nigerian suppliers and mirror products with zero inventory capital."
                  : hasProducts
                    ? `${products.length} products published. Tap to add more items, edit prices, or sync catalog.`
                    : "Add items with prices and stock so Co-Pilot knows what to sell."}
              </p>
            </div>

            {/* Step 3: Test Co-Pilot -> Opens Live Omnichannel Simulator */}
            <div
              onClick={onOpenSimulator}
              className="bg-white/10 hover:bg-white/15 active:scale-[0.99] transition-all cursor-pointer backdrop-blur-xs rounded-2xl p-4 border border-white/15 space-y-2 group shadow-xs hover:border-emerald-300/50"
              title="Open Omnichannel Chat Simulator (WhatsApp, Instagram & Facebook)"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-bold uppercase tracking-wider ${hasOrders ? "text-emerald-300" : "text-emerald-200/70"}`}
                >
                  {hasOrders ? "Step 3 · Verified" : "Step 3 · Verification"}
                </span>
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shadow-xs ${
                    hasOrders
                      ? "bg-emerald-500 text-white"
                      : "bg-white/20 text-white"
                  }`}
                >
                  {hasOrders ? "✓" : "3"}
                </span>
              </div>
              <div className="font-bold text-sm text-white group-hover:text-emerald-200 transition-colors flex items-center justify-between">
                <span>Test Omnichannel Checkout</span>
                <span className="text-xs text-emerald-300 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">
                  →
                </span>
              </div>
              <p className="text-xs text-emerald-100/80">
                {hasOrders
                  ? "Checkout flow verified! Tap to launch simulator and test WhatsApp, Instagram & Facebook."
                  : "Tap to open the live simulator and test WhatsApp, Instagram DM & Messenger with instant Monnify NUBANs."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 4 Top KPI Metric Cards (Interactive) */}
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
            {orders.length === 0 ? (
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
          onClick={() => {
            if (onFilterOrdersByStatus) onFilterOrdersByStatus("PENDING");
            else if (onViewAllOrders) onViewAllOrders();
          }}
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
          onClick={() => {
            if (onFilterOrdersByStatus) onFilterOrdersByStatus("PAID");
            else if (onViewAllOrders) onViewAllOrders();
          }}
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
          onClick={() => {
            if (onFilterOrdersByStatus) onFilterOrdersByStatus("PROCESSING");
            else if (onViewAllOrders) onViewAllOrders();
          }}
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
              {String(processingOrders.length).padStart(2, "0")}
            </div>
            <div className="text-xs text-gray-500 mt-1">In fulfillment</div>
          </div>
        </div>
      </div>

      {/* Middle Row: Revenue Summary Chart & Recent Activity Feed */}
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
              {(["Today", "7D", "30D", "1Y"] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => setPeriod(p)}
                  className={`px-3 py-1 rounded-lg transition-all ${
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
          {orders.length === 0 ? (
            <div className="my-8 py-10 flex flex-col items-center justify-center text-center px-4">
              <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-4 text-2xl font-bold ring-8 ring-emerald-500/[0.04]">
                📈
              </div>
              <h3 className="text-lg font-extrabold text-gray-900 tracking-tight">
                No Sales Curve Recorded Yet
              </h3>
              <p className="text-xs sm:text-sm text-gray-500 mt-1.5 max-w-md leading-relaxed font-normal">
                As buyers purchase products via your WhatsApp Co-Pilot or
                checkout links, daily revenue and volume curves will graph here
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
            (() => {
              const now = new Date();
              const dayNames = [
                "Sun",
                "Mon",
                "Tue",
                "Wed",
                "Thu",
                "Fri",
                "Sat",
              ];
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
                val: number;
              }> = [];
              if (period === "Today") {
                const startOfDay = new Date(
                  now.getFullYear(),
                  now.getMonth(),
                  now.getDate(),
                  0,
                  0,
                  0,
                  0,
                ).getTime();
                const hourLabels = ["12am", "4am", "8am", "12pm", "4pm", "8pm"];
                const fourHoursMs = 4 * 60 * 60 * 1000;
                for (let i = 0; i < 6; i++) {
                  const startMs = startOfDay + i * fourHoursMs;
                  buckets.push({
                    label: hourLabels[i] || `${i * 4}h`,
                    startMs,
                    endMs: startMs + fourHoursMs,
                    val: 0,
                  });
                }
              } else if (period === "7D") {
                for (let i = 6; i >= 0; i--) {
                  const d = new Date(
                    now.getFullYear(),
                    now.getMonth(),
                    now.getDate() - i,
                  );
                  const startMs = d.getTime();
                  const endMs = startMs + 24 * 60 * 60 * 1000;
                  buckets.push({
                    label: i === 0 ? "Today" : dayNames[d.getDay()] || "",
                    startMs,
                    endMs,
                    val: 0,
                  });
                }
              } else if (period === "30D") {
                const spanMs = 30 * 24 * 60 * 60 * 1000;
                const bucketCount = 8;
                const stepMs = spanMs / bucketCount;
                const endNow = now.getTime() + 1000;
                const startWindow = endNow - spanMs;
                for (let i = 0; i < bucketCount; i++) {
                  const startMs = startWindow + i * stepMs;
                  const endMs = startMs + stepMs;
                  const labelDate = new Date(startMs);
                  buckets.push({
                    label:
                      i === bucketCount - 1
                        ? "Today"
                        : `${monthNames[labelDate.getMonth()]} ${labelDate.getDate()}`,
                    startMs,
                    endMs,
                    val: 0,
                  });
                }
              } else {
                for (let i = 11; i >= 0; i--) {
                  const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
                  const nextMonth = new Date(
                    d.getFullYear(),
                    d.getMonth() + 1,
                    1,
                  );
                  buckets.push({
                    label: monthNames[d.getMonth()] || "",
                    startMs: d.getTime(),
                    endMs: nextMonth.getTime(),
                    val: 0,
                  });
                }
              }

              for (const o of orders) {
                if (
                  o.status !== "PAID" &&
                  o.status !== "PROCESSING" &&
                  o.status !== "OUT_FOR_DELIVERY" &&
                  o.status !== "FULFILLED"
                ) {
                  continue;
                }
                const ts = new Date(o.createdAt).getTime();
                if (Number.isNaN(ts)) continue;
                const b = buckets.find(
                  (bucket) => ts >= bucket.startMs && ts < bucket.endMs,
                );
                if (b) {
                  const subtotalNaira = Number(o.subtotalKobo || 0) / 100;
                  const discountNaira = Number(o.discountAmountKobo || 0) / 100;
                  const ownedNaira =
                    workspaceRole === "reseller" && o.isDropship
                      ? Number(o.resellerShareNaira ?? 0)
                      : Math.max(0, subtotalNaira - discountNaira);
                  b.val += ownedNaira;
                }
              }

              const pts = buckets.map((b) => ({
                label: b.label,
                val: Math.round(b.val),
              }));
              const maxVal = Math.max(...pts.map((p) => p.val), 1);
              const coords = pts.map((p, idx) => {
                const pctX = (idx / Math.max(1, pts.length - 1)) * 100;
                const x = Math.round(pctX * 10);
                const y = Math.round(145 - (p.val / maxVal) * 125);
                const pctY = (y / 160) * 100;
                return { ...p, x, y, pctX, pctY };
              });
              const linePath = coords
                .map((c, i) => `${i === 0 ? "M" : "L"} ${c.x} ${c.y}`)
                .join(" ");
              const areaPath = `${linePath} L ${coords[coords.length - 1]?.x ?? 1000} 160 L ${coords[0]?.x ?? 0} 160 Z`;

              return (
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
                          <stop
                            offset="0%"
                            stopColor="#0d5c3a"
                            stopOpacity="0.26"
                          />
                          <stop
                            offset="100%"
                            stopColor="#10B981"
                            stopOpacity="0.0"
                          />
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
                      <path d={areaPath} fill="url(#overviewRevGrad)" />
                      <path
                        d={linePath}
                        stroke="#0d5c3a"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    </svg>
                    {/* Crisp non-distorted dot markers aligned edge-to-edge */}
                    {coords.map((c, idx) => (
                      <div
                        key={idx}
                        title={`${c.label}: ₦${c.val.toLocaleString()}`}
                        style={{ left: `${c.pctX}%`, top: `${c.pctY}%` }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white border-2 border-[#0d5c3a] shadow-2xs hover:scale-125 transition-transform cursor-pointer"
                      />
                    ))}
                  </div>

                  {/* X-axis date labels */}
                  <div className="flex justify-between text-[10px] font-semibold text-gray-400 mt-3">
                    {coords.map((c, idx) => (
                      <span key={idx}>{c.label}</span>
                    ))}
                  </div>
                </div>
              );
            })()
          )}
        </div>

        {/* Right 1 Col: Recent Activity */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-100 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-gray-900">
              Recent Activity
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
              Live
            </span>
          </div>

          <div className="space-y-3 flex-1 flex flex-col justify-center">
            {orders.length === 0 ? (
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
              orders.slice(0, 5).map((o, idx) => (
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

      {/* Bottom Section: Needs Attention Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-gray-900">
              Needs Attention
            </h2>
            {needsAttention.length > 0 && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-100">
                {needsAttention.length} URGENT
              </span>
            )}
          </div>
          <button
            onClick={onViewAllOrders}
            className="text-xs font-bold text-emerald-600 hover:text-emerald-700"
          >
            View All Orders
          </button>
        </div>

        {needsAttention.length === 0 ? (
          <div className="py-16 px-4 text-center flex flex-col items-center justify-center">
            <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-4 text-2xl font-bold ring-8 ring-emerald-500/[0.04]">
              ✓
            </div>
            <p className="text-xl font-black text-gray-900 tracking-tight">
              All Caught Up!
            </p>
            <p className="text-xs sm:text-sm text-gray-500 mt-1 max-w-md">
              No pending orders or expiring checkout holds requiring attention
              right now.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[680px]">
              <thead className="bg-gray-50/50 text-[11px] uppercase font-bold text-gray-400 border-b border-gray-100 whitespace-nowrap">
                <tr>
                  <th className="py-3 px-6 whitespace-nowrap">Customer</th>
                  <th className="py-3 px-6 whitespace-nowrap">
                    Order Reference
                  </th>
                  <th className="py-3 px-6 whitespace-nowrap">
                    Status / Time Remaining
                  </th>
                  <th className="py-3 px-6 whitespace-nowrap">Amount</th>
                  <th className="py-3 px-6 text-right whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 whitespace-nowrap">
                {needsAttention.map((order) => (
                  <tr
                    key={order.id}
                    onClick={() => onSelectOrder?.(order)}
                    className="hover:bg-gray-50/70 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <td className="py-4 px-6 whitespace-nowrap">
                      <div className="flex items-center gap-3 whitespace-nowrap">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0">
                          {order.customerName.charAt(0)}
                        </div>
                        <div className="whitespace-nowrap">
                          <div className="font-semibold text-gray-900 text-xs whitespace-nowrap">
                            {order.customerName}
                          </div>
                          <div className="text-[11px] text-gray-400 whitespace-nowrap">
                            {order.customerPhone}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 font-mono text-xs font-semibold text-gray-700 whitespace-nowrap">
                      {order.shortCode}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 whitespace-nowrap">
                        <ClockIcon className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                        <span className="whitespace-nowrap">
                          Awaiting Transfer
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-6 font-bold text-gray-900 text-xs whitespace-nowrap">
                      {order.totalAmountFormatted}
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <TableActionMenu
                        items={[
                          {
                            label: "Inspect Order",
                            icon: "👁️",
                            variant: "emerald",
                            onClick: () => onSelectOrder?.(order),
                          },
                          {
                            label: "Message Buyer on WhatsApp",
                            icon: "💬",
                            onClick: () =>
                              window.open(
                                `https://wa.me/${order.customerPhone.replace(/\+/g, "")}`,
                                "_blank",
                              ),
                          },
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
