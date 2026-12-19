"use client";

import { TableActionMenu } from "@/components/utility/table-action-menu";
import {
  UniversalRecordFilter,
  type UniversalRecordFilterState,
} from "@/components/utility/universal-record-filter";
import type { WholesaleBookingItem } from "@/lib/types";
import {
  BOOKING_CHANNEL_OPTIONS,
  BOOKING_STATUS_OPTIONS,
} from "@/lib/bookings/bookings-helpers";

export interface BookingsTableProps {
  totalCount: number;
  filteredBookings: WholesaleBookingItem[];
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  universalFilter: UniversalRecordFilterState;
  onUniversalFilterChange: (next: UniversalRecordFilterState) => void;
  onApprove: (id: string) => void;
  onSimulateDeposit: (id: string) => void;
  onMarkReady: (id: string) => void;
  onFulfill: (id: string) => void;
  onCancel: (id: string) => void;
}

export function BookingsTable({
  totalCount,
  filteredBookings,
  searchQuery,
  onSearchQueryChange,
  universalFilter,
  onUniversalFilterChange,
  onApprove,
  onSimulateDeposit,
  onMarkReady,
  onFulfill,
  onCancel,
}: BookingsTableProps) {
  return (
    <div className="space-y-4">
      {/* Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-gray-100 shadow-2xs">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            placeholder="Search booking reference, client name, organization, or SKU..."
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            className="text-xs bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 focus:outline-none focus:border-emerald-500 w-full"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <UniversalRecordFilter
            value={universalFilter}
            onChange={onUniversalFilterChange}
            groupLabel="Booking Status"
            channelOptions={BOOKING_CHANNEL_OPTIONS}
            groupOptions={BOOKING_STATUS_OPTIONS}
          />
          <div className="text-xs text-gray-500 whitespace-nowrap">
            Showing{" "}
            <strong className="text-gray-900">{filteredBookings.length}</strong>{" "}
            of <strong className="text-gray-900">{totalCount}</strong> bookings
          </div>
        </div>
      </div>

      {/* Bookings Table Card */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[860px]">
            <thead className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider whitespace-nowrap">
              <tr>
                <th className="py-3 px-5 whitespace-nowrap">Ref / Client</th>
                <th className="py-3 px-4 whitespace-nowrap">Channel</th>
                <th className="py-3 px-4 whitespace-nowrap">
                  Booked Item &amp; Qty
                </th>
                <th className="py-3 px-4 whitespace-nowrap">Total Value</th>
                <th className="py-3 px-4 whitespace-nowrap">Deposit Status</th>
                <th className="py-3 px-4 whitespace-nowrap">Target Date</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-5 text-right whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 whitespace-nowrap">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    <div className="flex flex-col items-center justify-center">
                      <span className="text-3xl mb-2">📋</span>
                      <span className="text-sm font-bold text-gray-800">
                        No bookings match this status tab
                      </span>
                      <span className="text-xs text-gray-400 mt-0.5">
                        Click &ldquo;+ New Wholesale Booking&rdquo; to record a
                        bulk reservation.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredBookings.map((b) => (
                  <tr
                    key={b.id}
                    className="hover:bg-gray-50/60 transition-colors whitespace-nowrap"
                  >
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <div className="font-bold text-gray-900 text-xs font-mono whitespace-nowrap">
                        {b.reference}
                      </div>
                      <div className="font-semibold text-gray-800 mt-0.5 whitespace-nowrap">
                        {b.clientName}
                      </div>
                      {b.clientOrganization && (
                        <div className="text-[10px] text-gray-400 whitespace-nowrap">
                          {b.clientOrganization}
                        </div>
                      )}
                      <div className="text-[10px] text-gray-400 whitespace-nowrap">
                        {b.clientPhone}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${
                          b.channel === "WHATSAPP"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : b.channel === "INSTAGRAM"
                              ? "bg-pink-50 text-pink-700 border-pink-200"
                              : "bg-blue-50 text-blue-700 border-blue-200"
                        }`}
                      >
                        <span>
                          {b.channel === "WHATSAPP"
                            ? "🟢"
                            : b.channel === "INSTAGRAM"
                              ? "📸"
                              : "🔵"}
                        </span>
                        <span>{b.channel}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-bold text-gray-900 whitespace-nowrap">
                        {b.productName}
                      </div>
                      <div className="text-[10px] text-gray-400 font-mono whitespace-nowrap">
                        {b.productSku} · ₦{b.unitPriceNaira.toLocaleString()} /
                        unit
                      </div>
                      <span className="inline-block mt-1 font-bold text-xs bg-gray-100 text-gray-800 px-2 py-0.5 rounded whitespace-nowrap">
                        Qty: {b.quantity} units
                      </span>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-extrabold text-gray-900 text-xs whitespace-nowrap">
                        ₦{b.totalAmountNaira.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-gray-500 whitespace-nowrap">
                        Req: ₦{b.depositRequiredNaira.toLocaleString()}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap ${
                          b.depositStatus === "PAID"
                            ? "bg-emerald-100 text-emerald-800"
                            : b.depositStatus === "PARTIAL"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-50 text-rose-700 border border-rose-200"
                        }`}
                      >
                        {b.depositStatus === "PAID"
                          ? "✓ Deposit Paid"
                          : "Unpaid Deposit"}
                      </span>
                      <div className="text-[10px] text-gray-400 mt-0.5 whitespace-nowrap">
                        ₦{b.depositPaidNaira.toLocaleString()} paid
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-gray-700 whitespace-nowrap">
                      {b.targetDeliveryDate}
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider whitespace-nowrap ${
                          b.status === "REQUESTED"
                            ? "bg-amber-100 text-amber-900 border border-amber-300"
                            : b.status === "CONFIRMED"
                              ? "bg-blue-50 text-blue-900 border border-blue-200"
                              : b.status === "DEPOSIT_PAID"
                                ? "bg-emerald-50 text-emerald-900 border border-emerald-300 font-black"
                                : b.status === "READY_FOR_DISPATCH"
                                  ? "bg-purple-100 text-purple-900 border border-purple-300"
                                  : b.status === "FULFILLED"
                                    ? "bg-gray-100 text-gray-700"
                                    : "bg-rose-50 text-rose-800"
                        }`}
                      >
                        {b.status.replace(/_/g, " ")}
                      </span>
                    </td>

                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <TableActionMenu
                        items={[
                          ...(b.status === "REQUESTED"
                            ? [
                                {
                                  label: "Approve Booking Request",
                                  icon: "✅",
                                  variant: "emerald" as const,
                                  onClick: () => onApprove(b.id),
                                },
                              ]
                            : []),
                          ...(b.status === "CONFIRMED" ||
                          (b.status === "REQUESTED" &&
                            b.depositStatus === "UNPAID")
                            ? [
                                {
                                  label: `Confirm Deposit (₦${b.depositRequiredNaira.toLocaleString()})`,
                                  icon: "💳",
                                  variant: "emerald" as const,
                                  onClick: () => onSimulateDeposit(b.id),
                                },
                              ]
                            : []),
                          ...(b.status === "DEPOSIT_PAID"
                            ? [
                                {
                                  label: "Mark Ready for Dispatch",
                                  icon: "📦",
                                  variant: "emerald" as const,
                                  onClick: () => onMarkReady(b.id),
                                },
                              ]
                            : []),
                          ...(b.status === "READY_FOR_DISPATCH"
                            ? [
                                {
                                  label: "Fulfill & Settle Balance",
                                  icon: "🚚",
                                  variant: "emerald" as const,
                                  onClick: () => onFulfill(b.id),
                                },
                              ]
                            : []),
                          {
                            label: "Chat Wholesaler on WhatsApp",
                            icon: "💬",
                            onClick: () =>
                              window.open(
                                `https://wa.me/${b.clientPhone.replace(/\+/g, "")}`,
                                "_blank",
                              ),
                          },
                          ...(b.status !== "FULFILLED" &&
                          b.status !== "CANCELLED"
                            ? [
                                {
                                  label: "Cancel Booking",
                                  icon: "🛑",
                                  variant: "danger" as const,
                                  onClick: () => onCancel(b.id),
                                },
                              ]
                            : []),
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
    </div>
  );
}
