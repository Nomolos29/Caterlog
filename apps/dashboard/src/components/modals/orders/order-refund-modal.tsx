"use client";

import React from "react";
import type { OrderItem } from "@/lib/types";
import { Button, ModalShell } from "@/components/utility";

interface OrderRefundModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: OrderItem;
  refundReasonInput: string;
  onRefundReasonChange: (value: string) => void;
  isRefunding: boolean;
  onSubmit: () => void;
}

export function OrderRefundModal({
  isOpen,
  onClose,
  order,
  refundReasonInput,
  onRefundReasonChange,
  isRefunding,
  onSubmit,
}: OrderRefundModalProps) {
  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      badge="Instant Refund"
      title={`↩️ Issue Instant Refund · Order #${order.shortCode}`}
      subtitle="Reverses payment via Monnify, restores inventory stock, and sends buyer a WhatsApp refund receipt."
      size="sm"
      footer={
        <div className="flex gap-2 w-full">
          <Button
            variant="danger"
            fullWidth
            loading={isRefunding}
            disabled={isRefunding}
            onClick={onSubmit}
          >
            ↩️ Confirm &amp; Refund Customer Now
          </Button>
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="p-3.5 bg-rose-50/70 rounded-xl border border-rose-200 space-y-1.5 text-xs text-rose-950">
          <div className="flex justify-between">
            <span className="text-rose-700">Customer:</span>
            <span className="font-bold">
              {order.customerName} ({order.customerPhone})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-rose-700">Refund Amount:</span>
            <span className="font-black text-sm">
              {order.amountPaidFormatted && order.amountPaidFormatted !== "₦0"
                ? order.amountPaidFormatted
                : order.totalAmountFormatted}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-rose-700">Stock Action:</span>
            <span className="font-semibold">
              +{order.quantity} unit(s) restored to catalog
            </span>
          </div>
        </div>

        <div className="space-y-1.5 text-xs">
          <label className="block text-gray-700 font-semibold">
            Reason for Refund (Sent to Buyer on WhatsApp)
          </label>
          <input
            type="text"
            placeholder="e.g. Out of requested color / Buyer requested cancellation"
            value={refundReasonInput}
            onChange={(e) => onRefundReasonChange(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-rose-600 bg-white"
          />
        </div>
      </div>
    </ModalShell>
  );
}

export default OrderRefundModal;
