"use client";

import React from "react";
import { Button, ModalShell } from "../../utility";

export interface MerchandisingDigestModalProps {
  open: boolean;
  onClose: () => void;
  onOpenFullTab: () => void;
  timeRange: string;
  merchandisingIntel: {
    opportunityAlerts: Array<{
      id: string;
      badge: string;
      badgeClass: string;
      sku: string;
      name: string;
      headline: string;
      recommendation: string;
    }>;
  };
  handleQueueForBlast: (sku: string, title: string) => void;
}

export function MerchandisingDigestModal({
  open,
  onClose,
  onOpenFullTab,
  timeRange,
  merchandisingIntel,
  handleQueueForBlast,
}: MerchandisingDigestModalProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="2xl"
      badge={`Deep-Dive Category Digest · ${timeRange}`}
      title="3. Merchandising, SKU Velocity & Hidden Gems Digest"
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
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {merchandisingIntel.opportunityAlerts.map((alert) => (
          <div
            key={alert.id}
            className="p-4 rounded-2xl bg-gray-50 border border-gray-200 flex flex-col justify-between space-y-3"
          >
            <div className="space-y-1.5">
              <span
                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full border ${alert.badgeClass}`}
              >
                {alert.badge}
              </span>
              <div className="font-bold text-gray-900">{alert.name}</div>
              <div className="text-[11px] text-gray-700 font-medium">
                {alert.headline}
              </div>
              <p className="text-[11px] text-gray-500">{alert.recommendation}</p>
            </div>
            <Button
              variant="solid"
              size="sm"
              fullWidth
              onClick={() => handleQueueForBlast(alert.sku, alert.name)}
            >
              ⚡ Queue for Next Status Blast
            </Button>
          </div>
        ))}
      </div>
    </ModalShell>
  );
}

export default MerchandisingDigestModal;
