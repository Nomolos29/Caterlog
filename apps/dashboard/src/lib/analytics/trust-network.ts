import type { OrderItem, ResellerMirror, TrustTierInfo } from "@/lib/types";
import type { FinancialHealthSummary } from "./financial-health";
import { parseKoboBigInt } from "./kobo";

export function computeTrustAndNetwork(
  trustTier: TrustTierInfo | undefined,
  financialHealth: FinancialHealthSummary,
  orders: OrderItem[],
  filteredOrders: OrderItem[],
  resellerMirrors: ResellerMirror[],
) {
  const cleanOrdersCompleted =
    trustTier?.completedCleanOrders ?? financialHealth.deliveredOrdersCount;
  const level1Target = 10;
  const level2Target = 25;
  const onTimeDispatchPct =
    financialHealth.paidOrdersCount > 0
      ? Number(
          (
            ((financialHealth.deliveredOrdersCount +
              financialHealth.awaitingDeliveryCount) /
              Math.max(1, financialHealth.paidOrdersCount)) *
            100
          ).toFixed(1),
        )
      : 100;
  const disputeRatePct = trustTier?.disputeRatePercent ?? 0;
  const currentLevel =
    cleanOrdersCompleted >= level2Target
      ? "LEVEL_2_INSTANT"
      : cleanOrdersCompleted >= level1Target
        ? "LEVEL_1_DISPATCH"
        : "LEVEL_0_DELIVERY";

  const progressToLevel2Pct = Math.min(
    100,
    Math.round((cleanOrdersCompleted / level2Target) * 100),
  );

  const topResellers = resellerMirrors.map((mirror) => {
    const mirrorOrders = filteredOrders.filter(
      (o) =>
        (o.status === "PAID" ||
          o.status === "OUT_FOR_DELIVERY" ||
          o.status === "FULFILLED") &&
        (o.isDropship || o.salesChannel === "RESELLER_NETWORK") &&
        (mirror.mirroredProductSkus.length === 0 ||
          mirror.mirroredProductSkus.includes(o.productSku)),
    );
    const gmvKobo = mirrorOrders.reduce(
      (acc, o) => acc + parseKoboBigInt(o.totalAmountKobo, o.totalAmountNaira),
      0n,
    );
    const resellerCommissionKobo =
      (gmvKobo * BigInt(mirror.defaultMarkupBps || 0)) / 10000n;
    return {
      id: mirror.id,
      name: mirror.supplierName || mirror.supplierSlug || mirror.supplierId,
      handle: `@${mirror.supplierSlug || mirror.id.slice(0, 8)}`,
      territory: "Synced Network",
      mirroredSkus: mirror.mirroredProductSkus.length,
      ordersClosed: mirrorOrders.length,
      gmvKobo,
      resellerCommissionKobo,
    };
  });

  const territoryMap = new Map<
    string,
    { orders: number; gmvKobo: bigint; lgas: Set<string> }
  >();
  for (const o of orders) {
    if (o.status === "CANCELLED" || o.status === "EXPIRED") continue;
    const stateLabel = (o.shippingZoneName || "Unassigned Zone").trim();
    const entry = territoryMap.get(stateLabel) ?? {
      orders: 0,
      gmvKobo: 0n,
      lgas: new Set<string>(),
    };
    entry.orders += 1;
    entry.gmvKobo += parseKoboBigInt(o.totalAmountKobo, o.totalAmountNaira);
    if (o.deliveryAddress) {
      entry.lgas.add(o.deliveryAddress.split(",")[0]?.trim() || stateLabel);
    }
    territoryMap.set(stateLabel, entry);
  }

  const totalTerritoryGmv = Array.from(territoryMap.values()).reduce(
    (acc, t) => acc + t.gmvKobo,
    0n,
  );
  const geofencedTerritories = Array.from(territoryMap.entries())
    .map(([state, data]) => ({
      state,
      lgas: Array.from(data.lgas).slice(0, 3).join(", ") || state,
      activeReps: resellerMirrors.length,
      orders: data.orders,
      gmvKobo: data.gmvKobo,
      sharePct:
        totalTerritoryGmv > 0n
          ? Math.round(Number((data.gmvKobo * 100n) / totalTerritoryGmv))
          : 0,
    }))
    .sort((a, b) => Number(b.gmvKobo - a.gmvKobo));

  return {
    cleanOrdersCompleted,
    level1Target,
    level2Target,
    onTimeDispatchPct,
    disputeRatePct,
    currentLevel,
    progressToLevel2Pct,
    ordersRemainingToLevel2: Math.max(0, level2Target - cleanOrdersCompleted),
    activeSalesRepsCount: resellerMirrors.length,
    topResellers,
    geofencedTerritories,
  };
}

export type TrustAndNetworkSummary = ReturnType<typeof computeTrustAndNetwork>;
