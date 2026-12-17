"use client";

import type React from "react";
import { Button, ModalShell } from "@/components/utility";
import type { ProductItem, WholesaleBookingItem } from "@/lib/types";

export interface NewWholesaleBookingModalProps {
  open: boolean;
  onClose: () => void;
  products: ProductItem[];
  clientName: string;
  onClientNameChange: (value: string) => void;
  clientOrg: string;
  onClientOrgChange: (value: string) => void;
  clientPhone: string;
  onClientPhoneChange: (value: string) => void;
  channel: WholesaleBookingItem["channel"];
  onChannelChange: (value: WholesaleBookingItem["channel"]) => void;
  productSku: string;
  onProductSkuChange: (value: string) => void;
  quantity: number;
  onQuantityChange: (value: number) => void;
  targetDate: string;
  onTargetDateChange: (value: string) => void;
  notes: string;
  onNotesChange: (value: string) => void;
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => Promise<void>;
}

export function NewWholesaleBookingModal({
  open,
  onClose,
  products,
  clientName,
  onClientNameChange,
  clientOrg,
  onClientOrgChange,
  clientPhone,
  onClientPhoneChange,
  channel,
  onChannelChange,
  productSku,
  onProductSkuChange,
  quantity,
  onQuantityChange,
  targetDate,
  onTargetDateChange,
  notes,
  onNotesChange,
  submitting,
  onSubmit,
}: NewWholesaleBookingModalProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="lg"
      title="Create Wholesale Booking"
    >
      <form onSubmit={onSubmit} className="space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Wholesaler / Client Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Chief Emeka Obi"
              value={clientName}
              onChange={(e) => onClientNameChange(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
            />
          </div>
          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Business / Organization
            </label>
            <input
              type="text"
              placeholder="e.g. Onitsha Main Market Store"
              value={clientOrg}
              onChange={(e) => onClientOrgChange(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              WhatsApp / Phone Number
            </label>
            <input
              type="text"
              required
              placeholder="+234..."
              value={clientPhone}
              onChange={(e) => onClientPhoneChange(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
            />
          </div>
          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Origin Channel
            </label>
            <select
              value={channel}
              onChange={(e) =>
                onChannelChange(
                  e.target.value as WholesaleBookingItem["channel"],
                )
              }
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
            >
              <option value="WHATSAPP">🟢 WhatsApp Business</option>
              <option value="INSTAGRAM">📸 Instagram Direct</option>
              <option value="FACEBOOK">🔵 Facebook Messenger</option>
              <option value="PORTAL">🌐 Direct Wholesale Portal</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Product to Book
            </label>
            <select
              value={productSku}
              onChange={(e) => onProductSkuChange(e.target.value)}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900 font-semibold"
            >
              {products.map((p) => (
                <option key={p.skuCode} value={p.skuCode}>
                  {p.name} (₦{p.basePriceNaira.toLocaleString()})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Quantity (Units)
            </label>
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => onQuantityChange(Number(e.target.value))}
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900 font-bold"
            />
          </div>
        </div>

        <div>
          <label className="font-semibold text-gray-700 block mb-1">
            Target Delivery Date
          </label>
          <input
            type="date"
            required
            value={targetDate}
            onChange={(e) => onTargetDateChange(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
          />
        </div>

        <div>
          <label className="font-semibold text-gray-700 block mb-1">
            Fulfillment Notes / Terms
          </label>
          <textarea
            rows={2}
            placeholder="Special packaging, transport company, waybill destination..."
            value={notes}
            onChange={(e) => onNotesChange(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
          />
        </div>

        <div className="pt-2 flex justify-end gap-2 border-t border-gray-100">
          <Button variant="default" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="solid"
            size="sm"
            loading={submitting}
            loadingText="Recording..."
          >
            Confirm &amp; Record Booking
          </Button>
        </div>
      </form>
    </ModalShell>
  );
}
