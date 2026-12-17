"use client";

import React from "react";
import { buildTrackOrderUrl } from "@/lib/api";
import type { OrderItem, VendorProfile } from "@/lib/types";
import type { OrdersState } from "@/hooks/use-orders-state";
import {
  getOrderDetailStatusLabel,
  getOrderTableStatusTone,
  isOrderSupplierFulfilled,
} from "@/lib/orders/orders-helpers";
import { Button, StatusBadge } from "@/components/utility";

interface OrderDetailDrawerProps {
  selectedOrder: OrderItem;
  vendor?: VendorProfile;
  ordersState: OrdersState;
  onBack: () => void;
  onSimulateTransfer?: (
    orderCode: string,
    amountNaira: number,
  ) => Promise<void>;
  onNavigateToPayments?: (tab?: string, subId?: string) => void;
  onNavigateToSettings?: (tab?: string, subId?: string) => void;
}

export function OrderDetailDrawer({
  selectedOrder,
  vendor,
  ordersState,
  onBack,
  onSimulateTransfer,
  onNavigateToPayments,
  onNavigateToSettings,
}: OrderDetailDrawerProps) {
  const {
    isLocalDevHost,
    sbUpdatingStatus,
    openShipbubbleModal,
    openDispatchModal,
    openCourierReceipt,
    setShowPrintModal,
    setShowRefundModal,
    simulateCourierStatus,
  } = ordersState;

  const isSupplierFulfilled = isOrderSupplierFulfilled(selectedOrder, vendor);

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-gray-500 mb-1 flex items-center gap-1.5">
            <button
              type="button"
              onClick={onBack}
              className="hover:text-emerald-700 underline cursor-pointer"
            >
              Orders
            </button>
            <span>/</span>
            <span>{selectedOrder.shortCode}</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">
            Order {selectedOrder.shortCode}
          </h1>
          <p className="text-xs text-gray-500 mt-0.5">
            {new Date(selectedOrder.createdAt).toLocaleDateString("en-NG", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
            {", "}
            {new Date(selectedOrder.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}{" "}
            · Sold by {vendor?.businessName || "My Store"}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <StatusBadge
              tone={getOrderTableStatusTone(selectedOrder.status)}
              label={getOrderDetailStatusLabel(selectedOrder)}
            />
            <StatusBadge tone="neutral" label="WhatsApp order" />
            <a
              href={buildTrackOrderUrl(selectedOrder.shortCode)}
              target="_blank"
              rel="noreferrer"
              className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 transition-all"
            >
              🔗 Customer Live Receipt (/track/{selectedOrder.shortCode}) ↗
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          {selectedOrder.courierShipment && (
            <Button
              variant="dark"
              size="sm"
              onClick={() => openCourierReceipt(selectedOrder.courierShipment!)}
            >
              🧾 Courier Receipt ({selectedOrder.courierShipment.receiptNumber})
            </Button>
          )}

          {isSupplierFulfilled ? (
            <span className="px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-800 text-xs font-bold flex items-center gap-1.5">
              <span>🚚</span>
              <span>
                Fulfilled &amp; Shipped by Supplier (Cost + Shipping Settled)
              </span>
            </span>
          ) : (
            <>
              {(selectedOrder.status === "PAID" ||
                selectedOrder.status === "PROCESSING" ||
                selectedOrder.status === "OUT_FOR_DELIVERY") && (
                <Button
                  variant="solid"
                  size="sm"
                  onClick={() => void openShipbubbleModal(selectedOrder)}
                >
                  🚚{" "}
                  {selectedOrder.courierShipment
                    ? "Change Courier (Shipbubble)"
                    : "Ship with Courier (Shipbubble)"}
                </Button>
              )}
              {(selectedOrder.status === "PAID" ||
                selectedOrder.status === "PROCESSING") && (
                <Button
                  variant="highlight"
                  size="sm"
                  onClick={() => openDispatchModal(selectedOrder)}
                >
                  🛵 Manual Bike Rider
                </Button>
              )}
              {selectedOrder.status === "OUT_FOR_DELIVERY" && (
                <Button
                  variant="highlight"
                  size="sm"
                  onClick={() => openDispatchModal(selectedOrder)}
                >
                  🛵 Update rider
                </Button>
              )}
            </>
          )}

          <Button
            variant="default"
            size="sm"
            onClick={() => setShowPrintModal(true)}
          >
            📦 Rider Waybill / Print Slip
          </Button>

          {selectedOrder.status !== "REFUNDED" &&
            (selectedOrder.status === "PAID" ||
              selectedOrder.status === "PARTIALLY_PAID" ||
              selectedOrder.status === "PROCESSING" ||
              selectedOrder.status === "OUT_FOR_DELIVERY") && (
              <Button
                variant="danger-outline"
                size="sm"
                onClick={() => setShowRefundModal(true)}
              >
                ↩️ Issue Instant Refund
              </Button>
            )}
        </div>
      </div>

      {/* Official Shipping Courier Receipt & Live Tracking Card */}
      {selectedOrder.courierShipment && (
        <div className="bg-white rounded-2xl border-2 border-emerald-200 p-5 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-3.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-lg">
                🚚
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-gray-900">
                    {selectedOrder.courierShipment.courierName}
                  </span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-900 border border-indigo-200">
                    Receipt: {selectedOrder.courierShipment.receiptNumber}
                  </span>
                  <StatusBadge
                    tone={
                      selectedOrder.courierShipment.status === "completed"
                        ? "success"
                        : selectedOrder.courierShipment.status ===
                              "in_transit" ||
                            selectedOrder.courierShipment.status === "picked_up"
                          ? "info"
                          : selectedOrder.courierShipment.status === "cancelled"
                            ? "danger"
                            : "warning"
                    }
                    label={selectedOrder.courierShipment.status.replace(
                      "_",
                      " ",
                    )}
                  />
                  {selectedOrder.courierShipment.autoBooked && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
                      ⚡ Auto-Booked on Paid
                    </span>
                  )}
                </div>
                <div className="text-xs text-gray-500 mt-0.5">
                  Waybill ID:{" "}
                  <span className="font-mono font-bold text-gray-800">
                    {selectedOrder.courierShipment.trackingCode}
                  </span>{" "}
                  · Package: {selectedOrder.courierShipment.packageWeightKg} kg
                  ({selectedOrder.courierShipment.boxName || "Small Box"}) · Fee
                  Paid:{" "}
                  <span className="font-bold text-emerald-800">
                    ₦
                    {selectedOrder.courierShipment.shippingFeeNaira.toLocaleString()}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="dark"
                size="sm"
                onClick={() =>
                  openCourierReceipt(selectedOrder.courierShipment!)
                }
              >
                🧾 View Official Courier Receipt
              </Button>
              <a
                href={selectedOrder.courierShipment.trackingUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-xs font-semibold rounded-lg transition-all"
              >
                Track on Shipbubble ↗
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="text-gray-600">
              <span className="font-semibold text-gray-800">
                Delivering To:
              </span>{" "}
              {selectedOrder.courierShipment.shipTo.address}
              {selectedOrder.courierShipment.deliveryEta
                ? ` · ETA: ${selectedOrder.courierShipment.deliveryEta}`
                : ""}
            </div>

            {isLocalDevHost && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-gray-500 mr-1">
                  Courier Webhook Test:
                </span>
                <Button
                  variant="default"
                  size="xs"
                  disabled={sbUpdatingStatus}
                  onClick={() =>
                    void simulateCourierStatus(
                      selectedOrder.shortCode,
                      "picked_up",
                    )
                  }
                >
                  📦 Picked Up
                </Button>
                <Button
                  variant="default"
                  size="xs"
                  disabled={sbUpdatingStatus}
                  onClick={() =>
                    void simulateCourierStatus(
                      selectedOrder.shortCode,
                      "in_transit",
                    )
                  }
                >
                  🚚 In Transit
                </Button>
                <Button
                  variant="solid"
                  size="xs"
                  disabled={sbUpdatingStatus}
                  onClick={() =>
                    void simulateCourierStatus(
                      selectedOrder.shortCode,
                      "completed",
                    )
                  }
                >
                  ✅ Delivered (Unlock Escrow)
                </Button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2 Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order items card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">Order items</h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-gray-100 text-gray-700">
                {selectedOrder.quantity || 2} units
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-2.5">Product</th>
                    <th className="px-4 py-2.5">Price</th>
                    <th className="px-4 py-2.5">Qty</th>
                    <th className="px-4 py-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  {selectedOrder.items && selectedOrder.items.length > 0 ? (
                    selectedOrder.items.map((it, idx) => (
                      <tr key={it.id || idx}>
                        <td className="px-4 py-3 flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-lg">
                            🛍️
                          </div>
                          <div>
                            <div className="font-semibold text-gray-900">
                              {it.productName}
                            </div>
                            {it.variantName ? (
                              <div className="text-[11px] font-medium text-emerald-700">
                                {it.variantName}{" "}
                                {it.variantSku ? `· ${it.variantSku}` : ""}
                              </div>
                            ) : (
                              <div className="text-[11px] text-gray-400">
                                {it.productSku || ""}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-medium">
                          {it.unitPriceFormatted ||
                            `₦${(Number(it.unitPriceKobo) / 100).toLocaleString()}`}
                        </td>
                        <td className="px-4 py-3 font-medium">{it.quantity}</td>
                        <td className="px-4 py-3 text-right font-bold text-gray-900">
                          {it.subtotalFormatted ||
                            `₦${(Number(it.subtotalKobo) / 100).toLocaleString()}`}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td className="px-4 py-3 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-lg">
                          🧴
                        </div>
                        <div>
                          <div className="font-semibold text-gray-900">
                            {selectedOrder.productName || "Product"}
                          </div>
                          {selectedOrder.variantName ? (
                            <div className="text-[11px] font-medium text-emerald-700">
                              {selectedOrder.variantName}{" "}
                              {selectedOrder.variantSku
                                ? `· ${selectedOrder.variantSku}`
                                : ""}
                            </div>
                          ) : (
                            <div className="text-[11px] text-gray-400">
                              {selectedOrder.productSku || ""}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 font-medium">
                        ₦
                        {Math.round(
                          Number(
                            selectedOrder.subtotalKobo ||
                              selectedOrder.totalAmountKobo,
                          ) /
                            (selectedOrder.quantity || 1) /
                            100,
                        ).toLocaleString()}
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {selectedOrder.quantity || 1}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-gray-900">
                        {selectedOrder.totalAmountFormatted ||
                          `₦${selectedOrder.totalAmountNaira.toLocaleString()}`}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-gray-100 pt-2 text-xs">
              <div className="py-2 flex justify-between text-gray-600">
                <span>Items subtotal</span>
                <span className="font-semibold text-gray-900">
                  {selectedOrder.subtotalFormatted ||
                    selectedOrder.totalAmountFormatted}
                </span>
              </div>
              <div className="py-2 flex justify-between text-gray-600">
                <span>Shipping charged</span>
                <span className="font-semibold text-gray-900">
                  {selectedOrder.shippingFeeFormatted || "₦0"} ·{" "}
                  {selectedOrder.shippingZoneName || "Delivery"}
                </span>
              </div>
              {selectedOrder.discountAmountFormatted &&
                selectedOrder.discountAmountFormatted !== "₦0" && (
                  <div className="py-2 flex justify-between text-emerald-700">
                    <span>
                      Discount applied ({selectedOrder.discountCode || "Promo"})
                    </span>
                    <span className="font-semibold">
                      -{selectedOrder.discountAmountFormatted}
                    </span>
                  </div>
                )}
              <div className="py-2.5 flex justify-between text-sm font-bold text-gray-900">
                <span>Customer paid</span>
                <span>
                  {selectedOrder.amountPaidFormatted ||
                    selectedOrder.totalAmountFormatted}
                </span>
              </div>
              {selectedOrder.remainingBalanceFormatted &&
                selectedOrder.remainingBalanceFormatted !== "₦0" && (
                  <div className="py-2 flex justify-between text-amber-700 font-semibold">
                    <span>Remaining balance</span>
                    <span>{selectedOrder.remainingBalanceFormatted}</span>
                  </div>
                )}
            </div>
          </div>

          {/* Order fulfillment card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Order fulfillment
              </h3>
              <p className="text-[11px] text-gray-400">
                Delivery &amp; Courier Dispatch
              </p>
            </div>

            <div className="divide-y divide-gray-100">
              <div className="py-2.5 flex justify-between">
                <span className="text-gray-500">Destination</span>
                <span className="font-semibold text-gray-900">
                  {selectedOrder.deliveryAddress ||
                    selectedOrder.shippingZoneName ||
                    "Standard Delivery"}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-gray-500">Dispatch Rider</span>
                <span className="font-semibold text-gray-900">
                  {selectedOrder.riderPhone
                    ? `📞 ${selectedOrder.riderPhone}`
                    : "Not assigned"}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-gray-500">Fulfillment status</span>
                <span
                  className={`font-semibold ${
                    selectedOrder.status === "OUT_FOR_DELIVERY"
                      ? "text-blue-700 font-bold"
                      : selectedOrder.status === "FULFILLED"
                        ? "text-emerald-700 font-bold"
                        : selectedOrder.status === "PAID"
                          ? "text-emerald-800"
                          : "text-amber-800"
                  }`}
                >
                  {selectedOrder.status === "OUT_FOR_DELIVERY"
                    ? `🚚 Out for Delivery${selectedOrder.riderPhone ? ` (${selectedOrder.riderPhone})` : ""}`
                    : selectedOrder.status === "FULFILLED"
                      ? "✅ Delivered & Complete"
                      : selectedOrder.status === "PAID"
                        ? "🟢 Paid · Ready for Dispatch"
                        : selectedOrder.status === "PENDING_PAYMENT"
                          ? "🟡 Awaiting Payment"
                          : selectedOrder.status}
                </span>
              </div>
            </div>

            <div className="p-4 bg-blue-50/70 border border-blue-100 rounded-xl space-y-1">
              <div className="font-bold text-blue-900 flex items-center gap-1.5">
                <span>ℹ</span>
                <span>WhatsApp Live Sync</span>
              </div>
              <p className="text-[11px] text-blue-800 leading-relaxed">
                {selectedOrder.status === "OUT_FOR_DELIVERY"
                  ? `Package marked Out for Delivery. Buyer received automated WhatsApp alert${selectedOrder.riderPhone ? ` with rider contact ${selectedOrder.riderPhone}` : ""}.`
                  : selectedOrder.status === "PAID"
                    ? "Payment confirmed. Click 'Dispatch Order' to hand to courier and notify the customer on WhatsApp."
                    : `Order ${selectedOrder.shortCode} is synchronized live with customer WhatsApp thread.`}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              {isLocalDevHost &&
                (selectedOrder.status === "PENDING_PAYMENT" ||
                  selectedOrder.status === "PARTIALLY_PAID") &&
                onSimulateTransfer && (
                  <Button
                    variant="solid"
                    size="sm"
                    onClick={() => {
                      const amountNaira =
                        Number(
                          BigInt(selectedOrder.totalAmountKobo) -
                            (selectedOrder.amountPaidKobo
                              ? BigInt(selectedOrder.amountPaidKobo)
                              : 0n),
                        ) / 100;
                      void onSimulateTransfer(
                        selectedOrder.shortCode,
                        amountNaira,
                      );
                    }}
                  >
                    ⚡ Simulate Bank Transfer (Test Payment)
                  </Button>
                )}
              {(selectedOrder.status === "PAID" ||
                selectedOrder.status === "PROCESSING") && (
                <Button
                  variant="solid"
                  size="sm"
                  onClick={() => openDispatchModal(selectedOrder)}
                >
                  🚚 Dispatch Order &amp; Notify Customer
                </Button>
              )}
              {!isSupplierFulfilled &&
                selectedOrder.status === "OUT_FOR_DELIVERY" && (
                  <Button
                    variant="highlight"
                    size="sm"
                    onClick={() => openDispatchModal(selectedOrder)}
                  >
                    🛵 Update Dispatch Rider
                  </Button>
                )}
              <a
                href={`https://wa.me/${selectedOrder.customerPhone.replace(/\+/g, "")}?text=${encodeURIComponent(
                  `Hello ${selectedOrder.customerName}, regarding your Order ${selectedOrder.shortCode}: It is currently being processed for delivery!`,
                )}`}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2 border border-gray-300 hover:border-gray-500 hover:bg-gray-100 hover:text-gray-900 text-gray-700 text-xs font-semibold rounded-lg shadow-2xs hover:shadow-xs transition-all cursor-pointer active:scale-95 flex items-center gap-1.5"
              >
                <span>Message customer on WhatsApp</span>
                <span>↗</span>
              </a>
            </div>
          </div>

          {/* Conversation context card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-3 text-xs">
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Conversation context
              </h3>
              <p className="text-[11px] text-gray-400">
                WhatsApp · {selectedOrder.customerPhone} · Sales co-pilot
              </p>
            </div>

            <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-1">
              <div className="font-semibold text-gray-900 text-xs">
                {selectedOrder.customerName}
              </div>
              <p className="text-gray-700 leading-relaxed">
                Purchased {selectedOrder.quantity}x {selectedOrder.productName}{" "}
                ({selectedOrder.shortCode}).
              </p>
              <div className="text-[10px] text-emerald-700 font-medium pt-1">
                Verified Order Context
              </div>
            </div>

            <button
              type="button"
              onClick={() => onNavigateToSettings?.("conversations")}
              className="text-xs text-emerald-700 hover:text-emerald-800 font-medium block pt-1 text-left cursor-pointer"
            >
              Settings → Sales co-pilot → Open conversation ↗
            </button>
          </div>
        </div>

        {/* Right Column (1 Col) */}
        <div className="space-y-6">
          {/* Order journey stepper */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
            <h3 className="text-xs font-bold text-gray-900">Order journey</h3>

            <div className="space-y-3.5 relative pl-4 border-l-2 border-emerald-500">
              <div>
                <div className="font-bold text-gray-900 flex items-center gap-1.5">
                  <span className="text-emerald-600">✓</span>
                  <span>Order received</span>
                </div>
                <div className="text-[11px] text-gray-400 mt-0.5">
                  {new Date(selectedOrder.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  · WhatsApp order
                </div>
              </div>

              <div>
                <div className="font-bold text-gray-900 flex items-center gap-1.5">
                  <span
                    className={
                      selectedOrder.status !== "PENDING_PAYMENT"
                        ? "text-emerald-600"
                        : "text-amber-500"
                    }
                  >
                    {selectedOrder.status !== "PENDING_PAYMENT" ? "✓" : "○"}
                  </span>
                  <span>
                    {selectedOrder.status !== "PENDING_PAYMENT"
                      ? "Payment confirmed"
                      : "Payment pending"}
                  </span>
                </div>
                <div className="text-[11px] text-gray-400 mt-0.5">
                  {selectedOrder.paidAt
                    ? `${new Date(selectedOrder.paidAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · Verified gateway event`
                    : selectedOrder.status === "PAID"
                      ? "Verified gateway event"
                      : "Awaiting customer bank transfer"}
                </div>
              </div>

              <div>
                <div
                  className={`font-semibold flex items-center gap-1.5 ${
                    selectedOrder.status === "OUT_FOR_DELIVERY" ||
                    selectedOrder.status === "FULFILLED"
                      ? "text-emerald-700 font-bold"
                      : "text-gray-700"
                  }`}
                >
                  <span
                    className={
                      selectedOrder.status === "OUT_FOR_DELIVERY" ||
                      selectedOrder.status === "FULFILLED"
                        ? "text-emerald-600"
                        : "text-gray-400"
                    }
                  >
                    {selectedOrder.status === "OUT_FOR_DELIVERY" ||
                    selectedOrder.status === "FULFILLED"
                      ? "✓"
                      : "○"}
                  </span>
                  <span>Out for delivery</span>
                </div>
                <div className="text-[11px] text-gray-400 mt-0.5">
                  {selectedOrder.dispatchedAt
                    ? `${new Date(selectedOrder.dispatchedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · Dispatched${selectedOrder.riderPhone ? ` (${selectedOrder.riderPhone})` : ""}`
                    : selectedOrder.status === "OUT_FOR_DELIVERY"
                      ? `Dispatched${selectedOrder.riderPhone ? ` · Rider: ${selectedOrder.riderPhone}` : ""}`
                      : "Awaiting dispatch rider assignment"}
                </div>
              </div>

              <div>
                <div
                  className={`font-semibold flex items-center gap-1.5 ${
                    selectedOrder.status === "FULFILLED"
                      ? "text-emerald-700 font-bold"
                      : "text-gray-400"
                  }`}
                >
                  <span>{selectedOrder.status === "FULFILLED" ? "✓" : "○"}</span>
                  <span>Delivered</span>
                </div>
                <div className="text-[11px] text-gray-400 mt-0.5">
                  {selectedOrder.status === "FULFILLED"
                    ? "Successfully completed"
                    : "Pending delivery completion"}
                </div>
              </div>
            </div>
          </div>

          {/* Customer & Delivery card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-gray-900">
                Customer &amp; Delivery
              </h3>
              <a
                href={buildTrackOrderUrl(selectedOrder.shortCode)}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-semibold text-emerald-700 hover:underline"
              >
                Open Live Tracker ↗
              </a>
            </div>
            <div>
              <div className="font-bold text-gray-900 text-sm">
                {selectedOrder.customerName}
              </div>
              <div className="text-[11px] text-gray-400 mt-0.5">
                WhatsApp · {selectedOrder.customerPhone}
              </div>
              {selectedOrder.alternatePhone && (
                <div className="text-[11px] text-emerald-800 font-semibold mt-0.5">
                  📞 Alternate / Gate Phone: {selectedOrder.alternatePhone}
                </div>
              )}
            </div>
            <div className="pt-2 border-t border-gray-100 space-y-2">
              <div className="flex items-center justify-between text-gray-500">
                <span>Zone:</span>
                <span className="font-semibold text-gray-900">
                  {selectedOrder.shippingZoneName || "Standard Delivery"}
                </span>
              </div>
              <div className="text-gray-500">
                <span className="text-[11px] font-medium text-gray-700">
                  Street Delivery Address:
                </span>
                <div
                  className={`mt-1 p-2.5 rounded-lg text-xs leading-relaxed ${
                    selectedOrder.deliveryAddress
                      ? "bg-emerald-50 text-emerald-950 border border-emerald-200 font-medium"
                      : "bg-amber-50 text-amber-900 border border-amber-200 italic"
                  }`}
                >
                  {selectedOrder.deliveryAddress
                    ? `🏠 ${selectedOrder.deliveryAddress}`
                    : "⏳ Awaiting buyer street address via WhatsApp or /track link"}
                </div>
              </div>
              {selectedOrder.deliveryLandmark && (
                <div className="text-gray-500">
                  <span className="text-[11px] font-medium text-gray-700">
                    Prominent Landmark / Gate Directions:
                  </span>
                  <div className="mt-1 p-2.5 rounded-lg text-xs leading-relaxed bg-blue-50 text-blue-950 border border-blue-200 font-medium">
                    🧭 {selectedOrder.deliveryLandmark}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Payment allocation card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
            <h3 className="text-xs font-bold text-gray-900">
              Payment allocation
            </h3>
            <div className="divide-y divide-gray-100">
              <div className="py-2 flex justify-between">
                <span className="text-gray-500">Gateway reference</span>
                <span className="font-semibold text-gray-900 font-mono">
                  {selectedOrder.paymentTransactionRef || "GW-1042"}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-gray-500">Amount verified</span>
                <span className="font-bold text-emerald-700">
                  {selectedOrder.amountPaidFormatted ||
                    selectedOrder.totalAmountFormatted}
                </span>
              </div>
              {selectedOrder.status === "REFUNDED" && (
                <div className="py-2 flex justify-between text-rose-700">
                  <span>
                    Refunded ({selectedOrder.refundReference || "Processed"})
                  </span>
                  <span className="font-bold">
                    -
                    {selectedOrder.refundedAmountFormatted ||
                      selectedOrder.amountPaidFormatted}
                  </span>
                </div>
              )}
            </div>

            <Button
              variant="default"
              fullWidth
              size="sm"
              onClick={() =>
                onNavigateToPayments?.("detail", selectedOrder.shortCode)
              }
            >
              View split transaction →
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default OrderDetailDrawer;
