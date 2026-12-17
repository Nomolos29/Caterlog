"use client";

import React, { useMemo } from "react";
import type { PaymentsState } from "@/hooks/use-payments-state";
import {
  PAYMENT_CHANNEL_OPTIONS,
  PAYMENT_SETTLEMENT_OPTIONS,
} from "@/lib/payments/payments-helpers";
import { Button, StatCard, StatusBadge } from "@/components/utility";
import { EmptyState } from "@/components/utility/empty-state";
import { notify } from "@/components/utility/feedback-provider";
import { TableActionMenu } from "@/components/utility/table-action-menu";
import {
  getUniversalDateWindow,
  UniversalRecordFilter,
} from "@/components/utility/universal-record-filter";

interface PayoutSplitsLedgerTabProps {
  state: PaymentsState;
  onNavigateToOrder?: (orderCode: string) => void;
  onSimulateTransfer?: (
    orderCode: string,
    amountNaira: number,
  ) => Promise<void>;
}

export function PayoutSplitsLedgerTab({
  state,
  onNavigateToOrder,
  onSimulateTransfer,
}: PayoutSplitsLedgerTabProps) {
  const {
    orders,
    transactions,
    filteredTransactions,
    searchTx,
    setSearchTx,
    setSettlementFilter,
    universalFilter,
    setUniversalFilter,
    setActiveTab,
    setShowWithdrawModal,
    inspectOrderSplit,
  } = state;

  const metrics = useMemo(() => {
    const totalVolume = transactions.reduce(
      (acc, t) => acc + (t.customerStatus === "Paid" ? t.amount : 0),
      0,
    );
    const totalSettled = transactions.reduce(
      (acc, t) => acc + t.supplierGross,
      0,
    );
    const totalFees = transactions.reduce((acc, t) => acc + t.fee, 0);
    const failedPayout = transactions.find(
      (t) => t.repSettlement === "Rep failed",
    );
    return { totalVolume, totalSettled, totalFees, failedPayout };
  }, [transactions]);

  const isLocalDev =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  const pendingOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.status === "PENDING_PAYMENT" || o.status === "PARTIALLY_PAID",
      ),
    [orders],
  );

  return (
    <div className="space-y-6">
      {/* 3 Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          variant="highlight"
          label="Paid customer volume"
          value={`₦${metrics.totalVolume.toLocaleString()}`}
          subtext={`${transactions.length} confirmed orders · Filtered period`}
        />
        <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
              Store settlements
            </div>
            <div className="text-2xl font-bold tracking-tight text-gray-900 mt-2">
              ₦{metrics.totalSettled.toLocaleString()}
            </div>
            <div className="text-xs text-gray-500 mt-1.5">
              Verified bank settlements
            </div>
          </div>
          <Button
            variant="solid"
            fullWidth
            size="sm"
            onClick={() => setShowWithdrawModal(true)}
            className="mt-3"
          >
            💸 Withdraw Funds
          </Button>
        </div>
        <StatCard
          label="Processing fees"
          value={`₦${metrics.totalFees.toLocaleString()}`}
          subtext="Monnify gateway charges (~1.5%)"
        />
      </div>

      {/* Alert Banner: Only if a recipient payout failed */}
      {metrics.failedPayout && (
        <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl text-xs flex items-start gap-3">
          <span className="text-amber-700 font-bold text-sm">⚠</span>
          <div className="text-amber-900 flex-1">
            <span className="font-bold">One recipient payout failed</span>
            <p className="text-[11px] text-amber-800 mt-0.5">
              {metrics.failedPayout.orderCode} is paid. The payout failed. Do
              not ask the customer to pay again.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab("detail")}
            className="text-xs font-semibold text-emerald-800 hover:text-emerald-900 underline shrink-0 cursor-pointer"
          >
            Review {metrics.failedPayout.orderCode} →
          </button>
        </div>
      )}

      {/* Test Payment Console for Pending Orders (local dev only) */}
      {isLocalDev && pendingOrders.length > 0 && onSimulateTransfer && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-base">⚡</span>
              <div>
                <h4 className="text-xs font-bold text-emerald-950">
                  Payment Integration Test Console ({pendingOrders.length} Order
                  {pendingOrders.length > 1 ? "s" : ""} Awaiting Bank Transfer)
                </h4>
                <p className="text-[11px] text-emerald-800 mt-0.5">
                  Simulate verified customer bank transfers to verify real-time
                  Monnify webhook reconciliation, inventory deduction, and
                  WhatsApp notifications.
                </p>
              </div>
            </div>
            <StatusBadge tone="success" label="Test Mode Ready" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
            {pendingOrders.map((ord) => {
              const dueNaira =
                Number(
                  BigInt(ord.totalAmountKobo) -
                    (ord.amountPaidKobo ? BigInt(ord.amountPaidKobo) : 0n),
                ) / 100;
              return (
                <div
                  key={ord.id}
                  className="bg-white border border-emerald-200 rounded-xl p-3 flex flex-col justify-between gap-2 shadow-2xs"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-gray-900 text-xs">
                        {ord.shortCode}
                      </span>
                      <StatusBadge tone="warning" label={ord.status} />
                    </div>
                    <div className="text-[11px] text-gray-500 mt-1">
                      Customer:{" "}
                      <strong className="text-gray-800">
                        {ord.customerName}
                      </strong>
                    </div>
                    <div className="text-[11px] text-gray-500">
                      NUBAN:{" "}
                      <span className="font-mono font-bold text-gray-800">
                        {ord.accountNumber || "Dynamic"}
                      </span>{" "}
                      ({ord.bankName || "Moniepoint"})
                    </div>
                    <div className="text-xs font-bold text-emerald-900 mt-1">
                      Due:{" "}
                      {ord.totalAmountFormatted ||
                        `₦${dueNaira.toLocaleString()}`}
                    </div>
                  </div>

                  <div className="flex gap-1.5 pt-1">
                    <Button
                      variant="solid"
                      size="xs"
                      fullWidth
                      onClick={() =>
                        void onSimulateTransfer(ord.shortCode, dueNaira)
                      }
                    >
                      ⚡ Pay ₦{dueNaira.toLocaleString()}
                    </Button>
                    <Button
                      variant="default"
                      size="xs"
                      onClick={() =>
                        void onSimulateTransfer(
                          ord.shortCode,
                          Math.max(100, Math.round(dueNaira * 0.5)),
                        )
                      }
                      title="Simulate partial payment (forgot delivery fee)"
                    >
                      ½ Partial
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {transactions.length === 0 ? (
        <EmptyState
          badge="Split Settlements"
          icon="💳"
          title="No Payment Transactions Yet"
          description="When customers transfer funds to dynamic virtual accounts generated via Monnify, verified settlements, supplier splits, and escrow releases will appear here in real time."
        />
      ) : (
        <>
          {/* Transaction Ledger Card */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
            <div className="p-5 border-b border-gray-100">
              <h3 className="text-sm font-bold text-gray-900">
                Transaction ledger
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Showing {filteredTransactions.length} of {transactions.length}{" "}
                transactions · {getUniversalDateWindow(universalFilter).label}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
                <input
                  type="text"
                  placeholder="Search by order or reference"
                  value={searchTx}
                  onChange={(e) => setSearchTx(e.target.value)}
                  className="text-xs px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-emerald-600 flex-1 min-w-[200px] max-w-xs"
                />
                <UniversalRecordFilter
                  value={universalFilter}
                  onChange={(next) => {
                    setUniversalFilter(next);
                    if (next.group === "Both settled")
                      setSettlementFilter("Both settled");
                    else if (next.group === "Action needed")
                      setSettlementFilter("Action needed");
                    else setSettlementFilter("All statuses");
                  }}
                  groupLabel="Settlement Status"
                  channelOptions={PAYMENT_CHANNEL_OPTIONS}
                  groupOptions={PAYMENT_SETTLEMENT_OPTIONS}
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[740px]">
                <thead className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap">
                  <tr>
                    <th className="px-5 py-3 whitespace-nowrap">
                      Order / Paid
                    </th>
                    <th className="px-4 py-3 whitespace-nowrap">Supplier</th>
                    <th className="px-4 py-3 whitespace-nowrap">
                      Rep Gross / Net
                    </th>
                    <th className="px-4 py-3 whitespace-nowrap">Fee · Nia</th>
                    <th className="px-4 py-3 whitespace-nowrap">Customer</th>
                    <th className="px-4 py-3 whitespace-nowrap">Settlement</th>
                    <th className="px-5 py-3 text-right whitespace-nowrap">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700 whitespace-nowrap">
                  {filteredTransactions.map((tx) => (
                    <tr
                      key={tx.id}
                      onClick={() => inspectOrderSplit(tx.orderCode)}
                      className={`cursor-pointer transition-colors whitespace-nowrap ${
                        tx.repSettlement === "Rep failed"
                          ? "hover:bg-amber-50/40 bg-amber-50/10"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <div className="font-semibold text-emerald-800 whitespace-nowrap">
                          {tx.orderCode}
                        </div>
                        <div className="text-[11px] text-gray-400 whitespace-nowrap">
                          ₦{tx.amount.toLocaleString()} · {tx.gatewayRef}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-gray-900 whitespace-nowrap">
                        {tx.supplierGross > 0
                          ? `₦${tx.supplierGross.toLocaleString()}`
                          : "—"}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {tx.repGross > 0 ? (
                          <>
                            <div className="text-gray-900 font-medium whitespace-nowrap">
                              ₦{tx.repGross.toLocaleString()}
                            </div>
                            <div className="text-[11px] text-emerald-700 font-semibold whitespace-nowrap">
                              ₦{tx.repNet.toLocaleString()}
                            </div>
                          </>
                        ) : (
                          <span className="text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-gray-500 whitespace-nowrap">
                        ₦{tx.fee}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <StatusBadge
                          tone={
                            tx.customerStatus === "Paid" ? "success" : "danger"
                          }
                          label={tx.customerStatus}
                        />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {tx.supplierSettlement === "Both settled" ? (
                          <StatusBadge tone="emerald" label="Both settled" />
                        ) : tx.supplierSettlement === "Not created" ? (
                          <StatusBadge tone="neutral" label="Not created" />
                        ) : (
                          <div className="flex items-center gap-1 whitespace-nowrap">
                            <StatusBadge
                              tone="warning"
                              label={tx.supplierSettlement}
                            />
                            <StatusBadge
                              tone={
                                tx.repSettlement === "Settled"
                                  ? "emerald"
                                  : "danger"
                              }
                              label={tx.repSettlement}
                            />
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <TableActionMenu
                          items={[
                            {
                              label: "Inspect Split Allocation",
                              icon: "🧾",
                              variant: "emerald",
                              onClick: () => inspectOrderSplit(tx.orderCode),
                            },
                            ...(onNavigateToOrder
                              ? [
                                  {
                                    label: `Open Order ${tx.orderCode}`,
                                    icon: "📦",
                                    onClick: () =>
                                      onNavigateToOrder(tx.orderCode),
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

            <div className="p-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between text-[11px] text-gray-400 gap-2">
              <span>
                Fees are charged to the reseller, not deducted from supplier
                cost.
              </span>
              <div className="flex gap-2">
                <Button
                  variant="default"
                  size="xs"
                  onClick={() =>
                    notify.info(
                      "You are already on the first page.",
                      "Pagination",
                    )
                  }
                >
                  Previous
                </Button>
                <Button
                  variant="default"
                  size="xs"
                  onClick={() =>
                    notify.info("Showing all available rows.", "Pagination")
                  }
                >
                  Next
                </Button>
              </div>
            </div>
          </div>

          {/* Bottom 2 Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-3 text-xs">
              <h3 className="text-xs font-bold text-gray-900">
                Payment ≠ settlement
              </h3>
              <p className="text-gray-600 leading-relaxed">
                Paid means Caterlog verified the gateway&apos;s server event.
                Settled means a recipient&apos;s bank transfer completed. Each
                recipient has an independent status and reference.
              </p>
              {transactions.length > 0 && (
                <Button
                  variant="solid"
                  size="sm"
                  onClick={() => inspectOrderSplit(transactions[0]!.orderCode)}
                >
                  Open {transactions[0]!.orderCode} &amp; review →
                </Button>
              )}
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-3 text-xs">
              <h3 className="text-xs font-bold text-gray-900">
                Filtered reconciliation
              </h3>
              <div className="divide-y divide-gray-100">
                <div className="py-2 flex justify-between">
                  <span className="text-gray-500">Customer funds</span>
                  <span className="font-semibold text-gray-900">
                    ₦
                    {filteredTransactions
                      .reduce((acc, t) => acc + t.amount, 0)
                      .toLocaleString()}
                  </span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-gray-500">Supplier + rep net</span>
                  <span className="font-semibold text-gray-900">
                    ₦
                    {filteredTransactions
                      .reduce((acc, t) => acc + t.supplierGross + t.repNet, 0)
                      .toLocaleString()}
                  </span>
                </div>
                <div className="py-2 flex justify-between">
                  <span className="text-gray-500">Gateway fees</span>
                  <span className="font-semibold text-gray-900">
                    ₦
                    {filteredTransactions
                      .reduce((acc, t) => acc + t.fee, 0)
                      .toLocaleString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default PayoutSplitsLedgerTab;
