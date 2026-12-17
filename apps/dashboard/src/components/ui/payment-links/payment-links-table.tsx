"use client";

import { StatusBadge } from "@/components/utility";
import { TableActionMenu } from "@/components/utility/table-action-menu";
import type { OrderItem, PaymentLinkItem } from "@/lib/types";

export interface PaymentLinksTableProps {
  paymentLinks: PaymentLinkItem[];
  orders: OrderItem[];
  canDelete: boolean;
  onDeletePaymentLink: (slug: string) => Promise<void>;
}

export function PaymentLinksTable({
  paymentLinks,
  orders,
  canDelete,
  onDeletePaymentLink,
}: PaymentLinksTableProps) {
  return (
    <>
      {/* Active Payment Links from Database */}
      {paymentLinks.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between">
            <h2 className="text-base font-bold text-gray-900">
              Active Payment Links ({paymentLinks.length})
            </h2>
            <StatusBadge label="Synced with Database" tone="emerald" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[700px]">
              <thead className="bg-gray-50/60 text-[11px] uppercase font-bold text-gray-400 border-b border-gray-100 whitespace-nowrap">
                <tr>
                  <th className="py-3 px-6 whitespace-nowrap">Slug</th>
                  <th className="py-3 px-6 whitespace-nowrap">
                    Customer / Product
                  </th>
                  <th className="py-3 px-6 whitespace-nowrap">Amount</th>
                  <th className="py-3 px-6 whitespace-nowrap">Checkout URL</th>
                  <th className="py-3 px-6 text-right whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 whitespace-nowrap">
                {paymentLinks.map((pl) => (
                  <tr
                    key={pl.id}
                    className="hover:bg-gray-50/60 transition-colors whitespace-nowrap"
                  >
                    <td className="py-3.5 px-6 font-mono text-xs font-bold text-emerald-800 whitespace-nowrap">
                      {pl.slug}
                    </td>
                    <td className="py-3.5 px-6 text-xs text-gray-700 whitespace-nowrap">
                      <div className="font-semibold text-gray-900 whitespace-nowrap">
                        {pl.customerName || "Any Shopper"}
                      </div>
                      <div className="text-[11px] text-gray-400 whitespace-nowrap">
                        {pl.productSku || pl.description || "Custom Link"}
                      </div>
                    </td>
                    <td className="py-3.5 px-6 font-bold text-gray-900 text-xs whitespace-nowrap">
                      {pl.amountFormatted ||
                        `₦${(pl.amountNaira ?? 0).toLocaleString()}`}
                    </td>
                    <td className="py-3.5 px-6 font-mono text-xs text-gray-500 whitespace-nowrap">
                      {pl.checkoutUrl}
                    </td>
                    <td className="py-3.5 px-6 text-right whitespace-nowrap">
                      <TableActionMenu
                        items={[
                          {
                            label: "Copy Checkout Link",
                            icon: "🔗",
                            variant: "emerald",
                            onClick: () =>
                              void navigator.clipboard.writeText(
                                pl.checkoutUrl,
                              ),
                          },
                          {
                            label: "Share via WhatsApp",
                            icon: "💬",
                            onClick: () =>
                              window.open(
                                `https://wa.me/?text=${encodeURIComponent(`Pay securely here: ${pl.checkoutUrl}`)}`,
                                "_blank",
                              ),
                          },
                          ...(canDelete
                            ? [
                                {
                                  label: "Remove Payment Link",
                                  icon: "🗑️",
                                  variant: "danger" as const,
                                  onClick: () =>
                                    void onDeletePaymentLink(pl.slug),
                                },
                              ]
                            : []),
                        ]}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Bottom Table: Recent Payment Invoices */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-hidden">
        <div className="p-4 sm:p-5 border-b border-gray-100">
          <h2 className="text-base font-bold text-gray-900">
            Recent Payment Invoices
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[680px]">
            <thead className="bg-gray-50/60 text-[11px] uppercase font-bold text-gray-400 border-b border-gray-100 whitespace-nowrap">
              <tr>
                <th className="py-3 px-6 whitespace-nowrap">Customer</th>
                <th className="py-3 px-6 whitespace-nowrap">Reference</th>
                <th className="py-3 px-6 whitespace-nowrap">Amount</th>
                <th className="py-3 px-6 whitespace-nowrap">Status</th>
                <th className="py-3 px-6 whitespace-nowrap">10-Digit NUBAN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 whitespace-nowrap">
              {orders.slice(0, 5).map((ord) => (
                <tr
                  key={ord.id}
                  className="hover:bg-gray-50/60 transition-colors whitespace-nowrap"
                >
                  <td className="py-3.5 px-6 font-semibold text-gray-900 text-xs whitespace-nowrap">
                    {ord.customerName}
                  </td>
                  <td className="py-3.5 px-6 font-mono text-xs text-gray-500 whitespace-nowrap">
                    {ord.shortCode}
                  </td>
                  <td className="py-3.5 px-6 font-bold text-gray-900 text-xs whitespace-nowrap">
                    {ord.totalAmountFormatted}
                  </td>
                  <td className="py-3.5 px-6 whitespace-nowrap">
                    <StatusBadge
                      label={ord.status.replace(/_/g, " ")}
                      tone={ord.status === "PAID" ? "success" : "warning"}
                    />
                  </td>
                  <td className="py-3.5 px-6 font-mono text-xs text-emerald-700 font-bold whitespace-nowrap">
                    {ord.accountNumber}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
