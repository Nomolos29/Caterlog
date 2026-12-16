"use client";

import React from "react";
import { Button, ModalShell } from "../../utility";

export interface TrustDigestModalProps {
  open: boolean;
  onClose: () => void;
  onOpenFullTab: () => void;
  timeRange: string;
  trustAndNetwork: {
    cleanOrdersCompleted: number;
    level2Target: number;
    onTimeDispatchPct: number;
    disputeRatePct: number;
    progressToLevel2Pct: number;
    topResellers: Array<{
      id: string;
      name: string;
      handle: string;
      territory: string;
      gmvKobo: bigint;
      ordersClosed: number;
    }>;
  };
  formatKoboToNaira: (kobo: bigint) => string;
}

export function TrustDigestModal({
  open,
  onClose,
  onOpenFullTab,
  timeRange,
  trustAndNetwork,
  formatKoboToNaira,
}: TrustDigestModalProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="2xl"
      badge={`Deep-Dive Category Digest · ${timeRange}`}
      title="4. Trust Score, SLA & Reseller Network Digest"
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
        <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 flex items-center justify-between">
          <div>
            <div className="font-bold text-gray-900 text-sm">
              Trust Tier Progression ({trustAndNetwork.cleanOrdersCompleted} /{" "}
              {trustAndNetwork.level2Target} Clean Orders)
            </div>
            <p className="text-[11px] text-gray-600 mt-0.5">
              On-time SLA: {trustAndNetwork.onTimeDispatchPct}% · Dispute Rate:{" "}
              {trustAndNetwork.disputeRatePct}% (&lt;2% required)
            </p>
          </div>
          <span className="font-extrabold text-[#0d5c3a] text-base">
            {trustAndNetwork.progressToLevel2Pct}%
          </span>
        </div>

        <div className="space-y-2">
          <div className="font-bold text-gray-900">
            Top Resellers Mirroring Your Catalog
          </div>
          {trustAndNetwork.topResellers.map((rep) => (
            <div
              key={rep.id}
              className="p-3 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-between"
            >
              <div>
                <div className="font-bold text-gray-900">
                  {rep.name} ({rep.handle})
                </div>
                <div className="text-[11px] text-gray-500">{rep.territory}</div>
              </div>
              <div className="text-right">
                <div className="font-extrabold text-gray-900">
                  {formatKoboToNaira(rep.gmvKobo)}
                </div>
                <div className="text-[11px] text-emerald-700 font-semibold">
                  {rep.ordersClosed} orders closed
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </ModalShell>
  );
}

export default TrustDigestModal;
