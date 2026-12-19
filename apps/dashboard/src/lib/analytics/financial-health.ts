import type { OrderItem } from "@/lib/types";
import { parseKoboBigInt } from "./kobo";

export function computeFinancialHealth(filteredOrders: OrderItem[]) {
  let directRetailGmvKobo = 0n;
  let wholesaleDropshipGmvKobo = 0n;
  let liquidWithdrawableKobo = 0n;
  let trustHeldEscrowKobo = 0n;
  let resellerGrossMarkupKobo = 0n;
  let platformSplitFeeKobo = 0n;
  let pendingCommissionsKobo = 0n;
  let rtoCancelledValueKobo = 0n;
  let returnShippingDeductionsKobo = 0n;

  let paidOrdersCount = 0;
  let deliveredOrdersCount = 0;
  let awaitingDeliveryCount = 0;
  let cancelledRtoCount = 0;

  for (const o of filteredOrders) {
    const totalKobo = parseKoboBigInt(o.totalAmountKobo, o.totalAmountNaira);
    const isPaidOrBeyond =
      o.status === "PAID" ||
      o.status === "OUT_FOR_DELIVERY" ||
      o.status === "FULFILLED" ||
      o.amountPaidNaira > 0;

    const isDropshipOrder =
      Boolean(o.isDropship) ||
      o.salesChannel === "RESELLER_NETWORK" ||
      (o.supplierShareKobo !== undefined &&
        parseKoboBigInt(o.supplierShareKobo) > 0n);

    if (o.status === "CANCELLED" || o.status === "EXPIRED") {
      cancelledRtoCount += 1;
      rtoCancelledValueKobo += totalKobo;
      returnShippingDeductionsKobo += 150000n;
      continue;
    }

    if (isPaidOrBeyond) {
      paidOrdersCount += 1;
      if (isDropshipOrder) {
        wholesaleDropshipGmvKobo += totalKobo;
      } else {
        directRetailGmvKobo += totalKobo;
      }

      if (o.status === "FULFILLED") {
        deliveredOrdersCount += 1;
        liquidWithdrawableKobo += totalKobo;
      } else {
        awaitingDeliveryCount += 1;
        trustHeldEscrowKobo += totalKobo;
      }

      const suppShare = parseKoboBigInt(
        o.supplierShareKobo,
        Math.round(o.totalAmountNaira * 0.72),
      );
      const feeShare = parseKoboBigInt(
        o.platformFeeKobo,
        Math.round(o.totalAmountNaira * 0.02),
      );
      const resMarkup =
        totalKobo > suppShare
          ? totalKobo - suppShare
          : (totalKobo * 28n) / 100n;

      resellerGrossMarkupKobo += resMarkup;
      platformSplitFeeKobo += feeShare;

      if (o.status !== "FULFILLED") {
        pendingCommissionsKobo +=
          resMarkup > feeShare ? resMarkup - feeShare : resMarkup;
      }
    }
  }

  const totalGmvKobo = directRetailGmvKobo + wholesaleDropshipGmvKobo;
  const vendorCogsKobo = (totalGmvKobo * 68n) / 100n;
  const netRealizedRevenueKobo =
    totalGmvKobo -
    vendorCogsKobo -
    platformSplitFeeKobo -
    returnShippingDeductionsKobo;
  const netResellerEarnedKobo =
    resellerGrossMarkupKobo > platformSplitFeeKobo
      ? resellerGrossMarkupKobo - platformSplitFeeKobo
      : resellerGrossMarkupKobo;

  const directSharePercent =
    totalGmvKobo > 0n
      ? Number((directRetailGmvKobo * 100n) / totalGmvKobo)
      : 0;
  const wholesaleSharePercent =
    totalGmvKobo > 0n ? 100 - directSharePercent : 0;

  const liquidSharePercent =
    totalGmvKobo > 0n
      ? Number((liquidWithdrawableKobo * 100n) / totalGmvKobo)
      : 0;

  return {
    totalGmvKobo,
    directRetailGmvKobo,
    wholesaleDropshipGmvKobo,
    directSharePercent,
    wholesaleSharePercent,
    netRealizedRevenueKobo,
    vendorCogsKobo,
    liquidWithdrawableKobo,
    trustHeldEscrowKobo,
    liquidSharePercent,
    resellerGrossMarkupKobo,
    platformSplitFeeKobo,
    netResellerEarnedKobo,
    pendingCommissionsKobo,
    rtoCancelledValueKobo,
    returnShippingDeductionsKobo,
    totalRtoLossKobo: rtoCancelledValueKobo + returnShippingDeductionsKobo,
    paidOrdersCount,
    deliveredOrdersCount,
    awaitingDeliveryCount,
    cancelledRtoCount,
  };
}

export type FinancialHealthSummary = ReturnType<typeof computeFinancialHealth>;
