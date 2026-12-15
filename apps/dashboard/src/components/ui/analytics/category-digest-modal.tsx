"use client";

import { createPortal } from "react-dom";

type DigestCategory = "PROFITABILITY" | "FUNNEL" | "MERCHANDISING" | "TRUST";

export function CategoryDigestModal({
  digestModalCategory,
  setDigestModalCategory,
  timeRange,
  financialHealth,
  funnelAndChannels,
  merchandisingIntel,
  trustAndNetwork,
  formatKoboToNaira,
  handleQueueForBlast,
  setActiveQuestionTab,
}: {
  digestModalCategory: DigestCategory | null;
  setDigestModalCategory: (v: DigestCategory | null) => void;
  timeRange: string;
  financialHealth: any;
  funnelAndChannels: any;
  merchandisingIntel: any;
  trustAndNetwork: any;
  formatKoboToNaira: (kobo: bigint) => string;
  handleQueueForBlast: (sku: string, title: string) => void;
  setActiveQuestionTab: (tab: DigestCategory) => void;
}) {
  return (
    <>
      {/* ==========================================================================
          FULL CATEGORY DIGEST MODAL (VIEWPORT-CENTERED & FULL-SCREEN ON MOBILE)
         ========================================================================== */}
      {digestModalCategory &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setDigestModalCategory(null)}
            className="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden animate-backdrop-fade"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-none sm:rounded-[28px] max-w-4xl w-full h-[100dvh] sm:h-auto sm:max-h-[90dvh] flex flex-col shadow-2xl border-0 sm:border border-gray-200 overflow-hidden animate-popup-spring"
            >
              <div className="px-5 sm:px-7 py-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between gap-3 shrink-0">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0d5c3a] border border-emerald-200">
                    Deep-Dive Category Digest · {timeRange}
                  </span>
                  <h3 className="text-base sm:text-lg font-extrabold text-gray-900 mt-1">
                    {digestModalCategory === "PROFITABILITY"
                      ? "1. Financial & Cash-Flow Health Digest"
                      : digestModalCategory === "FUNNEL"
                        ? "2. Conversational Funnel & Channel Attribution Digest"
                        : digestModalCategory === "MERCHANDISING"
                          ? "3. Merchandising, SKU Velocity & Hidden Gems Digest"
                          : "4. Trust Score, SLA & Reseller Network Digest"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDigestModalCategory(null)}
                  className="w-8 h-8 rounded-full bg-white border border-gray-200 hover:bg-gray-100 text-gray-600 flex items-center justify-center text-sm font-bold cursor-pointer shrink-0"
                >
                  ✕
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-5 sm:p-7 space-y-5 text-xs">
                {digestModalCategory === "PROFITABILITY" && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2">
                      <div className="text-[10px] font-bold uppercase text-gray-400">
                        Gross GMV vs. Net Realized Profit
                      </div>
                      <div className="text-2xl font-extrabold text-gray-900">
                        {formatKoboToNaira(financialHealth.totalGmvKobo)}
                      </div>
                      <div className="text-sm font-bold text-[#0d5c3a]">
                        Net Profit:{" "}
                        {formatKoboToNaira(
                          financialHealth.netRealizedRevenueKobo,
                        )}
                      </div>
                      <div className="pt-2 border-t border-gray-200 space-y-1 text-gray-600">
                        <div className="flex justify-between">
                          <span>
                            Direct Retail ({financialHealth.directSharePercent}
                            %):
                          </span>
                          <strong className="text-gray-900">
                            {formatKoboToNaira(
                              financialHealth.directRetailGmvKobo,
                            )}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span>
                            Wholesale / Dropship (
                            {financialHealth.wholesaleSharePercent}%):
                          </span>
                          <strong className="text-gray-900">
                            {formatKoboToNaira(
                              financialHealth.wholesaleDropshipGmvKobo,
                            )}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-2">
                      <div className="text-[10px] font-bold uppercase text-emerald-700">
                        Liquid Bank Cash vs. Monnify Escrow
                      </div>
                      <div className="text-2xl font-extrabold text-[#0d5c3a]">
                        {formatKoboToNaira(
                          financialHealth.liquidWithdrawableKobo,
                        )}
                      </div>
                      <div className="text-sm font-bold text-gray-800">
                        Escrow Hold:{" "}
                        {formatKoboToNaira(financialHealth.trustHeldEscrowKobo)}
                      </div>
                      <div className="pt-2 border-t border-emerald-200/70 space-y-1 text-gray-600">
                        <div className="flex justify-between">
                          <span>Delivered &amp; Settled Orders:</span>
                          <strong className="text-gray-900">
                            {financialHealth.deliveredOrdersCount}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span>In-Transit Escrow Orders:</span>
                          <strong className="text-gray-900">
                            {financialHealth.awaitingDeliveryCount}
                          </strong>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-1.5">
                      <div className="font-bold text-gray-900">
                        Reseller Margin &amp; Platform Split
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">
                          Gross Markup Spread:
                        </span>
                        <strong>
                          {formatKoboToNaira(
                            financialHealth.resellerGrossMarkupKobo,
                          )}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">
                          Platform Split Fees:
                        </span>
                        <strong className="text-rose-600">
                          -
                          {formatKoboToNaira(
                            financialHealth.platformSplitFeeKobo,
                          )}
                        </strong>
                      </div>
                      <div className="flex justify-between pt-1 border-t border-gray-200">
                        <span className="font-bold text-gray-800">
                          Net Reseller Markup Earned:
                        </span>
                        <strong className="text-[#0d5c3a]">
                          {formatKoboToNaira(
                            financialHealth.netResellerEarnedKobo,
                          )}
                        </strong>
                      </div>
                    </div>

                    <div className="p-4 rounded-2xl bg-rose-50/40 border border-rose-200 space-y-1.5">
                      <div className="font-bold text-rose-950">
                        RTO &amp; Cancelled Order Ledger
                      </div>
                      <div className="flex justify-between">
                        <span className="text-rose-800">
                          Cancelled / Expired Value:
                        </span>
                        <strong>
                          {formatKoboToNaira(
                            financialHealth.rtoCancelledValueKobo,
                          )}
                        </strong>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-rose-800">
                          Reverse Logistics Cost:
                        </span>
                        <strong className="text-rose-700">
                          -
                          {formatKoboToNaira(
                            financialHealth.returnShippingDeductionsKobo,
                          )}
                        </strong>
                      </div>
                      <div className="text-[11px] text-emerald-800 font-semibold pt-1">
                        ✓ Pre-paid Monnify virtual accounts eliminate
                        Cash-on-Delivery rejection losses.
                      </div>
                    </div>
                  </div>
                )}

                {digestModalCategory === "FUNNEL" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200">
                        <div className="text-[10px] font-bold uppercase text-gray-400">
                          1. Total Inquiries
                        </div>
                        <div className="text-xl font-extrabold text-gray-900 mt-1">
                          {funnelAndChannels.funnel.totalInquiriesTriggered}
                        </div>
                        <div className="text-[11px] text-gray-500 mt-0.5">
                          WhatsApp, IG Story &amp; #CL-CODE DMs
                        </div>
                      </div>
                      <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200">
                        <div className="text-[10px] font-bold uppercase text-gray-400">
                          2. 15-Min Stock Locks
                        </div>
                        <div className="text-xl font-extrabold text-gray-900 mt-1">
                          {funnelAndChannels.funnel.reservationsLocked} (
                          {funnelAndChannels.funnel.inquiryToLockPct}%)
                        </div>
                        <div className="text-[11px] text-gray-500 mt-0.5">
                          Dynamic Monnify NUBAN issued
                        </div>
                      </div>
                      <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
                        <div className="text-[10px] font-bold uppercase text-emerald-800">
                          3. Verified Paid
                        </div>
                        <div className="text-xl font-extrabold text-[#0d5c3a] mt-1">
                          {funnelAndChannels.funnel.verifiedMonnifyPaid} (
                          {funnelAndChannels.funnel.lockToPaidPct}%)
                        </div>
                        <div className="text-[11px] text-emerald-800 mt-0.5">
                          Expired Lock Rate:{" "}
                          {funnelAndChannels.funnel.expiredLockRate}%
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="font-bold text-gray-900">
                        Channel Breakdown
                      </div>
                      {funnelAndChannels.channels.map((ch: any) => (
                        <div
                          key={ch.id}
                          className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2">
                            <span>{ch.icon}</span>
                            <div>
                              <div className="font-bold text-gray-900">
                                {ch.label}
                              </div>
                              <div className="text-[11px] text-gray-500">
                                {ch.baseInquiries} inquiries → {ch.baseOrders}{" "}
                                paid ({ch.convRate}% conv.)
                              </div>
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-extrabold text-gray-900">
                              {formatKoboToNaira(ch.baseRevenueKobo)}
                            </div>
                            <div className="text-[10px] font-bold text-emerald-700">
                              {ch.sharePercent}% of GMV
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {digestModalCategory === "MERCHANDISING" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {merchandisingIntel.opportunityAlerts.map((alert: any) => (
                        <div
                          key={alert.id}
                          className="p-4 rounded-2xl bg-gray-50 border border-gray-200 flex flex-col justify-between space-y-3"
                        >
                          <div className="space-y-1.5">
                            <span
                              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${alert.badgeClass}`}
                            >
                              {alert.badge}
                            </span>
                            <div className="font-bold text-gray-900">
                              {alert.name}
                            </div>
                            <div className="text-[11px] text-gray-700 font-medium">
                              {alert.headline}
                            </div>
                            <p className="text-[11px] text-gray-500">
                              {alert.recommendation}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleQueueForBlast(alert.sku, alert.name)
                            }
                            className="w-full py-2 rounded-xl bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white font-bold text-xs cursor-pointer"
                          >
                            ⚡ Queue for Next Status Blast
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {digestModalCategory === "TRUST" && (
                  <div className="space-y-4">
                    <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 flex items-center justify-between">
                      <div>
                        <div className="font-bold text-gray-900 text-sm">
                          Trust Tier Progression (
                          {trustAndNetwork.cleanOrdersCompleted} /{" "}
                          {trustAndNetwork.level2Target} Clean Orders)
                        </div>
                        <p className="text-[11px] text-gray-600 mt-0.5">
                          On-time SLA: {trustAndNetwork.onTimeDispatchPct}% ·
                          Dispute Rate: {trustAndNetwork.disputeRatePct}%
                          (&lt;2% required)
                        </p>
                      </div>
                      <span className="font-extrabold text-[#0d5c3a] text-base">
                        {trustAndNetwork.progressToLevel2Pct}%
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="font-bold text-gray-900">
                        Top Resellers Mirroring Your Catalog
                      </div>
                      {trustAndNetwork.topResellers.map((rep: any) => (
                        <div
                          key={rep.id}
                          className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between"
                        >
                          <div>
                            <div className="font-bold text-gray-900">
                              {rep.name} ({rep.handle})
                            </div>
                            <div className="text-[11px] text-gray-500">
                              {rep.territory}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-extrabold text-gray-900">
                              {formatKoboToNaira(rep.gmvKobo)}
                            </div>
                            <div className="text-[11px] text-emerald-700 font-semibold">
                              {rep.ordersClosed} orders closed
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="px-5 sm:px-7 py-3.5 border-t border-gray-200 bg-gray-50 flex items-center justify-between gap-3 shrink-0 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    const target = digestModalCategory;
                    setDigestModalCategory(null);
                    setActiveQuestionTab(target);
                  }}
                  className="font-bold text-[#0d5c3a] hover:underline cursor-pointer"
                >
                  Open Full Tab View →
                </button>
                <button
                  type="button"
                  onClick={() => setDigestModalCategory(null)}
                  className="px-5 py-2 rounded-xl bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white font-bold cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
