import type { OrderItem, PlatformRole } from "@/lib/types";
import type { UniversalRecordFilterState } from "@/components/utility/universal-record-filter";
import type { FinancialHealthSummary } from "./financial-health";
import type { FunnelAndChannelsSummary } from "./funnel-channels";
import {
  formatKoboToNaira,
  parseKoboBigInt,
  resolveDetailedOriginChannel,
  type AnalyticsDateWindow,
  type OriginChannelId,
} from "./kobo";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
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
const DONUT_PALETTE = ["#0d5c3a", "#00c068", "#3b82f6", "#ec4899", "#f59e0b"];

export function computeChartData({
  recordFilter,
  dateWindow,
  filteredOrders,
  activeChannelFilter,
  channels,
  financialHealth,
  workspaceRole,
}: {
  recordFilter: UniversalRecordFilterState;
  dateWindow: AnalyticsDateWindow;
  filteredOrders: OrderItem[];
  activeChannelFilter: OriginChannelId;
  channels: FunnelAndChannelsSummary["channels"];
  financialHealth: FinancialHealthSummary;
  workspaceRole: PlatformRole;
}) {
  const now = new Date();
  const buckets: Array<{
    label: string;
    startMs: number;
    endMs: number;
    revenueNaira: number;
    ordersCount: number;
  }> = [];

  if (dateWindow.isSingleDay && dateWindow.startMs !== null) {
    const hourLabels = ["12am", "4am", "8am", "12pm", "4pm", "8pm"];
    const stepMs = 4 * 60 * 60 * 1000;
    for (let i = 0; i < 6; i++) {
      const startMs = dateWindow.startMs + i * stepMs;
      buckets.push({
        label: hourLabels[i] || `${i * 4}h`,
        startMs,
        endMs: startMs + stepMs,
        revenueNaira: 0,
        ordersCount: 0,
      });
    }
  } else if (recordFilter.preset === "7D") {
    for (let i = 6; i >= 0; i--) {
      const d = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate() - i,
      );
      const startMs = d.getTime();
      buckets.push({
        label: i === 0 ? "Today" : DAY_NAMES[d.getDay()] || "",
        startMs,
        endMs: startMs + 24 * 60 * 60 * 1000,
        revenueNaira: 0,
        ordersCount: 0,
      });
    }
  } else if (
    dateWindow.startMs !== null &&
    dateWindow.endMs !== null &&
    recordFilter.preset !== "THIS_YEAR"
  ) {
    const spanMs = Math.max(
      24 * 60 * 60 * 1000,
      dateWindow.endMs - dateWindow.startMs,
    );
    const bucketCount = 8;
    const stepMs = spanMs / bucketCount;
    for (let i = 0; i < bucketCount; i++) {
      const startMs = dateWindow.startMs + i * stepMs;
      const endMs = startMs + stepMs;
      const d = new Date(startMs);
      buckets.push({
        label: `${MONTH_NAMES[d.getMonth()]} ${d.getDate()}`,
        startMs,
        endMs,
        revenueNaira: 0,
        ordersCount: 0,
      });
    }
  } else {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const nextMonth = new Date(d.getFullYear(), d.getMonth() + 1, 1);
      buckets.push({
        label: MONTH_NAMES[d.getMonth()] || "",
        startMs: d.getTime(),
        endMs: nextMonth.getTime(),
        revenueNaira: 0,
        ordersCount: 0,
      });
    }
  }

  for (const o of filteredOrders) {
    if (
      o.status !== "PAID" &&
      o.status !== "PROCESSING" &&
      o.status !== "OUT_FOR_DELIVERY" &&
      o.status !== "FULFILLED"
    ) {
      continue;
    }
    if (
      activeChannelFilter !== "ALL" &&
      resolveDetailedOriginChannel(o) !== activeChannelFilter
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
      b.revenueNaira += ownedNaira;
      b.ordersCount += 1;
    }
  }

  const series = buckets.map((b) => ({
    label: b.label,
    revenueNaira: Math.round(b.revenueNaira),
    netProfitNaira: Math.round(b.revenueNaira * 0.3),
    ordersCount: b.ordersCount,
  }));

  const activeGmvNaira = series.reduce((acc, s) => acc + s.revenueNaira, 0);
  const activeOrderCount = series.reduce((acc, s) => acc + s.ordersCount, 0);
  const maxRevenue = Math.max(...series.map((s) => s.revenueNaira), 1);

  let cumulativePct = 0;
  const donutSegments = channels.map((ch, idx) => {
    const pct = Math.max(2, ch.sharePercent);
    const startPct = cumulativePct;
    cumulativePct += pct;
    return {
      ...ch,
      color: DONUT_PALETTE[idx % DONUT_PALETTE.length]!,
      startPct,
      pct,
    };
  });

  const paidCnt = financialHealth.deliveredOrdersCount;
  const escrowCnt = financialHealth.awaitingDeliveryCount;
  const pendingFiltered = filteredOrders.filter(
    (o) => o.status === "PENDING_PAYMENT" || o.status === "PARTIALLY_PAID",
  );
  const pendingCnt = pendingFiltered.length;
  const pendingTotalKobo = pendingFiltered.reduce(
    (sum, o) => sum + parseKoboBigInt(o.totalAmountKobo, o.totalAmountNaira),
    0n,
  );
  const expiredRtoCnt = financialHealth.cancelledRtoCount;
  const totalStatusCnt = paidCnt + escrowCnt + pendingCnt + expiredRtoCnt;
  const safeDenom = totalStatusCnt > 0 ? totalStatusCnt : 1;

  const statusSegments = [
    {
      id: "DELIVERED",
      label: "Delivered & Bank Settled",
      count: paidCnt,
      pct: totalStatusCnt > 0 ? Math.round((paidCnt / safeDenom) * 100) : 0,
      color: "#0d5c3a",
      amountFormatted: formatKoboToNaira(
        financialHealth.liquidWithdrawableKobo,
      ),
    },
    {
      id: "ESCROW",
      label: "In Transit (Monnify Escrow)",
      count: escrowCnt,
      pct: totalStatusCnt > 0 ? Math.round((escrowCnt / safeDenom) * 100) : 0,
      color: "#00c068",
      amountFormatted: formatKoboToNaira(financialHealth.trustHeldEscrowKobo),
    },
    {
      id: "PENDING",
      label: "Awaiting Transfer (15m Lock)",
      count: pendingCnt,
      pct: totalStatusCnt > 0 ? Math.round((pendingCnt / safeDenom) * 100) : 0,
      color: "#f59e0b",
      amountFormatted: formatKoboToNaira(pendingTotalKobo),
    },
    {
      id: "EXPIRED",
      label: "Expired / RTO Cancelled",
      count: expiredRtoCnt,
      pct:
        totalStatusCnt > 0 ? Math.round((expiredRtoCnt / safeDenom) * 100) : 0,
      color: "#e11d48",
      amountFormatted: formatKoboToNaira(financialHealth.totalRtoLossKobo),
    },
  ];

  return {
    series,
    maxRevenue,
    donutSegments,
    statusSegments,
    activeGmvNaira,
    activeOrderCount,
  };
}
