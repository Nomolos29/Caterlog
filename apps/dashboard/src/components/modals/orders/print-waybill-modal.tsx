"use client";

import React from "react";
import type { OrderItem, OrderWaybill } from "@/lib/types";
import { Button, ModalShell } from "@/components/utility";

interface PrintWaybillModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: OrderItem;
  waybillData: OrderWaybill | null;
  vendorBusinessName?: string;
}

export function PrintWaybillModal({
  isOpen,
  onClose,
  order,
  waybillData,
  vendorBusinessName,
}: PrintWaybillModalProps) {
  const whatsappText =
    waybillData?.whatsappRiderText ||
    `📦 *DISPATCH WAYBILL #WB-${order.shortCode}*\n👤 *Buyer:* ${order.customerName}\n📞 *Phone:* ${order.customerPhone}${
      order.alternatePhone ? `\n📞 *Alt Phone:* ${order.alternatePhone}` : ""
    }\n🏠 *Address:* ${order.deliveryAddress || order.shippingZoneName || "Standard"}${
      order.deliveryLandmark
        ? `\n🧭 *Landmark:* ${order.deliveryLandmark}`
        : ""
    }\n🛍️ *Item:* ${order.productName} ×${order.quantity}\n💳 *Payment:* PAID IN ADVANCE — DO NOT COLLECT CASH`;

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      badge="Dispatch Waybill"
      title="📦 Dispatch Rider Waybill & Packing Slip"
      subtitle="Print for package box or forward directly to dispatch rider on WhatsApp"
      size="md"
      footer={
        <div className="flex flex-col sm:flex-row gap-2 w-full">
          <a
            href={`https://wa.me/${(order.riderPhone || "").replace(/\D/g, "")}?text=${encodeURIComponent(whatsappText)}`}
            target="_blank"
            rel="noreferrer"
            className="flex-1 py-2.5 px-3 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-xl text-center shadow-2xs transition-all cursor-pointer"
          >
            📲 Send Waybill to Rider on WhatsApp
          </a>
          <Button variant="dark" size="sm" onClick={() => window.print()}>
            🖨️ Print Slip
          </Button>
          <Button variant="default" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="font-mono text-xs space-y-2 text-gray-800 p-4 bg-gray-50 rounded-xl border border-gray-200">
        <div className="text-center font-bold text-sm">
          {waybillData?.waybillNumber || `WB-${order.shortCode}`} · CATERLOG
          WAYBILL
        </div>
        <div className="text-center text-[10px] text-gray-500">
          {waybillData?.vendorName || vendorBusinessName || "My Store"} · Order
          #{order.shortCode}
        </div>
        <div className="border-t border-dashed my-2" />
        <div>
          <span className="font-bold">BUYER:</span> {order.customerName}
        </div>
        <div>
          <span className="font-bold">PRIMARY PHONE:</span>{" "}
          {order.customerPhone}
        </div>
        {(waybillData?.alternatePhone || order.alternatePhone) && (
          <div>
            <span className="font-bold">ALT / GATE PHONE:</span>{" "}
            {waybillData?.alternatePhone || order.alternatePhone}
          </div>
        )}
        <div>
          <span className="font-bold">ZONE:</span>{" "}
          {order.shippingZoneName || "Standard Delivery"}
        </div>
        <div>
          <span className="font-bold">ADDRESS:</span>{" "}
          {order.deliveryAddress || "Pending buyer street address"}
        </div>
        {(waybillData?.deliveryLandmark || order.deliveryLandmark) && (
          <div>
            <span className="font-bold">LANDMARK:</span>{" "}
            {waybillData?.deliveryLandmark || order.deliveryLandmark}
          </div>
        )}
        <div className="border-t border-dashed my-2" />
        <div className="font-bold">ITEMS ({order.quantity || 1} units):</div>
        {waybillData?.items && waybillData.items.length > 0 ? (
          waybillData.items.map((it, idx) => (
            <div key={idx}>
              • {it.name} ({it.sku}) ×{it.quantity}
            </div>
          ))
        ) : (
          <div>
            • {order.productName} ×{order.quantity || 1}
          </div>
        )}
        <div className="border-t border-dashed my-2" />
        <div className="p-2 rounded bg-emerald-100/80 text-center text-[11px] text-emerald-900 font-bold">
          {waybillData?.paymentStamp ||
            (order.status === "PAID" ||
            order.status === "PROCESSING" ||
            order.status === "OUT_FOR_DELIVERY" ||
            order.status === "FULFILLED"
              ? "✅ PAID IN ADVANCE — DO NOT COLLECT CASH FROM CUSTOMER"
              : `⚠️ COLLECT ON DELIVERY / PENDING: ${order.totalAmountFormatted}`)}
        </div>
      </div>
    </ModalShell>
  );
}

export default PrintWaybillModal;
