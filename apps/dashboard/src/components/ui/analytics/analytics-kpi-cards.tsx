"use client";

type DigestCategory = "PROFITABILITY" | "FUNNEL" | "MERCHANDISING" | "TRUST";

export function AnalyticsKpiCards({
  financialHealth,
  funnelAndChannels,
  trustAndNetwork,
  chartData,
  formatKoboToNaira,
  onOpenDigest,
}: {
  financialHealth: any;
  funnelAndChannels: any;
  trustAndNetwork: any;
  chartData: any;
  formatKoboToNaira: (kobo: bigint) => string;
  onOpenDigest: (category: DigestCategory) => void;
}) {
  return (
    <>
          {/* 2. Top 4 Clean Executive KPI Cards (Click any card to open Full Category Digest) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* KPI 1: Net Realized Profit */}
            <div
              onClick={() => onOpenDigest("PROFITABILITY")}
              className="bg-white p-5 rounded-2xl border border-gray-200/80 hover:border-emerald-400 shadow-2xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-gray-400 uppercase tracking-wider text-[10px] group-hover:text-[#0d5c3a]">
                  Net Realized Revenue
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0d5c3a] border border-emerald-200">
                  ↑ +18.4%
                </span>
              </div>
              <div className="my-3">
                <div className="text-2xl font-extrabold text-gray-900">
                  {formatKoboToNaira(financialHealth.netRealizedRevenueKobo)}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  Gross GMV:{" "}
                  <strong className="text-gray-800">
                    ₦{chartData.activeGmvNaira.toLocaleString()}
                  </strong>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2.5 border-t border-gray-100 text-[11px] font-bold text-[#0d5c3a]">
                <span>Click for Profit Digest</span>
                <span className="group-hover:translate-x-0.5 transition-transform">
                  →
                </span>
              </div>
            </div>

            {/* KPI 2: Liquid Bank Settlement vs Escrow */}
            <div
              onClick={() => onOpenDigest("PROFITABILITY")}
              className="bg-white p-5 rounded-2xl border border-gray-200/80 hover:border-emerald-400 shadow-2xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-gray-400 uppercase tracking-wider text-[10px] group-hover:text-[#0d5c3a]">
                  Liquid Cash in Bank
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900">
                  {financialHealth.liquidSharePercent}% Liquid
                </span>
              </div>
              <div className="my-3">
                <div className="text-2xl font-extrabold text-[#0d5c3a]">
                  {formatKoboToNaira(financialHealth.liquidWithdrawableKobo)}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  In Escrow:{" "}
                  <strong className="text-gray-800">
                    {formatKoboToNaira(financialHealth.trustHeldEscrowKobo)}
                  </strong>
                </div>
              </div>
              <div className="flex items-center justify-between pt-2.5 border-t border-gray-100 text-[11px] font-bold text-[#0d5c3a]">
                <span>Inspect Escrow Split</span>
                <span className="group-hover:translate-x-0.5 transition-transform">
                  →
                </span>
              </div>
            </div>

            {/* KPI 3: Chat-to-Paid Conversion */}
            <div
              onClick={() => onOpenDigest("FUNNEL")}
              className="bg-white p-5 rounded-2xl border border-gray-200/80 hover:border-emerald-400 shadow-2xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-gray-400 uppercase tracking-wider text-[10px] group-hover:text-[#0d5c3a]">
                  Chat-to-Paid Rate
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  🤖 {funnelAndChannels.copilot.autonomousSharePct}% Auto
                </span>
              </div>
              <div className="my-3">
                <div className="text-2xl font-extrabold text-gray-900">
                  {funnelAndChannels.funnel.lockToPaidPct}%
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  {funnelAndChannels.funnel.verifiedMonnifyPaid} paid of{" "}
                  {funnelAndChannels.funnel.reservationsLocked} locks
                </div>
              </div>
              <div className="flex items-center justify-between pt-2.5 border-t border-gray-100 text-[11px] font-bold text-[#0d5c3a]">
                <span>Open Funnel Digest</span>
                <span className="group-hover:translate-x-0.5 transition-transform">
                  →
                </span>
              </div>
            </div>

            {/* KPI 4: Trust Score & Payout Tier */}
            <div
              onClick={() => onOpenDigest("TRUST")}
              className="bg-white p-5 rounded-2xl border border-gray-200/80 hover:border-emerald-400 shadow-2xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-gray-400 uppercase tracking-wider text-[10px] group-hover:text-[#0d5c3a]">
                  Payout Speed Tier
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  {trustAndNetwork.disputeRatePct}% Disputes
                </span>
              </div>
              <div className="my-3">
                <div className="text-2xl font-extrabold text-gray-900">
                  {trustAndNetwork.cleanOrdersCompleted} /{" "}
                  {trustAndNetwork.level2Target}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  {trustAndNetwork.progressToLevel2Pct}% to 0-Sec Instant Split
                </div>
              </div>
              <div className="flex items-center justify-between pt-2.5 border-t border-gray-100 text-[11px] font-bold text-[#0d5c3a]">
                <span>Open Trust &amp; Rep Digest</span>
                <span className="group-hover:translate-x-0.5 transition-transform">
                  →
                </span>
              </div>
            </div>
          </div>

    </>
  );
}
