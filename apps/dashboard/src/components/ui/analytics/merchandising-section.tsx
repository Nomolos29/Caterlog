"use client";

import { TableActionMenu } from "../../utility/table-action-menu";

export function MerchandisingSection({
  visible,
  merchandisingIntel,
  formatKoboToNaira,
  handleQueueForBlast,
  queuedBlastSkus,
  onNavigateToProducts,
}: {
  visible: boolean;
  merchandisingIntel: any;
  formatKoboToNaira: (kobo: bigint) => string;
  handleQueueForBlast: (sku: string, title: string) => void;
  queuedBlastSkus: string[];
  onNavigateToProducts?: () => void;
}) {
  return (
    <>
      {visible && (
        <section data-tour="analytics-pillar-3" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-gray-900 text-white text-[10px] font-extrabold uppercase">
                  Pillar 3
                </span>
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  Merchandising &amp; Predictive Product Intelligence —
                  &ldquo;What Is Moving?&rdquo;
                </h2>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                SKU velocity, stock valuation at cost, 72-hour New Arrival
                graduation tracker (&ge;30% threshold), and Hidden Gem alerts.
              </p>
            </div>
            {onNavigateToProducts && (
              <button
                onClick={onNavigateToProducts}
                className="text-xs font-bold text-purple-700 hover:text-purple-900 cursor-pointer self-start sm:self-center"
              >
                Manage Inventory &amp; Auto-Scheduler →
              </button>
            )}
          </div>

          {/* Auto-Scheduler Story Formats & 72-Hour Promotion Tracker */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Auto-Scheduler & Story Performance Comparison */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-gray-900">
                    Auto-Scheduler &amp; Story Format Performance
                  </h3>
                  <p className="text-xs text-gray-500">
                    New Arrival Spotlights vs. 4-in-1 Best-Seller Collage Grids
                  </p>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-purple-50 text-purple-800 border border-purple-200">
                  4-in-1 Grid Wins (+28% Reply Rate)
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-4 rounded-xl bg-gray-50 border border-gray-200/80 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-900">
                      ✨ New Arrival Spotlights
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white border text-gray-700">
                      Single Hero SKU
                    </span>
                  </div>
                  <div className="text-xl font-extrabold text-gray-900">
                    {formatKoboToNaira(
                      merchandisingIntel.storyFormatComparison
                        .newArrivalSpotlights.gmvKobo,
                    )}
                  </div>
                  <div className="text-[11px] text-gray-600 space-y-1 pt-1 border-t border-gray-200/60">
                    <div className="flex justify-between">
                      <span>Story Views:</span>
                      <span className="font-bold">
                        {merchandisingIntel.storyFormatComparison.newArrivalSpotlights.views.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>DM / Status Replies:</span>
                      <span className="font-bold text-emerald-700">
                        {
                          merchandisingIntel.storyFormatComparison
                            .newArrivalSpotlights.replies
                        }{" "}
                        (
                        {
                          merchandisingIntel.storyFormatComparison
                            .newArrivalSpotlights.replyRatePct
                        }
                        )
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-950">
                      🔥 4-in-1 Best-Seller Grids
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-700 text-white">
                      Top Converter
                    </span>
                  </div>
                  <div className="text-xl font-extrabold text-emerald-900">
                    {formatKoboToNaira(
                      merchandisingIntel.storyFormatComparison
                        .bestSellerCollageGrids.gmvKobo,
                    )}
                  </div>
                  <div className="text-[11px] text-emerald-900 space-y-1 pt-1 border-t border-emerald-200/60">
                    <div className="flex justify-between">
                      <span>Story Views:</span>
                      <span className="font-bold">
                        {merchandisingIntel.storyFormatComparison.bestSellerCollageGrids.views.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>DM / Status Replies:</span>
                      <span className="font-extrabold text-emerald-800">
                        {
                          merchandisingIntel.storyFormatComparison
                            .bestSellerCollageGrids.replies
                        }{" "}
                        (
                        {
                          merchandisingIntel.storyFormatComparison
                            .bestSellerCollageGrids.replyRatePct
                        }
                        )
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 72-Hour Promotion Tracker */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-gray-900">
                    72-Hour New Arrival Promotion Tracker
                  </h3>
                  <p className="text-xs text-gray-500">
                    SKUs hitting &ge;30% inquiry-to-order conversion inside 72h
                    auto-graduate to BEST SELLER
                  </p>
                </div>
                <span className="text-[11px] font-extrabold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200">
                  Target: &ge;30% Conv.
                </span>
              </div>

              <div className="space-y-2.5">
                {merchandisingIntel.promotionTracker.map((item: any) => {
                  const hitThreshold = item.conversionPct >= 30;
                  return (
                    <div
                      key={item.sku}
                      className="p-3 rounded-xl bg-gray-50 border border-gray-200/80 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-900">
                            {item.name}
                          </span>
                          <span className="font-mono text-[10px] text-gray-400">
                            {item.sku}
                          </span>
                        </div>
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                            hitThreshold
                              ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                              : "bg-amber-100 text-amber-800 border border-amber-300"
                          }`}
                        >
                          {hitThreshold
                            ? `★ ${item.conversionPct}% — Auto-Graduated to BEST SELLER`
                            : `${item.conversionPct}% (${(30 - item.conversionPct).toFixed(1)}% to BEST SELLER)`}
                        </span>
                      </div>

                      <div className="w-full h-2 rounded-full bg-gray-200 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            hitThreshold ? "bg-emerald-600" : "bg-amber-500"
                          }`}
                          style={{
                            width: `${Math.min(100, (item.conversionPct / 35) * 100)}%`,
                          }}
                        />
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-gray-500">
                        <span>
                          Window: {item.hoursElapsed}h / {item.windowHours}h
                          elapsed
                        </span>
                        <span>
                          {item.views} views → {item.inquiries} inquiries →{" "}
                          {item.orders} paid orders
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* "Hidden Gems" & Seasonal Opportunity Alerts with 1-Click Queue Trigger */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl border border-gray-200/90 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Predictive Merchandising Engine
                </span>
                <h3 className="text-base font-bold text-gray-900 mt-1">
                  &ldquo;Hidden Gems&rdquo; &amp; Seasonal Opportunity Alerts
                </h3>
                <p className="text-xs text-gray-500">
                  High-converting SKUs starved of views and slow-movers matching
                  upcoming seasonal retail peaks.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {merchandisingIntel.opportunityAlerts.map((alert: any) => {
                const isQueued = queuedBlastSkus.includes(alert.sku);
                return (
                  <div
                    key={alert.id}
                    className="bg-gray-50/70 border border-gray-200/80 rounded-xl p-4 flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${alert.badgeClass}`}
                        >
                          {alert.badge}
                        </span>
                        <span className="text-[11px] font-mono text-gray-400">
                          {alert.sku}
                        </span>
                      </div>
                      <div className="font-bold text-sm text-gray-900">
                        {alert.name}
                      </div>
                      <div className="text-xs font-semibold text-gray-800">
                        {alert.headline}
                      </div>
                      <p className="text-[11px] text-gray-500 leading-relaxed">
                        {alert.recommendation}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-gray-200/60 space-y-2">
                      <div className="text-[11px] text-emerald-700 font-bold">
                        Projected Impact: {alert.projectedLift}
                      </div>
                      <button
                        onClick={() =>
                          handleQueueForBlast(alert.sku, alert.name)
                        }
                        className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                          isQueued
                            ? "bg-emerald-700 text-white"
                            : "bg-white text-gray-800 border border-gray-300 hover:bg-gray-100 shadow-2xs"
                        }`}
                      >
                        <span>
                          {isQueued
                            ? "✓ Queued for Next Status Blast"
                            : "⚡ 1-Click Queue for Status Blast"}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SKU Velocity & Stock Health Table */}
          <div className="bg-white rounded-2xl border border-gray-200/90 shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  SKU Velocity &amp; Remaining Stock Valuation (At Cost)
                </h3>
                <p className="text-xs text-gray-500">
                  Total Remaining Inventory Valuation (At Cost):{" "}
                  <span className="font-extrabold text-gray-900">
                    {formatKoboToNaira(
                      merchandisingIntel.totalStockValuationAtCostKobo,
                    )}
                  </span>{" "}
                  · {merchandisingIntel.lowStockCount} Low/OOS Alerts
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[780px]">
                <thead className="bg-gray-50/80 border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase whitespace-nowrap">
                  <tr>
                    <th className="py-3 px-5 whitespace-nowrap">
                      SKU / Product
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">Units Sold</th>
                    <th className="py-3 px-4 whitespace-nowrap">
                      Gross Revenue
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">
                      Remaining Stock
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">
                      Stock Valuation (At Cost)
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">
                      OOS Duration
                    </th>
                    <th className="py-3 px-5 text-right whitespace-nowrap">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 whitespace-nowrap">
                  {merchandisingIntel.skuList.map((item: any) => (
                    <tr
                      key={item.id}
                      className="hover:bg-gray-50/60 whitespace-nowrap"
                    >
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="font-bold text-gray-900 whitespace-nowrap">
                          {item.name}
                        </div>
                        <div className="text-[10px] text-gray-400 font-mono whitespace-nowrap">
                          {item.skuCode}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-gray-900 whitespace-nowrap">
                        {item.unitsSold} units
                      </td>
                      <td className="py-3.5 px-4 font-bold text-emerald-800 whitespace-nowrap">
                        {formatKoboToNaira(item.revenueKobo)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap inline-block ${
                            item.isOutOfStock
                              ? "bg-rose-100 text-rose-800"
                              : item.isLowStock
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-50 text-emerald-800"
                          }`}
                        >
                          {item.availableUnits} units left
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-gray-800 whitespace-nowrap">
                        {formatKoboToNaira(item.stockValuationAtCostKobo)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {item.oosDurationHours > 0 ? (
                          <span className="text-rose-700 font-bold whitespace-nowrap">
                            {item.oosDurationHours}h OOS / Low
                          </span>
                        ) : (
                          <span className="text-gray-400 whitespace-nowrap">
                            0h (100% In-Stock)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <TableActionMenu
                          items={[
                            {
                              label: "Queue for Status & Story Blast",
                              icon: "⚡",
                              variant: "emerald",
                              onClick: () =>
                                handleQueueForBlast(item.skuCode, item.name),
                            },
                            ...(onNavigateToProducts
                              ? [
                                  {
                                    label: "Manage SKU in Catalog",
                                    icon: "📦",
                                    onClick: onNavigateToProducts,
                                  },
                                ]
                              : []),
                          ]}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
