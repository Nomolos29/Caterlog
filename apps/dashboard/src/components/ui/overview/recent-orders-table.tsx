"use client";

import { ClockIcon } from "@/components/icons";
import { StatusBadge } from "@/components/utility";
import { TableActionMenu } from "@/components/utility/table-action-menu";
import type { OrderItem } from "@/lib/types";

export interface RecentOrdersTableProps {
  needsAttention: OrderItem[];
  onSelectOrder?: (order: OrderItem) => void;
  onViewAllOrders?: () => void;
}

export function RecentOrdersTable({
  needsAttention,
  onSelectOrder,
  onViewAllOrders,
}: RecentOrdersTableProps) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-hidden">
      <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <h2 className="text-base font-bold text-gray-900">Needs Attention</h2>
          {needsAttention.length > 0 && (
            <StatusBadge
              label={`${needsAttention.length} URGENT`}
              tone="danger"
            />
          )}
        </div>
        <button
          type="button"
          onClick={onViewAllOrders}
          className="text-xs font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
        >
          View All Orders
        </button>
      </div>

      {needsAttention.length === 0 ? (
        <div className="py-16 px-4 text-center flex flex-col items-center justify-center">
          <div className="w-16 h-16 rounded-3xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-4 text-2xl font-bold ring-8 ring-emerald-500/[0.04]">
            ✓
          </div>
          <p className="text-xl font-black text-gray-900 tracking-tight">
            All Caught Up!
          </p>
          <p className="text-xs sm:text-sm text-gray-500 mt-1 max-w-md">
            No pending orders or expiring checkout holds requiring attention
            right now.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[680px]">
            <thead className="bg-gray-50/50 text-[11px] uppercase font-bold text-gray-400 border-b border-gray-100 whitespace-nowrap">
              <tr>
                <th className="py-3 px-6 whitespace-nowrap">Customer</th>
                <th className="py-3 px-6 whitespace-nowrap">Order Reference</th>
                <th className="py-3 px-6 whitespace-nowrap">
                  Status / Time Remaining
                </th>
                <th className="py-3 px-6 whitespace-nowrap">Amount</th>
                <th className="py-3 px-6 text-right whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 whitespace-nowrap">
              {needsAttention.map((order) => (
                <tr
                  key={order.id}
                  onClick={() => onSelectOrder?.(order)}
                  className="hover:bg-gray-50/70 transition-all cursor-pointer whitespace-nowrap"
                >
                  <td className="py-4 px-6 whitespace-nowrap">
                    <div className="flex items-center gap-3 whitespace-nowrap">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0">
                        {order.customerName.charAt(0)}
                      </div>
                      <div className="whitespace-nowrap">
                        <div className="font-semibold text-gray-900 text-xs whitespace-nowrap">
                          {order.customerName}
                        </div>
                        <div className="text-[11px] text-gray-400 whitespace-nowrap">
                          {order.customerPhone}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6 font-mono text-xs font-semibold text-gray-700 whitespace-nowrap">
                    {order.shortCode}
                  </td>
                  <td className="py-4 px-6 whitespace-nowrap">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-600 whitespace-nowrap">
                      <ClockIcon className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span className="whitespace-nowrap">
                        Awaiting Transfer
                      </span>
                    </div>
                  </td>
                  <td className="py-4 px-6 font-bold text-gray-900 text-xs whitespace-nowrap">
                    {order.totalAmountFormatted}
                  </td>
                  <td className="py-4 px-6 text-right whitespace-nowrap">
                    <TableActionMenu
                      items={[
                        {
                          label: "Inspect Order",
                          icon: "👁️",
                          variant: "emerald",
                          onClick: () => onSelectOrder?.(order),
                        },
                        {
                          label: "Message Buyer on WhatsApp",
                          icon: "💬",
                          onClick: () =>
                            window.open(
                              `https://wa.me/${order.customerPhone.replace(/\+/g, "")}`,
                              "_blank",
                            ),
                        },
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
