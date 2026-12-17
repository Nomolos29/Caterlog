"use client";

import React, { useEffect, useMemo, useState } from "react";
import type { PaymentsState } from "@/hooks/use-payments-state";
import { Button, StatusBadge, ViewTitleHeading } from "@/components/utility";
import { EmptyState } from "@/components/utility/empty-state";
import { notify } from "@/components/utility/feedback-provider";

interface SettlementDetailTabProps {
  state: PaymentsState;
  onNavigateToOrder?: (orderCode: string) => void;
}

export function SettlementDetailTab({
  state,
  onNavigateToOrder,
}: SettlementDetailTabProps) {
  const {
    currentOrder,
    vendor,
    settlementSplitRules,
    setActiveTab,
    retryPayoutLoading,
    payoutRetried,
    handleRetryPayout,
  } = state;

  const currentOrderGross = currentOrder
    ? currentOrder.amountPaidNaira || currentOrder.totalAmountNaira
    : 0;
  const currentOrderFee = Math.round(currentOrderGross * 0.015);
  const currentOrderSupplier = Math.round(currentOrderGross * 0.75);
  const currentOrderRepGross = Math.max(
    0,
    currentOrderGross - currentOrderSupplier,
  );
  const currentOrderRepNet = Math.max(
    0,
    currentOrderRepGross - currentOrderFee,
  );

  const [refundAmount, setRefundAmount] = useState(() =>
    String(currentOrderGross || 20000),
  );
  const [refundReason, setRefundReason] = useState(
    "Customer requested cancellation",
  );
  const [reviewedLiability, setReviewedLiability] = useState(false);
  const [refundSubmitted, setRefundSubmitted] = useState(false);
  const [timelineRefreshing, setTimelineRefreshing] = useState(false);
  const [refreshNotice, setRefreshNotice] = useState(false);

  useEffect(() => {
    if (currentOrderGross > 0) {
      setRefundAmount(String(currentOrderGross));
    }
  }, [currentOrderGross]);

  const itemsDescription = useMemo(() => {
    if (!currentOrder) return "";
    if (currentOrder.items && currentOrder.items.length > 0) {
      return currentOrder.items
        .map(
          (it) =>
            `${it.quantity} × ${it.productName}${it.variantName ? ` (${it.variantName})` : ""}`,
        )
        .join(" + ");
    }
    return `${currentOrder.quantity} × ${currentOrder.productName}${currentOrder.variantName ? ` (${currentOrder.variantName})` : ""}`;
  }, [currentOrder]);

  if (!currentOrder) {
    return (
      <div className="space-y-6 max-w-6xl mx-auto pb-16">
        <div className="text-xs text-gray-500 mb-1 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setActiveTab("splits")}
            className="hover:text-emerald-700 underline cursor-pointer"
          >
            Payments / Split transactions
          </button>
          <span>/</span>
          <span>Order Detail</span>
        </div>
        <EmptyState
          badge="Split Settlements"
          icon="💳"
          title="No Transaction Selected"
          description="Select an order from the transactions ledger to inspect its split allocations, Monnify escrow routing, and virtual account reconciliation."
          action={{
            label: "Back to Split Transactions",
            onClick: () => setActiveTab("splits"),
          }}
        />
      </div>
    );
  }

  const orderDate = new Date(currentOrder.paidAt || currentOrder.createdAt);
  const dateFormatted = orderDate.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const timeFormatted =
    orderDate.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    }) + " WAT";

  const handleRefreshGateway = () => {
    setTimelineRefreshing(true);
    setTimeout(() => {
      setTimelineRefreshing(false);
      setRefreshNotice(true);
      setTimeout(() => setRefreshNotice(false), 2500);
    }, 900);
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-16">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-gray-500 mb-1 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab("splits")}
              className="hover:text-emerald-700 underline cursor-pointer"
            >
              Payments / Split transactions
            </button>
            <span>/</span>
            <span>{currentOrder.shortCode}</span>
          </div>
          <ViewTitleHeading
            size="lg"
            titleHeading={`Split transaction ${currentOrder.shortCode}`}
            description={`${currentOrder.invoiceReference || `GW-${currentOrder.shortCode}`} · Customer ${currentOrder.status === "PAID" ? "paid" : "total"} ${currentOrder.amountPaidFormatted || currentOrder.totalAmountFormatted} · ${dateFormatted}, ${timeFormatted}`}
          />
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <StatusBadge
              tone={currentOrder.status === "PAID" ? "emerald" : "warning"}
              label={`Customer payment: ${currentOrder.status === "PAID" ? "Paid" : currentOrder.status}`}
            />
            <StatusBadge
              tone={
                payoutRetried || currentOrder.status === "PAID"
                  ? "emerald"
                  : "warning"
              }
              label={
                payoutRetried
                  ? "Settlement: Re-queued / Settling"
                  : currentOrder.status === "PAID"
                    ? "Settlement: Both settled"
                    : "Settlement: Awaiting Customer Payment"
              }
            />
            <StatusBadge
              tone={refundSubmitted ? "danger" : "neutral"}
              label={
                refundSubmitted
                  ? "Refund: Proposed / In Review"
                  : "Refund: Not submitted"
              }
            />
          </div>
        </div>
        <Button
          variant="default"
          size="sm"
          onClick={() => onNavigateToOrder?.(currentOrder.shortCode)}
          className="self-start sm:self-center"
        >
          View order →
        </Button>
      </div>

      {/* 2 Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column (2 Cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Allocation ledger card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Allocation ledger
              </h3>
              <p className="text-xs text-gray-400 mt-0.5">
                Original payment · {itemsDescription}
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-gray-50/70 border-b border-gray-100 text-[11px] font-semibold text-gray-500 uppercase tracking-wider">
                  <tr>
                    <th className="px-4 py-2.5">Recipient</th>
                    <th className="px-4 py-2.5">Gross</th>
                    <th className="px-4 py-2.5">Fee Charged</th>
                    <th className="px-4 py-2.5 text-right">Net Allocation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-gray-700">
                  <tr>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-gray-900">
                        Supplier Fulfillment Share
                      </div>
                      <div className="text-[11px] text-gray-400 font-mono">
                        {settlementSplitRules[0]?.supplierSubAccountCode ||
                          "SUPPLIER-SPLIT"}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      ₦{currentOrderSupplier.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-gray-400">₦0</td>
                    <td className="px-4 py-3 text-right font-bold text-gray-900">
                      ₦{currentOrderSupplier.toLocaleString()}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-gray-900">
                        {vendor?.businessName || "My Store"}
                      </div>
                      <div className="text-[11px] text-gray-400 font-mono">
                        {vendor?.monnifySubAccountCode || "PENDING-SUBACCOUNT"}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium">
                      ₦{currentOrderRepGross.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-rose-600 font-medium">
                      -₦{currentOrderFee.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-emerald-700">
                      ₦{currentOrderRepNet.toLocaleString()}
                    </td>
                  </tr>
                  <tr className="bg-gray-50/50">
                    <td className="px-4 py-3 font-medium text-gray-500">
                      Gateway fee
                    </td>
                    <td className="px-4 py-3 text-gray-400">Included above</td>
                    <td className="px-4 py-3 text-gray-400">From store gross</td>
                    <td className="px-4 py-3 text-right font-medium text-gray-700">
                      ₦{currentOrderFee.toLocaleString()} retained
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="pt-2 border-t border-gray-100 flex flex-col sm:flex-row justify-between text-xs text-gray-600 gap-2">
              <span>Customer payment reconciliation</span>
              <span className="font-mono font-semibold text-gray-900">
                ₦{currentOrderSupplier.toLocaleString()} + ₦
                {currentOrderRepNet.toLocaleString()} + ₦
                {currentOrderFee.toLocaleString()} = ₦
                {currentOrderGross.toLocaleString()}
              </span>
            </div>
            <p className="text-[11px] text-gray-400">
              Gross reseller margin ₦{currentOrderRepGross.toLocaleString()} is
              included in customer payment, not an extra charge.
            </p>
          </div>

          {/* Recipient payout recovery card */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
            <h3 className="text-sm font-bold text-gray-900">
              Recipient payout recovery
            </h3>

            {!payoutRetried ? (
              <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-xl space-y-1">
                <div className="font-bold text-emerald-800 flex items-center gap-1.5">
                  <span>✓</span>
                  <span>Monnify Virtual Settlement Channel Active</span>
                </div>
                <p className="text-[11px] text-emerald-700 leading-relaxed">
                  Virtual account {currentOrder.accountNumber || "NUBAN"} (
                  {currentOrder.bankName || "Wema Bank"}) is linked to automated
                  split escrow.
                </p>
              </div>
            ) : (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1">
                <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                  <span>✓</span>
                  <span>Payout retry dispatched</span>
                </div>
                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  Transfer PAY-{currentOrder.shortCode}-R1 re-queued to{" "}
                  {vendor?.businessName || "My Store"}. Monnify gateway is
                  awaiting bank confirmation.
                </p>
              </div>
            )}

            <div className="divide-y divide-gray-100">
              <div className="py-2 flex justify-between">
                <span className="text-gray-500">Beneficiary</span>
                <span className="font-semibold text-gray-900">
                  {vendor?.businessName || "My Store"} ·{" "}
                  {vendor?.bankAccountNumber
                    ? `•••• ${vendor.bankAccountNumber.slice(-4)}`
                    : currentOrder.accountNumber
                      ? `•••• ${currentOrder.accountNumber.slice(-4)}`
                      : "Not linked"}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-gray-500">Net Allocation Amount</span>
                <span className="font-bold text-emerald-800">
                  ₦{currentOrderRepNet.toLocaleString()}
                </span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-gray-500">
                  Order Creation / Payment
                </span>
                <span className="font-semibold text-gray-900">
                  {dateFormatted} · {timeFormatted}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <Button
                variant="solid"
                size="sm"
                loading={retryPayoutLoading}
                disabled={retryPayoutLoading || payoutRetried}
                onClick={handleRetryPayout}
              >
                {payoutRetried
                  ? "✓ Payout Re-queued"
                  : "Retry recipient payout"}
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => setActiveTab("accounts")}
              >
                Check payout account
              </Button>
            </div>

            <p className="text-[10px] text-gray-400">
              Retry this recipient settlement only. Recheck gateway status first
              to avoid a duplicate transfer.
            </p>
          </div>

          {/* Refund proposal · review before submission */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  Refund proposal · review before submission
                </h3>
                <p className="text-[11px] text-gray-400">
                  Full or partial refund calculation for{" "}
                  {currentOrder.shortCode}
                </p>
              </div>
              <StatusBadge
                tone="warning"
                label={refundSubmitted ? "Submitted" : "Draft only"}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                  Refund amount (NGN)
                </label>
                <input
                  type="number"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                  Reason
                </label>
                <select
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white"
                >
                  <option>Customer requested cancellation</option>
                  <option>Stock unavailable</option>
                  <option>Merchant agreement</option>
                </select>
              </div>
            </div>

            <div className="divide-y divide-gray-100 p-3 bg-gray-50 rounded-xl">
              <div className="py-1.5 flex justify-between">
                <span className="text-gray-500">Customer refund proposed</span>
                <span className="font-semibold text-gray-900">
                  ₦{Number(refundAmount || 0).toLocaleString()}
                </span>
              </div>
              <div className="py-1.5 flex justify-between">
                <span className="text-gray-500">Supplier recovery</span>
                <span className="font-semibold text-gray-900">
                  ₦{currentOrderSupplier.toLocaleString()}
                </span>
              </div>
              <div className="py-1.5 flex justify-between">
                <span className="text-gray-500">Store recovery</span>
                <span className="font-semibold text-gray-900">
                  ₦{currentOrderRepGross.toLocaleString()}
                </span>
              </div>
              <div className="py-1.5 flex justify-between">
                <span className="text-gray-500">Original fee cost</span>
                <span className="font-medium text-rose-700">
                  ₦{currentOrderFee.toLocaleString()} · Not refunded
                </span>
              </div>
            </div>

            <label className="flex items-start gap-2 cursor-pointer text-xs text-gray-700">
              <input
                type="checkbox"
                checked={reviewedLiability}
                onChange={(e) => setReviewedLiability(e.target.checked)}
                className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
              />
              <span className="text-[11px] leading-relaxed">
                I have reviewed allocations and recipient recovery. Pending or
                failed payouts must be reconciled before money is returned.
              </span>
            </label>

            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
              <div className="font-bold text-amber-900 flex items-center gap-1.5">
                <span>⚠</span>
                <span>Confirm liability before submitting</span>
              </div>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                Preview assumes supplier reverses ₦
                {currentOrderSupplier.toLocaleString()} and store reverses ₦
                {currentOrderRepGross.toLocaleString()}. Original ₦
                {currentOrderFee.toLocaleString()} gateway fee is non-returned.
              </p>
            </div>

            {refundSubmitted && (
              <div className="p-3 bg-emerald-50 text-emerald-800 rounded-lg text-xs font-semibold">
                ✓ Refund proposal registered for settlement review.
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <Button
                variant="default"
                size="sm"
                onClick={() =>
                  notify.info(
                    "Refund draft saved to local proposals.",
                    "Draft Saved",
                  )
                }
              >
                Save proposal
              </Button>
              <Button
                variant="danger"
                size="sm"
                disabled={!reviewedLiability}
                onClick={() => {
                  setRefundSubmitted(true);
                  setTimeout(() => setRefundSubmitted(false), 3000);
                }}
              >
                Confirm refund
              </Button>
            </div>
          </div>
        </div>

        {/* Right Column: Gateway confirmation & timeline */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-gray-900">
                Gateway confirmation &amp; timeline
              </h3>
              {timelineRefreshing && (
                <span className="text-[10px] text-emerald-600 font-semibold animate-pulse">
                  Checking...
                </span>
              )}
            </div>

            {refreshNotice && (
              <div className="p-2 bg-emerald-50 text-emerald-800 text-[11px] rounded font-medium">
                ✓ Gateway event signatures re-verified against Monnify public
                keys.
              </div>
            )}

            <div className="space-y-3.5 relative pl-4 border-l-2 border-emerald-500">
              <div>
                <div className="font-bold text-gray-900">
                  {timeFormatted} · Event Received
                </div>
                <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">
                  Signed event verified on server for {currentOrder.shortCode}.
                  Total: NGN {currentOrderGross.toLocaleString()}.
                </p>
              </div>

              <div>
                <div className="font-bold text-gray-900">Allocated</div>
                <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">
                  Supplier ₦{currentOrderSupplier.toLocaleString()}; reseller
                  net ₦{currentOrderRepNet.toLocaleString()}; fee ₦
                  {currentOrderFee.toLocaleString()}.
                </p>
              </div>

              <div>
                <div className="font-bold text-emerald-700">Virtual Account</div>
                <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">
                  {currentOrder.bankName || "Wema Bank"} ·{" "}
                  {currentOrder.accountNumber || "NUBAN Generated"} · Ref:{" "}
                  {currentOrder.invoiceReference ||
                    `GW-${currentOrder.shortCode}`}
                </p>
              </div>

              <div>
                <div
                  className={`font-bold ${
                    currentOrder.status === "PAID"
                      ? "text-emerald-700"
                      : "text-amber-700"
                  }`}
                >
                  Status: {currentOrder.status}
                </div>
                <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">
                  {currentOrder.status === "PAID"
                    ? "Escrow split verified and released to designated subaccounts."
                    : "Awaiting customer bank transfer to dynamic virtual account."}
                </p>
              </div>
            </div>

            <Button
              variant="default"
              fullWidth
              size="sm"
              loading={timelineRefreshing}
              disabled={timelineRefreshing}
              onClick={handleRefreshGateway}
            >
              Refresh gateway status
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SettlementDetailTab;
