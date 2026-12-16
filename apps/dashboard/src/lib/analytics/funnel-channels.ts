import type { ChatMessageItem, OrderItem, ProductItem } from "@/lib/types";
import {
  parseKoboBigInt,
  resolveDetailedOriginChannel,
  type OriginChannelId,
} from "./kobo";

export function computeFunnelAndChannels(
  dateFilteredOrders: OrderItem[],
  products: ProductItem[],
  chatMessages: ChatMessageItem[],
) {
  const origins: Array<{
    id: Exclude<OriginChannelId, "ALL">;
    label: string;
    shortLabel: string;
    icon: string;
    badgeClass: string;
    barClass: string;
    baseRevenueKobo: bigint;
    baseOrders: number;
    baseInquiries: number;
    topSku: string;
  }> = [
    {
      id: "WHATSAPP_DIRECT",
      label: "WhatsApp Direct & #CL-CODE",
      shortLabel: "WA Direct",
      icon: "💬",
      badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-200",
      barClass: "bg-[#0d5c3a]",
      baseRevenueKobo: 0n,
      baseOrders: 0,
      baseInquiries: 0,
      topSku: products[0]?.name || "—",
    },
    {
      id: "WHATSAPP_STATUS",
      label: "WhatsApp Status Reply (pHash)",
      shortLabel: "WA Status",
      icon: "🖼️",
      badgeClass: "bg-gray-100 text-gray-800 border-gray-200",
      barClass: "bg-emerald-800",
      baseRevenueKobo: 0n,
      baseOrders: 0,
      baseInquiries: 0,
      topSku: products[1]?.name || products[0]?.name || "—",
    },
    {
      id: "INSTAGRAM_DM_STORY",
      label: "Instagram DM & Story Reply",
      shortLabel: "IG DM/Story",
      icon: "📸",
      badgeClass: "bg-gray-100 text-gray-800 border-gray-200",
      barClass: "bg-gray-700",
      baseRevenueKobo: 0n,
      baseOrders: 0,
      baseInquiries: 0,
      topSku: products[1]?.name || products[0]?.name || "—",
    },
    {
      id: "FACEBOOK_STORY",
      label: "Facebook Story & Messenger",
      shortLabel: "FB Story",
      icon: "🌐",
      badgeClass: "bg-gray-100 text-gray-800 border-gray-200",
      barClass: "bg-gray-600",
      baseRevenueKobo: 0n,
      baseOrders: 0,
      baseInquiries: 0,
      topSku: products[2]?.name || products[0]?.name || "—",
    },
    {
      id: "AUTO_WEBSITE",
      label: "Auto-Generated Website & Links",
      shortLabel: "Auto-Website",
      icon: "🔗",
      badgeClass: "bg-gray-100 text-gray-800 border-gray-200",
      barClass: "bg-gray-500",
      baseRevenueKobo: 0n,
      baseOrders: 0,
      baseInquiries: 0,
      topSku: products[0]?.name || "—",
    },
    {
      id: "RESELLER_NETWORK",
      label: "Reseller Network",
      shortLabel: "Reseller",
      icon: "📦",
      badgeClass: "bg-gray-100 text-gray-800 border-gray-200",
      barClass: "bg-gray-500",
      baseRevenueKobo: 0n,
      baseOrders: 0,
      baseInquiries: 0,
      topSku: products[0]?.name || "—",
    },
  ];

  for (const o of dateFilteredOrders) {
    const originId = resolveDetailedOriginChannel(o);
    const bucket = origins.find((b) => b.id === originId);
    if (bucket) {
      const kobo = parseKoboBigInt(o.totalAmountKobo, o.totalAmountNaira);
      if (
        o.status === "PAID" ||
        o.status === "FULFILLED" ||
        o.status === "OUT_FOR_DELIVERY"
      ) {
        bucket.baseRevenueKobo += kobo;
        bucket.baseOrders += 1;
      }
      bucket.baseInquiries += 1;
    }
  }

  const totalChannelGmvKobo = origins.reduce(
    (acc, c) => acc + c.baseRevenueKobo,
    0n,
  );

  const enrichedChannels = origins.map((c) => {
    const sharePercent =
      totalChannelGmvKobo > 0n
        ? Number((c.baseRevenueKobo * 100n) / totalChannelGmvKobo)
        : 0;
    const convRate =
      c.baseInquiries > 0
        ? ((c.baseOrders / c.baseInquiries) * 100).toFixed(1)
        : "0.0";
    const aovKobo =
      c.baseOrders > 0 ? c.baseRevenueKobo / BigInt(c.baseOrders) : 0n;
    return {
      ...c,
      sharePercent,
      convRate,
      aovKobo,
    };
  });

  const totalInquiriesTriggered =
    enrichedChannels.reduce((acc, c) => acc + c.baseInquiries, 0) +
    chatMessages.length;
  const verifiedMonnifyPaid = enrichedChannels.reduce(
    (acc, c) => acc + c.baseOrders,
    0,
  );
  const expiredLocksCount = dateFilteredOrders.filter(
    (o) => o.status === "EXPIRED",
  ).length;
  const reservationsLocked = dateFilteredOrders.length;
  const expiredLockRate =
    reservationsLocked > 0
      ? ((expiredLocksCount / reservationsLocked) * 100).toFixed(1)
      : "0.0";

  const offlineInquiriesHandled = chatMessages.filter(
    (m) => m.sender === "CATERLOG_BOT",
  ).length;
  const leadsSavedFromDropoff = Math.min(
    offlineInquiriesHandled,
    verifiedMonnifyPaid,
  );

  return {
    channels: enrichedChannels,
    totalChannelGmvKobo,
    funnel: {
      totalInquiriesTriggered,
      reservationsLocked,
      verifiedMonnifyPaid,
      expiredLocksCount,
      expiredLockRate,
      inquiryToLockPct:
        totalInquiriesTriggered > 0
          ? ((reservationsLocked / totalInquiriesTriggered) * 100).toFixed(1)
          : "0.0",
      lockToPaidPct:
        reservationsLocked > 0
          ? ((verifiedMonnifyPaid / reservationsLocked) * 100).toFixed(1)
          : "0.0",
    },
    copilot: {
      offlineInquiriesHandled,
      leadsSavedFromDropoff,
      copilotAutonomousRevenueKobo: totalChannelGmvKobo,
      autonomousSharePct: totalChannelGmvKobo > 0n ? 100 : 0,
      avgTakeoverSpeedSec: 60,
    },
  };
}

export type FunnelAndChannelsSummary = ReturnType<typeof computeFunnelAndChannels>;
