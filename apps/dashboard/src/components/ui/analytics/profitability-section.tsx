"use client";

export function ProfitabilitySection({
  visible,
  financialHealth,
  formatKoboToNaira,
  workspaceRole,
  onNavigateToPayments,
}: {
  visible: boolean;
  financialHealth: any;
  formatKoboToNaira: (kobo: bigint) => string;
  workspaceRole: any;
  onNavigateToPayments?: () => void;
}) {
  return (
    <>
      {visible && (
        <section data-tour="analytics-pillar-1" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-gray-900 text-white text-[10px] font-extrabold uppercase">
                  Pillar 1
                </span>
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  Financial &amp; Cash-Flow Health — &ldquo;Am I
                  Profitable?&rdquo;
                </h2>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                Strict integer-kobo reconciliation of PAID orders, bank-settled
                liquid cash vs. escrow holds, reseller markups, and RTO losses.
              </p>
            </div>
            {onNavigateToPayments && (
              <button
                onClick={onNavigateToPayments}
                className="text-xs font-bold text-emerald-700 hover:text-emerald-900 cursor-pointer self-start sm:self-center"
              >
                Open Monnify Split Ledger →
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: GMV vs Net Realized Revenue */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    GMV vs. Net Realized
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                    {financialHealth.paidOrdersCount} PAID
                  </span>
                </div>
                <div className="text-2xl font-extrabold text-gray-900 mt-2">
                  {formatKoboToNaira(financialHealth.totalGmvKobo)}
                </div>
                <div className="text-xs font-bold text-emerald-700 mt-0.5">
                  Net Realized:{" "}
                  {formatKoboToNaira(financialHealth.netRealizedRevenueKobo)}
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-gray-100 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">
                    Direct Retail Sales ({financialHealth.directSharePercent}%)
                  </span>
                  <span className="font-bold text-gray-900">
                    {formatKoboToNaira(financialHealth.directRetailGmvKobo)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">
                    Wholesale / Dropship (
                    {financialHealth.wholesaleSharePercent}%)
                  </span>
                  <span className="font-bold text-gray-800">
                    {formatKoboToNaira(
                      financialHealth.wholesaleDropshipGmvKobo,
                    )}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden flex">
                  <div
                    className="h-full bg-emerald-700"
                    style={{ width: `${financialHealth.directSharePercent}%` }}
                  />
                  <div
                    className="h-full bg-gray-700"
                    style={{
                      width: `${financialHealth.wholesaleSharePercent}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Card 2: Liquid Withdrawable Cash vs Trust-Held Funds */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Liquid vs. Trust-Held
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                    Escrow Split
                  </span>
                </div>
                <div className="text-2xl font-extrabold text-emerald-700 mt-2">
                  {formatKoboToNaira(financialHealth.liquidWithdrawableKobo)}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  Settled to Bank ({financialHealth.deliveredOrdersCount}{" "}
                  DELIVERED)
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-gray-100 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-gray-700 font-semibold">
                    Trust-Held (Awaiting Delivery)
                  </span>
                  <span className="font-extrabold text-gray-900">
                    {formatKoboToNaira(financialHealth.trustHeldEscrowKobo)}
                  </span>
                </div>
                <div className="text-[11px] text-gray-400">
                  {financialHealth.awaitingDeliveryCount} orders awaiting
                  DELIVERED webhook confirmation
                </div>
                <div className="w-full h-2 rounded-full bg-gray-100 overflow-hidden">
                  <div
                    className="h-full bg-emerald-700 rounded-full"
                    style={{ width: `${financialHealth.liquidSharePercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Card 3: Reseller Margin & Split Breakdown */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Reseller Margin &amp; Splits
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 border border-gray-200">
                    {workspaceRole === "reseller"
                      ? "Your Markup"
                      : "Network Splits"}
                  </span>
                </div>
                <div className="text-2xl font-extrabold text-gray-900 mt-2">
                  {formatKoboToNaira(financialHealth.netResellerEarnedKobo)}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  Net markup earned (Reseller − Vendor Cost)
                </div>
              </div>

              <div className="space-y-1.5 pt-3 border-t border-gray-100 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Gross Markup Spread</span>
                  <span className="font-semibold text-gray-800">
                    {formatKoboToNaira(financialHealth.resellerGrossMarkupKobo)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">Platform Split Fees</span>
                  <span className="font-semibold text-rose-600">
                    -{formatKoboToNaira(financialHealth.platformSplitFeeKobo)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1 border-t border-gray-50">
                  <span className="text-gray-700 font-semibold">
                    Pending Commissions
                  </span>
                  <span className="font-extrabold text-gray-900">
                    {formatKoboToNaira(financialHealth.pendingCommissionsKobo)}
                  </span>
                </div>
              </div>
            </div>

            {/* Card 4: Refund & Return-to-Origin (RTO) Loss Ledger */}
            <div className="bg-white p-5 rounded-2xl border border-gray-200/90 shadow-2xs flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Refund &amp; RTO Loss Ledger
                  </span>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                    {financialHealth.cancelledRtoCount} RTO Packages
                  </span>
                </div>
                <div className="text-2xl font-extrabold text-rose-700 mt-2">
                  {formatKoboToNaira(financialHealth.totalRtoLossKobo)}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  Total rejected package &amp; reverse logistics impact
                </div>
              </div>

              <div className="space-y-1.5 pt-3 border-t border-gray-100 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">
                    Cancelled / Rejected Value
                  </span>
                  <span className="font-semibold text-gray-800">
                    {formatKoboToNaira(financialHealth.rtoCancelledValueKobo)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-500">
                    Return Shipping Deductions
                  </span>
                  <span className="font-bold text-rose-700">
                    -
                    {formatKoboToNaira(
                      financialHealth.returnShippingDeductionsKobo,
                    )}
                  </span>
                </div>
                <div className="text-[11px] text-emerald-700 font-medium pt-1">
                  ✓ Pre-paid Monnify escrow prevents COD rejection losses
                </div>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
