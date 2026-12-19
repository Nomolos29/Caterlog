"use client";

import React from "react";
import { Button, ModalShell } from "../../utility";

export interface FunnelDigestModalProps {
  open: boolean;
  onClose: () => void;
  onOpenFullTab: () => void;
  timeRange: string;
  funnelAndChannels: {
    funnel: {
      totalInquiriesTriggered: number;
      reservationsLocked: number;
      inquiryToLockPct: string;
      verifiedMonnifyPaid: number;
      lockToPaidPct: string;
      expiredLockRate: string;
    };
    channels: Array<{
      id: string;
      icon: string;
      label: string;
      baseInquiries: number;
      baseOrders: number;
      convRate: string;
      baseRevenueKobo: bigint;
      sharePercent: number;
    }>;
  };
  formatKoboToNaira: (kobo: bigint) => string;
}

export function FunnelDigestModal({
  open,
  onClose,
  onOpenFullTab,
  timeRange,
  funnelAndChannels,
  formatKoboToNaira,
}: FunnelDigestModalProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="2xl"
      badge={`Deep-Dive Category Digest · ${timeRange}`}
      title="2. Conversational Funnel & Channel Attribution Digest"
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
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200">
            <div className="text-[10px] font-bold uppercase text-gray-400">
              1. Total Inquiries
            </div>
            <div className="text-xl font-extrabold text-gray-900 mt-1">
              {funnelAndChannels.funnel.totalInquiriesTriggered}
            </div>
            <div className="text-[11px] text-gray-500 mt-0.5">
              WhatsApp, IG Story &amp; #CL-CODE DMs
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200">
            <div className="text-[10px] font-bold uppercase text-gray-400">
              2. 15-Min Stock Locks
            </div>
            <div className="text-xl font-extrabold text-gray-900 mt-1">
              {funnelAndChannels.funnel.reservationsLocked} (
              {funnelAndChannels.funnel.inquiryToLockPct}%)
            </div>
            <div className="text-[11px] text-gray-500 mt-0.5">
              Dynamic Monnify NUBAN issued
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
            <div className="text-[10px] font-bold uppercase text-emerald-800">
              3. Verified Paid
            </div>
            <div className="text-xl font-extrabold text-[#0d5c3a] mt-1">
              {funnelAndChannels.funnel.verifiedMonnifyPaid} (
              {funnelAndChannels.funnel.lockToPaidPct}%)
            </div>
            <div className="text-[11px] text-emerald-800 mt-0.5">
              Expired Lock Rate: {funnelAndChannels.funnel.expiredLockRate}%
            </div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="font-bold text-gray-900">Channel Breakdown</div>
          {funnelAndChannels.channels.map((ch) => (
            <div
              key={ch.id}
              className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <span>{ch.icon}</span>
                <div>
                  <div className="font-bold text-gray-900">{ch.label}</div>
                  <div className="text-[11px] text-gray-500">
                    {ch.baseInquiries} inquiries → {ch.baseOrders} paid (
                    {ch.convRate}% conv.)
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-extrabold text-gray-900">
                  {formatKoboToNaira(ch.baseRevenueKobo)}
                </div>
                <div className="text-[10px] font-bold text-emerald-700">
                  {ch.sharePercent}% of GMV
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ModalShell>
  );
}

export default FunnelDigestModal;
