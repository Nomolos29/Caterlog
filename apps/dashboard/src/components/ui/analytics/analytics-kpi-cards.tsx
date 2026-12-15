"use client";

import type { ReactNode } from "react";

type DigestCategory = "PROFITABILITY" | "FUNNEL" | "MERCHANDISING" | "TRUST";

export function AnalyticsKpiCard({
  label,
  badge,
  badgeClassName = "bg-emerald-50 text-[#0d5c3a] border border-emerald-200",
  value,
  valueClassName = "text-gray-900",
  subtext,
  footer,
  onClick,
}: {
  label: string;
  badge: ReactNode;
  badgeClassName?: string;
  value: ReactNode;
  valueClassName?: string;
  subtext: ReactNode;
  footer: string;
  onClick: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className="bg-white p-5 rounded-2xl border border-gray-200/80 hover:border-emerald-400 shadow-2xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
    >
      <div className="flex items-center justify-between">
        <span className="font-bold text-gray-400 uppercase tracking-wider text-[10px] group-hover:text-[#0d5c3a]">
          {label}
        </span>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${badgeClassName}`}>
          {badge}
        </span>
      </div>
      <div className="my-3">
        <div className={`text-2xl font-extrabold ${valueClassName}`}>{value}</div>
        <div className="text-xs text-gray-500 mt-0.5">{subtext}</div>
      </div>
      <div className="flex items-center justify-between pt-2.5 border-t border-gray-100 text-[11px] font-bold text-[#0d5c3a]">
        <span>{footer}</span>
        <span className="group-hover:translate-x-0.5 transition-transform">→</span>
      </div>
    </div>
  );
}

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
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <AnalyticsKpiCard
        label="Net Realized Revenue"
        badge="↑ +18.4%"
        value={formatKoboToNaira(financialHealth.netRealizedRevenueKobo)}
        subtext={
          <>
            Gross GMV: <strong className="text-gray-800">₦{chartData.activeGmvNaira.toLocaleString()}</strong>
          </>
        }
        footer="Click for Profit Digest"
        onClick={() => onOpenDigest("PROFITABILITY")}
      />

      <AnalyticsKpiCard
        label="Liquid Cash in Bank"
        badge={`${financialHealth.liquidSharePercent}% Liquid`}
        badgeClassName="bg-emerald-100 text-emerald-900"
        value={formatKoboToNaira(financialHealth.liquidWithdrawableKobo)}
        valueClassName="text-[#0d5c3a]"
        subtext={
          <>
            In Escrow: <strong className="text-gray-800">{formatKoboToNaira(financialHealth.trustHeldEscrowKobo)}</strong>
          </>
        }
        footer="Inspect Escrow Split"
        onClick={() => onOpenDigest("PROFITABILITY")}
      />

      <AnalyticsKpiCard
        label="Chat-to-Paid Rate"
        badge={<>🤖 {funnelAndChannels.copilot.autonomousSharePct}% Auto</>}
        value={`${funnelAndChannels.funnel.lockToPaidPct}%`}
        subtext={
          <>
            {funnelAndChannels.funnel.verifiedMonnifyPaid} paid of {funnelAndChannels.funnel.reservationsLocked} locks
          </>
        }
        footer="Open Funnel Digest"
        onClick={() => onOpenDigest("FUNNEL")}
      />

      <AnalyticsKpiCard
        label="Payout Speed Tier"
        badge={`${trustAndNetwork.disputeRatePct}% Disputes`}
        value={
          <>
            {trustAndNetwork.cleanOrdersCompleted} / {trustAndNetwork.level2Target}
          </>
        }
        subtext={<>{trustAndNetwork.progressToLevel2Pct}% to 0-Sec Instant Split</>}
        footer="Open Trust & Rep Digest"
        onClick={() => onOpenDigest("TRUST")}
      />
    </div>
  );
}
