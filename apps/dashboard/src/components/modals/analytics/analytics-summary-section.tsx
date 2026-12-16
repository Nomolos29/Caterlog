"use client";

import { AnalyticsKpiCards } from "../../ui/analytics/analytics-kpi-cards";
import { ChannelAttributionChart } from "./channel-attribution-chart";
import { RevenueTrajectoryChart } from "./revenue-trajectory-chart";

export function AnalyticsSummarySection({
  visible,
  financialHealth,
  funnelAndChannels,
  merchandisingIntel,
  trustAndNetwork,
  filteredOrders,
  chartData,
  chartType,
  setChartType,
  timeRange,
  activeChannelFilter,
  setActiveChannelFilter,
  hoveredBucketIdx,
  setHoveredBucketIdx,
  formatKoboToNaira,
  onOpenDigest,
}: {
  visible: boolean;
  financialHealth: any;
  funnelAndChannels: any;
  merchandisingIntel: any;
  trustAndNetwork: any;
  filteredOrders: any[];
  chartData: any;
  chartType: "AREA" | "BAR";
  setChartType: (t: "AREA" | "BAR") => void;
  timeRange: string;
  activeChannelFilter: string;
  setActiveChannelFilter: (channel: any) => void;
  hoveredBucketIdx: number | null;
  setHoveredBucketIdx: (idx: number | null) => void;
  formatKoboToNaira: (kobo: bigint) => string;
  onOpenDigest: (category: "PROFITABILITY" | "FUNNEL" | "MERCHANDISING" | "TRUST") => void;
}) {
  if (!visible) return null;
  return (
        <section className="space-y-6">
          <AnalyticsKpiCards
            financialHealth={financialHealth}
            funnelAndChannels={funnelAndChannels}
            trustAndNetwork={trustAndNetwork}
            chartData={chartData}
            formatKoboToNaira={formatKoboToNaira}
            onOpenDigest={onOpenDigest}
          />
          {/* 3. Main Visual Row: Interactive Revenue Area/Bar Chart (Left 8 Cols) + Channel Donut Chart (Right 4 Cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* LEFT 8 COLS: Interactive Revenue & Profit Trend Chart */}
            <RevenueTrajectoryChart
              chartData={chartData}
              timeRange={timeRange}
              activeChannelFilter={activeChannelFilter}
              funnelAndChannels={funnelAndChannels}
              chartType={chartType}
              setChartType={setChartType}
              hoveredBucketIdx={hoveredBucketIdx}
              setHoveredBucketIdx={setHoveredBucketIdx}
              onOpenDigest={onOpenDigest}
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
                {chartData.statusSegments.map((st: any) => (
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
                {chartData.statusSegments.map((st: any) => (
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
                onClick={() => onOpenDigest("PROFITABILITY")}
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
                ].map((st: any) => (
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
                onClick={() => onOpenDigest("FUNNEL")}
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
                {merchandisingIntel.skuList.slice(0, 4).map((item: any, idx: number) => {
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
                onClick={() => onOpenDigest("MERCHANDISING")}
                className="w-full py-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-xs font-bold text-gray-700 cursor-pointer"
              >
                View Merchandising &amp; Gems Digest →
              </button>
            </div>
          </div>
        </section>
  );
}
