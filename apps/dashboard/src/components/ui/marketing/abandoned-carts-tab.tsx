"use client";

import React from "react";
import type { MarketingState } from "@/hooks/use-marketing-state";
import { StatusBadge } from "@/components/utility";

interface AbandonedCartsTabProps {
  marketing: MarketingState;
  vendorBusinessName: string;
}

export function AbandonedCartsTab({
  marketing,
  vendorBusinessName,
}: AbandonedCartsTabProps) {
  const { abandonedOrders, storefrontBaseUrl } = marketing;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
      <h3 className="text-sm font-bold text-slate-900">
        Abandoned &amp; Unpaid Checkout Recovery
      </h3>
      {abandonedOrders.length === 0 ? (
        <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
          No abandoned or unpaid orders right now.
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {abandonedOrders.map((ord) => {
            const waClean = (ord.customerPhone || "").replace(/\D/g, "");
            const recoveryMsg = `Hi ${ord.customerName}! You left ${ord.quantity}× ${ord.productName} (${ord.totalAmountFormatted}) in your ${vendorBusinessName} checkout (Ref: ${ord.shortCode}). Complete your order here: ${storefrontBaseUrl}`;
            return (
              <div
                key={ord.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    {ord.shortCode} · {ord.customerName} ({ord.customerPhone})
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                    <span>
                      {ord.quantity}× {ord.productName} ·{" "}
                      <strong>{ord.totalAmountFormatted}</strong>
                    </span>
                    <StatusBadge tone="warning" label={ord.status} />
                  </div>
                </div>
                {waClean && (
                  <a
                    href={`https://wa.me/${waClean}?text=${encodeURIComponent(recoveryMsg)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3.5 py-2 rounded-xl bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white text-xs font-bold transition-colors"
                  >
                    Send WhatsApp Reminder →
                  </a>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default AbandonedCartsTab;
