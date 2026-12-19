"use client";

import React from "react";
import { buildTrackOrderUrl } from "@/lib/api";
import type { OrderItem } from "@/lib/types";
import { StatusBadge } from "@/components/utility";
import { TableActionMenu } from "@/components/utility/table-action-menu";
import { getOrderTableStatusTone } from "@/lib/orders/orders-helpers";
import { OrderBulkActionBar } from "./order-bulk-action-bar";

interface OrdersTableProps {
  filteredOrders: OrderItem[];
  selectedOrderIds: Set<string>;
  onToggleSelectOrder: (orderId: string) => void;
  onToggleSelectAll: () => void;
  onClearSelection: () => void;
  onExportSelected: () => void;
  onSelectOrder: (order: OrderItem) => void;
  onSimulateTransfer?: (
    orderCode: string,
    amountNaira: number,
  ) => Promise<void>;
}

export function OrdersTable({
  filteredOrders,
  selectedOrderIds,
  onToggleSelectOrder,
  onToggleSelectAll,
  onClearSelection,
  onExportSelected,
  onSelectOrder,
  onSimulateTransfer,
}: OrdersTableProps) {
  const allSelected =
    filteredOrders.length > 0 &&
    filteredOrders.every((o) => selectedOrderIds.has(o.id));

  return (
    <div
      data-tour="orders-table-wrapper"
      className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden"
    >
      <OrderBulkActionBar
        selectedCount={selectedOrderIds.size}
        onExportSelected={onExportSelected}
        onClearSelection={onClearSelection}
      />

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs min-w-[760px]">
          <thead className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">
            <tr>
              <th className="py-3.5 pl-5 pr-2 w-10">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={onToggleSelectAll}
                  className="rounded text-emerald-600 cursor-pointer"
                />
              </th>
              <th className="py-3.5 px-5 whitespace-nowrap">Order ID</th>
              <th className="py-3.5 px-5 whitespace-nowrap">Customer</th>
              <th className="py-3.5 px-5 whitespace-nowrap">Product</th>
              <th className="py-3.5 px-5 whitespace-nowrap">Amount</th>
              <th className="py-3.5 px-5 whitespace-nowrap">Status</th>
              <th className="py-3.5 px-5 text-right whitespace-nowrap">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 text-gray-700 whitespace-nowrap">
            {filteredOrders.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-gray-400">
                  <div className="flex flex-col items-center justify-center">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3 text-lg font-bold">
                      🛒
                    </div>
                    <p className="text-sm font-bold text-gray-900">
                      No matching orders found
                    </p>
                    <p className="text-xs text-gray-400 mt-1 max-w-sm">
                      No orders match your selected filter criteria.
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredOrders.map((o) => (
                <tr
                  key={o.id}
                  onClick={() => onSelectOrder(o)}
                  className="hover:bg-gray-50 cursor-pointer transition-colors whitespace-nowrap"
                >
                  <td
                    className="py-3.5 pl-5 pr-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={selectedOrderIds.has(o.id)}
                      onChange={() => onToggleSelectOrder(o.id)}
                      className="rounded text-emerald-600 cursor-pointer"
                    />
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <span className="font-mono font-bold text-gray-900 whitespace-nowrap">
                      {o.shortCode}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <div className="font-semibold text-gray-900 whitespace-nowrap">
                      {o.customerName}
                    </div>
                    <div className="text-[11px] text-gray-400 whitespace-nowrap">
                      {o.customerPhone}
                    </div>
                    {o.deliveryAddress ? (
                      <div
                        className="text-[11px] text-emerald-800 font-medium whitespace-nowrap"
                        title={o.deliveryAddress}
                      >
                        📍 {o.deliveryAddress}
                      </div>
                    ) : (
                      <div className="text-[10px] text-gray-400 whitespace-nowrap">
                        🚚 {o.shippingZoneName || "Standard Delivery"}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <div className="font-medium text-gray-900 whitespace-nowrap">
                      {o.productName}
                    </div>
                    {o.variantName ? (
                      <div className="text-[11px] font-semibold text-emerald-700 whitespace-nowrap">
                        {o.variantName}{" "}
                        {o.variantSku ? `(${o.variantSku})` : ""} · {o.quantity}{" "}
                        unit(s)
                      </div>
                    ) : o.items && o.items.length > 1 ? (
                      <div className="text-[11px] font-medium text-emerald-700 whitespace-nowrap">
                        🛒 {o.items.length} cart items · {o.quantity} unit(s)
                        total
                      </div>
                    ) : (
                      <div className="text-[11px] text-gray-400 whitespace-nowrap">
                        {o.quantity} unit(s)
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-5 font-bold text-gray-900 whitespace-nowrap">
                    {o.totalAmountFormatted ||
                      `₦${o.totalAmountNaira.toLocaleString()}`}
                  </td>
                  <td className="py-3.5 px-5 whitespace-nowrap">
                    <StatusBadge
                      tone={getOrderTableStatusTone(o.status)}
                      label={o.status.replace(/_/g, " ")}
                    />
                  </td>
                  <td className="py-3.5 px-5 text-right whitespace-nowrap">
                    <TableActionMenu
                      items={[
                        {
                          label: "View Order Detail",
                          icon: "👁️",
                          variant: "emerald",
                          onClick: () => onSelectOrder(o),
                        },
                        ...(o.status === "PENDING_PAYMENT" && onSimulateTransfer
                          ? [
                              {
                                label: `Simulate ₦${o.totalAmountNaira.toLocaleString()} Transfer`,
                                icon: "⚡",
                                variant: "emerald" as const,
                                onClick: () =>
                                  void onSimulateTransfer(
                                    o.shortCode,
                                    o.totalAmountNaira,
                                  ),
                              },
                            ]
                          : []),
                        {
                          label: "Open Live Customer Tracker",
                          icon: "🔗",
                          onClick: () =>
                            window.open(
                              buildTrackOrderUrl(o.shortCode),
                              "_blank",
                            ),
                        },
                        {
                          label: "Chat Buyer on WhatsApp",
                          icon: "💬",
                          onClick: () =>
                            window.open(
                              `https://wa.me/${o.customerPhone.replace(/\+/g, "")}`,
                              "_blank",
                            ),
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default OrdersTable;
