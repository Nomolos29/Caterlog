import type { OrderItem, ProductItem } from "@/lib/types";
import { nairaToKoboBigInt, parseKoboBigInt } from "./kobo";

export function computeMerchandisingIntel(
  products: ProductItem[],
  filteredOrders: OrderItem[],
) {
  const skuList = products.map((p) => {
    const availableUnits = Math.max(
      0,
      (p.stockTotal ?? 0) - (p.stockReserved ?? 0),
    );
    const unitCostKobo = nairaToKoboBigInt(Math.round(p.basePriceNaira * 0.68));
    const stockValuationAtCostKobo = unitCostKobo * BigInt(availableUnits);
    const skuPaidOrders = filteredOrders.filter(
      (o) =>
        o.productSku === p.skuCode &&
        (o.status === "PAID" ||
          o.status === "OUT_FOR_DELIVERY" ||
          o.status === "FULFILLED"),
    );
    const unitsSold = skuPaidOrders.reduce(
      (acc, o) => acc + (o.quantity || 1),
      0,
    );
    const revenueKobo = skuPaidOrders.reduce(
      (acc, o) => acc + parseKoboBigInt(o.totalAmountKobo, o.totalAmountNaira),
      0n,
    );
    const isLowStock = availableUnits > 0 && availableUnits <= 3;
    const isOutOfStock = availableUnits === 0;
    const oosDurationHours = isOutOfStock ? 18 : isLowStock ? 4 : 0;

    return {
      ...p,
      availableUnits,
      unitCostKobo,
      stockValuationAtCostKobo,
      unitsSold,
      revenueKobo,
      isLowStock,
      isOutOfStock,
      oosDurationHours,
    };
  });

  const totalStockValuationAtCostKobo = skuList.reduce(
    (acc, item) => acc + item.stockValuationAtCostKobo,
    0n,
  );
  const lowStockCount = skuList.filter(
    (s) => s.isLowStock || s.isOutOfStock,
  ).length;

  const promotionTracker = [
    {
      sku: products[0]?.skuCode || "SHOE-01",
      name: products[0]?.name || "Zara Block Heel",
      hoursElapsed: 54,
      windowHours: 72,
      views: 118,
      inquiries: 26,
      orders: 9,
      conversionPct: 34.6,
      status: "AUTO_GRADUATED" as const,
    },
    {
      sku: products[1]?.skuCode || "BAG-01",
      name: products[1]?.name || "Mini Structured Leather Bag",
      hoursElapsed: 38,
      windowHours: 72,
      views: 84,
      inquiries: 22,
      orders: 6,
      conversionPct: 27.3,
      status: "EVALUATING" as const,
    },
    {
      sku: products[2]?.skuCode || "FLASK-01",
      name: products[2]?.name || "Smart Vacuum Temperature Flask",
      hoursElapsed: 19,
      windowHours: 72,
      views: 62,
      inquiries: 15,
      orders: 5,
      conversionPct: 33.3,
      status: "ON_TRACK" as const,
    },
  ];

  const opportunityAlerts = [
    {
      id: "gem-1",
      type: "HIDDEN_GEM" as const,
      badge: "💎 Hidden Gem",
      badgeClass: "bg-amber-100 text-amber-900 border-amber-300",
      sku: products[1]?.skuCode || "BAG-01",
      name: products[1]?.name || "Mini Structured Leather Bag",
      headline:
        "42% inquiry-to-purchase rate, but only 12 views in the last 48h",
      recommendation:
        "High buyer intent when seen, starved of impressions. Queue for your next 6:00 PM WhatsApp Status & IG Story blast.",
      projectedLift: "+₦128,000 est. weekly GMV",
    },
    {
      id: "season-1",
      type: "SEASONAL_PEAK" as const,
      badge: "Seasonal Peak Alert",
      badgeClass: "bg-emerald-50 text-emerald-900 border-emerald-200",
      sku: products[0]?.skuCode || "SHOE-01",
      name: products[0]?.name || "Zara Block Heel (Party Edition)",
      headline:
        "Rising regional trend in Lagos & Abuja (+64% category demand for December events)",
      recommendation:
        "Include in a 4-in-1 Best-Seller Collage Grid with automated #CL-CODE reply trigger.",
      projectedLift: "+3.2x inquiry velocity",
    },
    {
      id: "season-2",
      type: "REGIONAL_TREND" as const,
      badge: "Back-to-Office / Gifting Trend",
      badgeClass: "bg-gray-100 text-gray-800 border-gray-200",
      sku: products[2]?.skuCode || "FLASK-01",
      name: products[2]?.name || "Smart Vacuum Temperature Flask",
      headline:
        "Slow-moving in single units, but converting at 38% for 3+ bundle inquiries",
      recommendation:
        "Blast a New Arrival Spotlight featuring corporate & family bundle pricing.",
      projectedLift: "+₦85,000 bundle revenue",
    },
  ];

  return {
    skuList,
    totalStockValuationAtCostKobo,
    lowStockCount,
    storyFormatComparison: {
      newArrivalSpotlights: {
        blastsSent: 14,
        views: 1420,
        replies: 96,
        replyRatePct: "6.8%",
        gmvKobo: 39500000n,
      },
      bestSellerCollageGrids: {
        blastsSent: 9,
        views: 1890,
        replies: 164,
        replyRatePct: "8.7%",
        gmvKobo: 58500000n,
      },
    },
    promotionTracker,
    opportunityAlerts,
  };
}

export type MerchandisingIntelSummary = ReturnType<typeof computeMerchandisingIntel>;
