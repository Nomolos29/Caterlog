"use client";

import React from "react";
import { Button, ModalShell } from "../../utility";

export interface ProfitabilityDigestModalProps {
  open: boolean;
  onClose: () => void;
  onOpenFullTab: () => void;
  timeRange: string;
  financialHealth: {
    totalGmvKobo: bigint;
    netRealizedRevenueKobo: bigint;
    directSharePercent: number;
    directRetailGmvKobo: bigint;
    wholesaleSharePercent: number;
    wholesaleDropshipGmvKobo: bigint;
    liquidWithdrawableKobo: bigint;
    trustHeldEscrowKobo: bigint;
    deliveredOrdersCount: number;
    awaitingDeliveryCount: number;
    resellerGrossMarkupKobo: bigint;
    platformSplitFeeKobo: bigint;
    netResellerEarnedKobo: bigint;
    rtoCancelledValueKobo: bigint;
    returnShippingDeductionsKobo: bigint;
  };
  formatKoboToNaira: (kobo: bigint) => string;
}

export function ProfitabilityDigestModal({
  open,
  onClose,
  onOpenFullTab,
  timeRange,
  financialHealth,
  formatKoboToNaira,
}: ProfitabilityDigestModalProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="2xl"
      badge={`Deep-Dive Category Digest · ${timeRange}`}
      title="1. Financial & Cash-Flow Health Digest"
      footer={
        <div className="flex items-center justify-between w-full gap-3">
          <Button variant="link" size="xs" onClick={onOpenFullTab}>
            Open Full Tab View →
          </Button>
          <Button variant="solid" size="md" onClick={onClose}>
            Done
          </Button>
        </div>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-2">
          <div className="text-[10px] font-bold uppercase text-gray-400">
            Gross GMV vs. Net Realized Profit
          </div>
          <div className="text-2xl font-extrabold text-gray-900">
            {formatKoboToNaira(financialHealth.totalGmvKobo)}
          </div>
          <div className="text-sm font-bold text-[#0d5c3a]">
            Net Profit: {formatKoboToNaira(financialHealth.netRealizedRevenueKobo)}
          </div>
          <div className="pt-2 border-t border-gray-200 space-y-1 text-gray-600">
            <div className="flex justify-between">
              <span>Direct Retail ({financialHealth.directSharePercent}%):</span>
              <strong className="text-gray-900">
                {formatKoboToNaira(financialHealth.directRetailGmvKobo)}
              </strong>
            </div>
            <div className="flex justify-between">
              <span>
                Wholesale / Dropship ({financialHealth.wholesaleSharePercent}%):
              </span>
              <strong className="text-gray-900">
                {formatKoboToNaira(financialHealth.wholesaleDropshipGmvKobo)}
              </strong>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-200 space-y-2">
          <div className="text-[10px] font-bold uppercase text-emerald-700">
            Liquid Bank Cash vs. Monnify Escrow
          </div>
          <div className="text-2xl font-extrabold text-[#0d5c3a]">
            {formatKoboToNaira(financialHealth.liquidWithdrawableKobo)}
          </div>
          <div className="text-sm font-bold text-gray-800">
            Escrow Hold: {formatKoboToNaira(financialHealth.trustHeldEscrowKobo)}
          </div>
          <div className="pt-2 border-t border-emerald-200/70 space-y-1 text-gray-600">
            <div className="flex justify-between">
              <span>Delivered &amp; Settled Orders:</span>
              <strong className="text-gray-900">
                {financialHealth.deliveredOrdersCount}
              </strong>
            </div>
            <div className="flex justify-between">
              <span>In-Transit Escrow Orders:</span>
              <strong className="text-gray-900">
                {financialHealth.awaitingDeliveryCount}
              </strong>
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-1.5">
          <div className="font-bold text-gray-900">
            Reseller Margin &amp; Platform Split
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Gross Markup Spread:</span>
            <strong>
              {formatKoboToNaira(financialHealth.resellerGrossMarkupKobo)}
            </strong>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Platform Split Fees:</span>
            <strong className="text-rose-600">
              -{formatKoboToNaira(financialHealth.platformSplitFeeKobo)}
            </strong>
          </div>
          <div className="flex justify-between pt-1 border-t border-gray-200">
            <span className="font-bold text-gray-800">
              Net Reseller Markup Earned:
            </span>
            <strong className="text-[#0d5c3a]">
              {formatKoboToNaira(financialHealth.netResellerEarnedKobo)}
            </strong>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-rose-50/40 border border-rose-200 space-y-1.5">
          <div className="font-bold text-rose-950">
            RTO &amp; Cancelled Order Ledger
          </div>
          <div className="flex justify-between">
            <span className="text-rose-800">Cancelled / Expired Value:</span>
            <strong>
              {formatKoboToNaira(financialHealth.rtoCancelledValueKobo)}
            </strong>
          </div>
          <div className="flex justify-between">
            <span className="text-rose-800">Reverse Logistics Cost:</span>
            <strong className="text-rose-700">
              -{formatKoboToNaira(financialHealth.returnShippingDeductionsKobo)}
            </strong>
          </div>
          <div className="text-[11px] text-emerald-800 font-semibold pt-1">
            ✓ Pre-paid Monnify virtual accounts eliminate Cash-on-Delivery
            rejection losses.
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

export default ProfitabilityDigestModal;
