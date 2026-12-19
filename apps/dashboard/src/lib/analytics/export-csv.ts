import type { FinancialHealthSummary } from "./financial-health";
import type { FunnelAndChannelsSummary } from "./funnel-channels";
import { formatKoboToNaira } from "./kobo";
import type { MerchandisingIntelSummary } from "./merchandising";
import type { TrustAndNetworkSummary } from "./trust-network";

export function exportAnalyticsCsv({
  timeRange,
  financialHealth,
  funnelAndChannels,
  merchandisingIntel,
  trustAndNetwork,
}: {
  timeRange: string;
  financialHealth: FinancialHealthSummary;
  funnelAndChannels: FunnelAndChannelsSummary;
  merchandisingIntel: MerchandisingIntelSummary;
  trustAndNetwork: TrustAndNetworkSummary;
}) {
  const headers = ["Section", "Metric", "Value", "Notes / Period"];
  const rows = [
    [
      "1. Financial Health",
      "Total GMV (PAID)",
      formatKoboToNaira(financialHealth.totalGmvKobo),
      timeRange,
    ],
    [
      "1. Financial Health",
      "Direct Retail Sales",
      formatKoboToNaira(financialHealth.directRetailGmvKobo),
      `${financialHealth.directSharePercent}% of GMV`,
    ],
    [
      "1. Financial Health",
      "Wholesale/Dropship Volume",
      formatKoboToNaira(financialHealth.wholesaleDropshipGmvKobo),
      `${financialHealth.wholesaleSharePercent}% of GMV`,
    ],
    [
      "1. Financial Health",
      "Net Realized Revenue",
      formatKoboToNaira(financialHealth.netRealizedRevenueKobo),
      "After COGS, Split Fees & RTO",
    ],
    [
      "1. Financial Health",
      "Liquid Withdrawable Cash",
      formatKoboToNaira(financialHealth.liquidWithdrawableKobo),
      `${financialHealth.deliveredOrdersCount} DELIVERED orders`,
    ],
    [
      "1. Financial Health",
      "Trust-Held Escrow Funds",
      formatKoboToNaira(financialHealth.trustHeldEscrowKobo),
      `${financialHealth.awaitingDeliveryCount} awaiting delivery`,
    ],
    [
      "1. Financial Health",
      "Reseller Net Markup Earned",
      formatKoboToNaira(financialHealth.netResellerEarnedKobo),
      "Net of platform split fees",
    ],
    [
      "1. Financial Health",
      "RTO & Refund Loss Ledger",
      formatKoboToNaira(financialHealth.totalRtoLossKobo),
      `${financialHealth.cancelledRtoCount} cancelled/RTO packages`,
    ],
    [
      "2. Conversion Funnel",
      "Inquiries / #CL-CODE Triggers",
      String(funnelAndChannels.funnel.totalInquiriesTriggered),
      "Top of funnel",
    ],
    [
      "2. Conversion Funnel",
      "15-Min Reservation Locks",
      String(funnelAndChannels.funnel.reservationsLocked),
      `${funnelAndChannels.funnel.inquiryToLockPct}% lock rate`,
    ],
    [
      "2. Conversion Funnel",
      "Verified Monnify Paid",
      String(funnelAndChannels.funnel.verifiedMonnifyPaid),
      `${funnelAndChannels.funnel.lockToPaidPct}% settlement rate`,
    ],
    [
      "2. Conversion Funnel",
      "Expired 15-Min Lock Rate",
      `${funnelAndChannels.funnel.expiredLockRate}%`,
      `${funnelAndChannels.funnel.expiredLocksCount} timed out`,
    ],
    [
      "2. Conversion Funnel",
      "Inactivity Co-Pilot Closed Revenue",
      formatKoboToNaira(funnelAndChannels.copilot.copilotAutonomousRevenueKobo),
      `${funnelAndChannels.copilot.leadsSavedFromDropoff} offline leads saved`,
    ],
    [
      "3. Merchandising",
      "Remaining Stock Valuation (At Cost)",
      formatKoboToNaira(merchandisingIntel.totalStockValuationAtCostKobo),
      `${merchandisingIntel.lowStockCount} low/OOS alerts`,
    ],
    [
      "4. Trust & Network",
      "Clean Orders Completed",
      `${trustAndNetwork.cleanOrdersCompleted} / ${trustAndNetwork.level2Target}`,
      `Dispute rate ${trustAndNetwork.disputeRatePct}% (<2%)`,
    ],
  ];

  const csv =
    "data:text/csv;charset=utf-8," +
    [
      headers.join(","),
      ...rows.map((r) => r.map((v) => `"${v}"`).join(",")),
    ].join("\n");
  const link = document.createElement("a");
  link.setAttribute("href", encodeURI(csv));
  link.setAttribute(
    "download",
    `caterlog-merchant-analytics-${timeRange.toLowerCase()}.csv`,
  );
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
