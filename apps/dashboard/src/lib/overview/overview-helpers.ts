import type {
  OrderItem,
  PlatformRole,
  ProductItem,
  VendorAnalytics,
  VendorProfile,
} from "@/lib/types";

export type OverviewPeriod = "Today" | "7D" | "30D" | "1Y";

export interface OverviewViewProps {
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

export interface RevenueCurvePoint {
  label: string;
  val: number;
  x: number;
  y: number;
  pctX: number;
  pctY: number;
}

export interface OverviewRevenueCurve {
  coords: RevenueCurvePoint[];
  linePath: string;
  areaPath: string;
}

export const OVERVIEW_PERIODS: ReadonlyArray<OverviewPeriod> = [
  "Today",
  "7D",
  "30D",
  "1Y",
];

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

export function buildOverviewRevenueCurve(
  orders: OrderItem[],
  period: OverviewPeriod,
  workspaceRole?: PlatformRole,
): OverviewRevenueCurve {
  const now = new Date();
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
        label: i === 0 ? "Today" : DAY_NAMES[d.getDay()] || "",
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
            : `${MONTH_NAMES[labelDate.getMonth()]} ${labelDate.getDate()}`,
        startMs,
        endMs,
        val: 0,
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
  const coords: RevenueCurvePoint[] = pts.map((p, idx) => {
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

  return { coords, linePath, areaPath };
}
