"use client";

import { TableActionMenu } from "@/components/utility/table-action-menu";
import {
  UniversalRecordFilter,
  type UniversalRecordFilterState,
} from "@/components/utility/universal-record-filter";
import type {
  CustomerProfile,
  CustomerSegmentFilter,
} from "@/lib/customers/customers-helpers";

export interface CustomersDirectoryTableProps {
  filteredCustomers: CustomerProfile[];
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  selectedTag: CustomerSegmentFilter;
  onSelectedTagChange: (tag: CustomerSegmentFilter) => void;
  universalFilter: UniversalRecordFilterState;
  onUniversalFilterChange: (next: UniversalRecordFilterState) => void;
  onSelectCustomer: (customerKey: string) => void;
  onNavigateToPaymentLinks?: (customerName: string) => void;
}

export function CustomersDirectoryTable({
  filteredCustomers,
  searchQuery,
  onSearchQueryChange,
  selectedTag,
  onSelectedTagChange,
  universalFilter,
  onUniversalFilterChange,
  onSelectCustomer,
  onNavigateToPaymentLinks,
}: CustomersDirectoryTableProps) {
  return (
    <>
      {/* Search & Tag Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 text-xs">
            🔍
          </span>
          <input
            type="text"
            placeholder="Search by name, phone, or location..."
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3.5 py-2 text-xs text-gray-900 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <UniversalRecordFilter
            value={universalFilter}
            onChange={onUniversalFilterChange}
            groupLabel="Customer Segment"
            groupOptions={[
              { value: "ALL", label: "All Segments" },
              { value: "VIP", label: "VIP" },
              { value: "Repeat", label: "Repeat" },
              { value: "New", label: "New" },
            ]}
          />
        </div>

        <div className="hidden items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {(["ALL", "VIP", "Repeat", "New"] as const).map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onSelectedTagChange(tag)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                selectedTag === tag
                  ? "bg-emerald-600 text-white shadow-2xs"
                  : "bg-gray-50 text-gray-600 hover:bg-gray-100"
              }`}
            >
              {tag === "ALL" ? "All" : tag}
            </button>
          ))}
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[740px]">
            <thead className="bg-gray-50/60 text-[11px] uppercase font-bold text-gray-400 border-b border-gray-100 whitespace-nowrap">
              <tr>
                <th className="py-3 px-6 whitespace-nowrap">Customer</th>
                <th className="py-3 px-6 whitespace-nowrap">
                  Contact / Location
                </th>
                <th className="py-3 px-6 whitespace-nowrap">Orders</th>
                <th className="py-3 px-6 whitespace-nowrap">Lifetime Value</th>
                <th className="py-3 px-6 whitespace-nowrap">Segment</th>
                <th className="py-3 px-6 text-right whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 whitespace-nowrap">
              {filteredCustomers.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 text-center text-gray-400 text-sm"
                  >
                    No customers found matching &quot;{searchQuery}&quot;
                  </td>
                </tr>
              ) : (
                filteredCustomers.map((c) => (
                  <tr
                    key={c.id}
                    onClick={() => onSelectCustomer(c.key)}
                    className="hover:bg-gray-50/60 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <td className="py-4 px-6 whitespace-nowrap">
                      <div className="flex items-center gap-3 whitespace-nowrap">
                        <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0">
                          {c.name.charAt(0)}
                        </div>
                        <div className="whitespace-nowrap">
                          <div className="font-semibold text-gray-900 text-xs flex items-center gap-1.5 whitespace-nowrap">
                            <span className="whitespace-nowrap">{c.name}</span>
                            {c.hasWebsiteOrders && (
                              <span className="px-1.5 py-0.2 rounded-xs bg-indigo-50 text-indigo-700 border border-indigo-200 text-[9px] font-bold uppercase whitespace-nowrap">
                                Website
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-gray-400 whitespace-nowrap">
                            {c.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-6 text-xs text-gray-600 whitespace-nowrap">
                      <div className="font-mono text-gray-700 whitespace-nowrap">
                        {c.phone}
                      </div>
                      <div className="text-[11px] text-gray-400 whitespace-nowrap">
                        {c.location}
                      </div>
                    </td>
                    <td className="py-4 px-6 font-semibold text-gray-900 text-xs whitespace-nowrap">
                      {c.orderCount} {c.orderCount === 1 ? "order" : "orders"}
                    </td>
                    <td className="py-4 px-6 font-bold text-gray-900 text-xs whitespace-nowrap">
                      {c.totalSpentFormatted}
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full whitespace-nowrap inline-block ${
                          c.tag === "VIP"
                            ? "bg-purple-50 text-purple-700 border border-purple-200"
                            : c.tag === "Repeat"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-blue-50 text-blue-700 border border-blue-200"
                        }`}
                      >
                        {c.tag}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <TableActionMenu
                        items={[
                          {
                            label: "Open Customer Profile",
                            icon: "👤",
                            variant: "emerald",
                            onClick: () => onSelectCustomer(c.key),
                          },
                          {
                            label: "Chat on WhatsApp",
                            icon: "💬",
                            onClick: () =>
                              window.open(
                                `https://wa.me/${c.phone.replace(/\+/g, "")}`,
                                "_blank",
                              ),
                          },
                          ...(onNavigateToPaymentLinks
                            ? [
                                {
                                  label: "Create Payment Link",
                                  icon: "💳",
                                  onClick: () =>
                                    onNavigateToPaymentLinks(c.name),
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
    </>
  );
}
