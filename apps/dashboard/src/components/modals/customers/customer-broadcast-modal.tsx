"use client";

import type React from "react";
import { Button, ModalShell, StatusBadge } from "@/components/utility";
import type { DiscountItem } from "@/lib/types";
import {
  ABANDONED_CART_TEMPLATE,
  type BroadcastChannel,
  type BroadcastReceipt,
  type BroadcastSegment,
  type CustomerSummaryStats,
} from "@/lib/customers/customers-helpers";

export interface CustomerBroadcastModalProps {
  open: boolean;
  onClose: () => void;
  summaryStats: CustomerSummaryStats;
  discounts: DiscountItem[];
  segment: BroadcastSegment;
  onSegmentChange: (value: BroadcastSegment) => void;
  channel: BroadcastChannel;
  onChannelChange: (value: BroadcastChannel) => void;
  message: string;
  onMessageChange: (value: string) => void;
  promoCode: string;
  onPromoCodeChange: (value: string) => void;
  includeLink: boolean;
  onIncludeLinkChange: (value: boolean) => void;
  sending: boolean;
  receipt: BroadcastReceipt | null;
  onSubmit: (e: React.FormEvent) => Promise<void>;
}

export function CustomerBroadcastModal({
  open,
  onClose,
  summaryStats,
  discounts,
  segment,
  onSegmentChange,
  channel,
  onChannelChange,
  message,
  onMessageChange,
  promoCode,
  onPromoCodeChange,
  includeLink,
  onIncludeLinkChange,
  sending,
  receipt,
  onSubmit,
}: CustomerBroadcastModalProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="xl"
      badge={receipt ? undefined : "Catlog CRM Retargeting & Recovery"}
      title={
        receipt ? undefined : "Send Segment Broadcast or Payment Reminder"
      }
      subtitle={
        receipt
          ? undefined
          : "Announce restocks, share promo codes, or nudge shoppers with pending unpaid orders."
      }
    >
      {receipt ? (
        <div className="text-center space-y-4 py-2">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center text-3xl mx-auto">
            📢
          </div>
          <div>
            <StatusBadge label="Campaign Dispatched & Logged" tone="success" />
          </div>
          <h3 className="text-xl font-extrabold text-gray-900">
            Sent to {receipt.recipientCount} Buyer
            {receipt.recipientCount === 1 ? "" : "s"}!
          </h3>
          <p className="text-xs text-gray-500 max-w-md mx-auto">
            Your {receipt.channel} campaign was delivered to the{" "}
            <strong>{receipt.segment}</strong> customer segment and recorded in
            your Co-Pilot activity log.
          </p>
          <Button variant="solid" size="md" onClick={onClose}>
            Done
          </Button>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-bold text-gray-700 mb-1">
                Target Audience Segment
              </label>
              <select
                value={segment}
                onChange={(e) =>
                  onSegmentChange(e.target.value as BroadcastSegment)
                }
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white font-semibold"
              >
                <option value="ALL">
                  All Customers ({summaryStats.totalCustomers})
                </option>
                <option value="VIP">
                  VIP Buyers ({summaryStats.vipCount})
                </option>
                <option value="Repeat">
                  Repeat Buyers ({summaryStats.repeatOnlyCount})
                </option>
                <option value="New">
                  New Buyers ({summaryStats.newCount})
                </option>
                <option value="PENDING_ORDERS">
                  ⏳ Unpaid / Abandoned Orders ({summaryStats.pendingOrdersCount})
                </option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-gray-700 mb-1">
                Delivery Channel
              </label>
              <select
                value={channel}
                onChange={(e) =>
                  onChannelChange(e.target.value as BroadcastChannel)
                }
                className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white font-semibold"
              >
                <option value="WHATSAPP">💬 WhatsApp Business Cloud</option>
                <option value="INSTAGRAM">📸 Instagram Direct Message</option>
                <option value="SMS">📱 Direct SMS Notification</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-gray-700">
                Message Body (Use {"{name}"} for buyer&apos;s first name)
              </label>
              <button
                type="button"
                onClick={() => onMessageChange(ABANDONED_CART_TEMPLATE)}
                className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                Use Abandoned Cart Template
              </button>
            </div>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => onMessageChange(e.target.value)}
              className="w-full p-3 rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-600 leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-center bg-[#F8FAFC] p-3.5 rounded-2xl border border-slate-200/80">
            <div>
              <label className="block font-bold text-gray-700 mb-1">
                Attach Promo Voucher (Optional)
              </label>
              <select
                value={promoCode}
                onChange={(e) => onPromoCodeChange(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white font-mono font-bold"
              >
                <option value="">No Promo Code</option>
                {discounts.map((d) => (
                  <option key={d.id} value={d.code}>
                    {d.code} ({d.label})
                  </option>
                ))}
              </select>
            </div>
            <label className="flex items-center gap-2 cursor-pointer pt-4">
              <input
                type="checkbox"
                checked={includeLink}
                onChange={(e) => onIncludeLinkChange(e.target.checked)}
                className="rounded text-emerald-600"
              />
              <span className="font-semibold text-gray-700">
                Append Direct Storefront Link
              </span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
            <Button variant="default" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="solid"
              size="sm"
              loading={sending}
              loadingText="Dispatching..."
            >
              📢 Send Broadcast Now
            </Button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}
