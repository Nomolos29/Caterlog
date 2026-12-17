"use client";

import { Button, ModalShell } from "@/components/utility";

export interface UpgradeStaffCapModalProps {
  open: boolean;
  onClose: () => void;
}

export function UpgradeStaffCapModal({
  open,
  onClose,
}: UpgradeStaffCapModalProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="md"
      footer={
        <Button variant="default" size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center text-2xl mx-auto">
          👥
        </div>
        <div className="text-center space-y-1.5">
          <h3 className="font-bold text-gray-900 text-base">
            Growth Plan Team Cap Reached
          </h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            Your store is currently on the{" "}
            <strong>Growth Vendor ($15/mo)</strong> tier, which includes access
            to Team delegation and Activity Logs capped at{" "}
            <strong>4 team members</strong>.
          </p>
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-left text-xs text-amber-900 space-y-1 my-3">
            <div className="font-bold">
              Upgrade to Pro Concierge ($20/mo) for:
            </div>
            <div className="flex items-center gap-1.5 text-[11px]">
              <span>✓</span> Unlimited staff seats &amp; dispatch rider accounts
            </div>
            <div className="flex items-center gap-1.5 text-[11px]">
              <span>✓</span> 3 daily logistics pickup sweeps by Caterlog Fleet
            </div>
            <div className="flex items-center gap-1.5 text-[11px]">
              <span>✓</span> Dedicated VIP phone &amp; WhatsApp concierge
              support
            </div>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}
