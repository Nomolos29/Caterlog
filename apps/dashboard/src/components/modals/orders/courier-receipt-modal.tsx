"use client";

import React from "react";
import type { CourierShipmentReceipt, OrderItem } from "@/lib/types";
import { Button, ModalShell } from "@/components/utility";

interface CourierReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: OrderItem;
  receipt: CourierShipmentReceipt | null;
}

export function CourierReceiptModal({
  isOpen,
  onClose,
  order,
  receipt,
}: CourierReceiptModalProps) {
  if (!receipt) return null;

  const whatsappReceiptMsg = `🧾 OFFICIAL COURIER RECEIPT (${receipt.receiptNumber})\nCourier: ${receipt.courierName}\nWaybill ID: ${receipt.trackingCode}\nOrder: #${order.shortCode}\nFee Paid: ₦${receipt.shippingFeeNaira.toLocaleString()}\nTrack Live: ${receipt.trackingUrl}`;

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      badge={`Official Courier Receipt · ${receipt.receiptNumber}`}
      title={receipt.courierName}
      subtitle={`Issued via Shipbubble Logistics · ${new Date(receipt.bookedAt).toLocaleString()}`}
      size="lg"
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2 w-full">
          <Button variant="default" size="sm" onClick={() => window.print()}>
            🖨️ Print Courier Receipt
          </Button>
          <a
            href={`https://wa.me/${order.customerPhone.replace(/\+/g, "")}?text=${encodeURIComponent(whatsappReceiptMsg)}`}
            target="_blank"
            rel="noreferrer"
            className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl cursor-pointer flex items-center gap-1.5"
          >
            <span>💬</span>
            <span>Share Receipt on WhatsApp ↗</span>
          </a>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Waybill & Status Banner */}
        <div className="p-3.5 rounded-xl bg-gray-900 text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-gray-400">
              Carrier Waybill / Tracking Code
            </div>
            <div className="text-base font-mono font-black tracking-wide text-emerald-400">
              {receipt.trackingCode}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[10px] uppercase tracking-wider text-gray-400">
              Courier Payment Status
            </div>
            <div className="text-xs font-bold text-emerald-300 uppercase">
              ✓ PAID ({receipt.paymentType}) · ₦
              {receipt.shippingFeeNaira.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Sender & Receiver Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-1">
            <div className="text-[10px] font-bold uppercase text-gray-400">
              📤 Ship From (Sender)
            </div>
            <div className="font-bold text-gray-900">
              {receipt.shipFrom.name}
            </div>
            <div className="text-gray-600">{receipt.shipFrom.phone}</div>
            <div className="text-[11px] text-gray-500 leading-snug">
              {receipt.shipFrom.address}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200 space-y-1">
            <div className="text-[10px] font-bold uppercase text-emerald-700">
              📥 Ship To (Receiver)
            </div>
            <div className="font-bold text-gray-900">{receipt.shipTo.name}</div>
            <div className="text-gray-600">{receipt.shipTo.phone}</div>
            <div className="text-[11px] text-gray-700 leading-snug">
              {receipt.shipTo.address}
            </div>
          </div>
        </div>

        {/* Package Manifest & Financial Breakdown */}
        <div className="border border-gray-200 rounded-xl overflow-hidden text-xs">
          <div className="bg-gray-50 px-3.5 py-2 border-b border-gray-200 font-bold text-gray-800 flex justify-between">
            <span>Package Manifest (#{order.shortCode})</span>
            <span>
              {receipt.packageWeightKg} kg · {receipt.boxName || "Small Box"}
            </span>
          </div>
          <div className="p-3.5 space-y-2 divide-y divide-gray-100">
            {receipt.items.map((item, i) => (
              <div
                key={i}
                className="pt-1.5 first:pt-0 flex justify-between items-center"
              >
                <div>
                  <div className="font-semibold text-gray-900">
                    {item.name} ×{item.quantity}
                  </div>
                  <div className="text-[11px] text-gray-500">
                    Weight: {item.weight} kg · Declared Value: ₦
                    {item.amount.toLocaleString()}
                  </div>
                </div>
                <div className="font-mono font-semibold text-gray-800">
                  ₦{item.total.toLocaleString()}
                </div>
              </div>
            ))}
          </div>
          <div className="bg-gray-50 px-3.5 py-2.5 border-t border-gray-200 space-y-1">
            <div className="flex justify-between text-[11px] text-gray-500">
              <span>
                Courier Service ({receipt.serviceType.toUpperCase()}):
              </span>
              <span>
                ₦
                {Math.max(
                  0,
                  receipt.shippingFeeNaira - (receipt.vatNaira || 0),
                ).toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between text-[11px] text-gray-500">
              <span>VAT:</span>
              <span>₦{(receipt.vatNaira || 0).toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-xs font-black text-gray-900 pt-1 border-t border-gray-200">
              <span>Total Courier Shipping Fee Paid:</span>
              <span className="text-emerald-700">
                ₦{receipt.shippingFeeNaira.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="text-[11px] text-gray-500 flex items-center justify-between bg-gray-50 px-3 py-2 rounded-lg border border-gray-200">
          <span>
            Delivery ETA:{" "}
            <strong className="text-gray-800">
              {receipt.deliveryEta || "Within 24 - 48 hrs"}
            </strong>
          </span>
          <a
            href={receipt.trackingUrl}
            target="_blank"
            rel="noreferrer"
            className="text-emerald-700 font-bold hover:underline"
          >
            Open Live Shipbubble Tracker ↗
          </a>
        </div>
      </div>
    </ModalShell>
  );
}

export default CourierReceiptModal;
