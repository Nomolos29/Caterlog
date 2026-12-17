"use client";

import { Button, ModalShell, StatusBadge, TabBar } from "@/components/utility";
import type { OrderItem } from "@/lib/types";
import type {
  CustomerDetailTab,
  CustomerProfile,
} from "@/lib/customers/customers-helpers";

export interface CustomerDetailPanelProps {
  customer: CustomerProfile | null;
  onClose: () => void;
  activeTab: CustomerDetailTab;
  onTabChange: (tab: CustomerDetailTab) => void;
  customerNotes: Record<string, string>;
  newNoteInput: string;
  onNewNoteInputChange: (value: string) => void;
  savingNote: boolean;
  onAddNote: (customer: CustomerProfile) => Promise<void>;
  onSelectOrder?: (order: OrderItem) => void;
  onNavigateToPaymentLinks?: (customerName: string) => void;
}

export function CustomerDetailPanel({
  customer,
  onClose,
  activeTab,
  onTabChange,
  customerNotes,
  newNoteInput,
  onNewNoteInputChange,
  savingNote,
  onAddNote,
  onSelectOrder,
  onNavigateToPaymentLinks,
}: CustomerDetailPanelProps) {
  if (!customer) return null;

  const segmentTone =
    customer.tag === "VIP"
      ? "neutral"
      : customer.tag === "Repeat"
        ? "success"
        : "info";

  return (
    <ModalShell
      open={Boolean(customer)}
      onClose={onClose}
      size="xl"
      icon={
        <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 font-extrabold text-lg flex items-center justify-center shrink-0">
          {customer.name.charAt(0)}
        </div>
      }
      title={
        <span className="inline-flex items-center gap-2 flex-wrap">
          <span>{customer.name}</span>
          <StatusBadge
            label={`${customer.tag} Buyer`}
            tone={segmentTone}
            className={
              customer.tag === "VIP"
                ? "!bg-purple-100 !text-purple-800 !border-purple-200"
                : undefined
            }
          />
        </span>
      }
      subtitle={`${customer.phone} • ${customer.location}`}
    >
      <div className="space-y-5">
        {/* Quick Action Bar */}
        <div className="flex items-center gap-2 pb-4 border-b border-gray-100">
          <a
            href={`https://wa.me/${customer.phone.replace(/\+/g, "")}`}
            target="_blank"
            rel="noreferrer"
            className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors"
          >
            <span>Chat on WhatsApp</span>
          </a>
          {onNavigateToPaymentLinks && (
            <Button
              variant="default"
              size="sm"
              className="flex-1"
              onClick={() => {
                onNavigateToPaymentLinks(customer.name);
                onClose();
              }}
            >
              Create Payment Link
            </Button>
          )}
        </div>

        {/* Metric Overview Cards */}
        <div className="grid grid-cols-3 gap-3">
          <div className="bg-gray-50 p-3.5 rounded-xl text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Total Spent
            </div>
            <div className="text-base font-extrabold text-gray-900 mt-1">
              {customer.totalSpentFormatted}
            </div>
          </div>
          <div className="bg-gray-50 p-3.5 rounded-xl text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Total Orders
            </div>
            <div className="text-base font-extrabold text-gray-900 mt-1">
              {customer.orderCount}
            </div>
          </div>
          <div className="bg-gray-50 p-3.5 rounded-xl text-center">
            <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Customer Since
            </div>
            <div className="text-base font-extrabold text-gray-900 mt-1">
              {customer.firstOrderDate}
            </div>
          </div>
        </div>

        {/* Modal Tabs */}
        <TabBar<CustomerDetailTab>
          activeTab={activeTab}
          onChange={onTabChange}
          tabs={[
            { id: "overview", label: "Profile & Delivery" },
            {
              id: "orders",
              label: "Order History",
              badge: customer.orders.length,
            },
            { id: "notes", label: "Merchant Notes" },
          ]}
        />

        {/* Tab: Overview */}
        {activeTab === "overview" && (
          <div className="space-y-4 text-xs">
            <div className="bg-white border border-gray-100 rounded-xl p-4 space-y-2.5">
              <div className="text-xs font-bold text-gray-900">
                Delivery Address &amp; Information
              </div>
              <div className="text-gray-600">{customer.location}</div>
              <div className="text-gray-400 text-[11px]">
                Primary delivery zone: Lagos Mainland / Island
              </div>
            </div>

            <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-4 space-y-2">
              <div className="text-xs font-bold text-emerald-900">
                Assigned Monnify NUBAN Channel
              </div>
              <div className="font-mono text-emerald-800 text-sm font-bold">
                {customer.orders[0]?.accountNumber || "7821948301"} · Wema Bank
              </div>
              <div className="text-[11px] text-emerald-700">
                All bank transfers sent to this virtual account automatically
                reserve inventory and notify the merchant.
              </div>
            </div>
          </div>
        )}

        {/* Tab: Orders */}
        {activeTab === "orders" && (
          <div className="space-y-3">
            {customer.orders.length === 0 ? (
              <div className="text-center py-8 text-xs text-gray-400">
                No orders on record yet. Create a payment link above to generate
                their first transaction!
              </div>
            ) : (
              customer.orders.map((ord) => (
                <div
                  key={ord.id}
                  className="p-3.5 rounded-xl border border-gray-100 flex items-center justify-between hover:bg-gray-50/70 transition-colors"
                >
                  <div>
                    <div className="font-mono text-xs font-bold text-gray-800">
                      {ord.shortCode}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {ord.productName}
                    </div>
                    <div className="text-[11px] text-gray-400 mt-0.5">
                      {new Date(ord.createdAt).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-bold text-gray-900">
                      {ord.totalAmountFormatted}
                    </div>
                    <div className="mt-1">
                      <StatusBadge
                        label={ord.status}
                        tone={
                          ord.status === "PAID"
                            ? "success"
                            : ord.status === "PROCESSING"
                              ? "info"
                              : "warning"
                        }
                      />
                    </div>
                    {onSelectOrder && (
                      <div className="mt-1">
                        <button
                          type="button"
                          onClick={() => {
                            onSelectOrder(ord);
                            onClose();
                          }}
                          className="text-[11px] text-emerald-600 hover:text-emerald-800 font-semibold cursor-pointer"
                        >
                          Inspect Order ↗
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab: Notes */}
        {activeTab === "notes" && (
          <div className="space-y-4 text-xs">
            <div className="bg-amber-50/50 border border-amber-100 rounded-xl p-3.5 text-gray-700">
              <div className="flex items-center justify-between mb-1">
                <span className="font-semibold text-amber-900">
                  Customer Preferences &amp; CRM Notes:
                </span>
                <StatusBadge label="Synced with PostgreSQL" tone="success" />
              </div>
              <p className="whitespace-pre-line text-xs">
                {customerNotes[customer.phone] ||
                  customer.notes ||
                  "No notes recorded yet for this customer."}
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-bold text-gray-700">
                Add Merchant Note
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. Requested expedited dispatch next time..."
                  value={newNoteInput}
                  onChange={(e) => onNewNoteInputChange(e.target.value)}
                  className="flex-1 bg-white border border-gray-200 rounded-xl px-3.5 py-2 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
                />
                <Button
                  variant="solid"
                  size="sm"
                  loading={savingNote}
                  loadingText="Saving..."
                  onClick={() => void onAddNote(customer)}
                >
                  Save to DB
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ModalShell>
  );
}
