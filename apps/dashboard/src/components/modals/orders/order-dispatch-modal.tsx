"use client";

import React from "react";
import type { OrderItem } from "@/lib/types";
import { Button, ModalShell } from "@/components/utility";

interface OrderDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: OrderItem;
  riderPhoneInput: string;
  onRiderPhoneChange: (value: string) => void;
  isDispatching: boolean;
  onSubmit: () => void;
}

export function OrderDispatchModal({
  isOpen,
  onClose,
  order,
  riderPhoneInput,
  onRiderPhoneChange,
  isDispatching,
  onSubmit,
}: OrderDispatchModalProps) {
  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      badge="Manual Dispatch"
      title={`Dispatch Order #${order.shortCode}`}
      subtitle="Hand package over to dispatch courier"
      size="sm"
      footer={
        <div className="flex gap-2 w-full">
          <Button
            variant="solid"
            fullWidth
            loading={isDispatching}
            disabled={isDispatching}
            onClick={onSubmit}
          >
            🚚 Confirm &amp; Send WhatsApp Alert
          </Button>
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="p-3 bg-gray-50 rounded-xl space-y-1.5 text-xs text-gray-700 border border-gray-100">
          <div className="flex justify-between">
            <span className="text-gray-500">Customer:</span>
            <span className="font-semibold text-gray-900">
              {order.customerName} ({order.customerPhone})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Item:</span>
            <span className="font-semibold text-gray-900">
              {order.productName} ×{order.quantity || 1}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Delivery Address:</span>
            <span
              className="font-semibold text-emerald-900 text-right max-w-[220px] truncate"
              title={order.deliveryAddress || order.shippingZoneName}
            >
              {order.deliveryAddress ||
                order.shippingZoneName ||
                "Standard Delivery"}
            </span>
          </div>
        </div>

        <div className="space-y-1.5 text-xs">
          <label className="block text-gray-700 font-semibold">
            Dispatch Rider Phone Number (Optional)
          </label>
          <input
            type="tel"
            placeholder="e.g. 08031234567"
            value={riderPhoneInput}
            onChange={(e) => onRiderPhoneChange(e.target.value)}
            className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-emerald-600 bg-white"
          />
          <p className="text-[11px] text-gray-500">
            The buyer will immediately receive a WhatsApp message with package
            details and rider phone number.
          </p>
        </div>
      </div>
    </ModalShell>
  );
}

export default OrderDispatchModal;
