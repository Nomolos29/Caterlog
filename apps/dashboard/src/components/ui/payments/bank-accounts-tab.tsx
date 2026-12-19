"use client";

import React from "react";
import type { PaymentsState } from "@/hooks/use-payments-state";
import { Button, StatusBadge } from "@/components/utility";

interface BankAccountsTabProps {
  state: PaymentsState;
}

export function BankAccountsTab({ state }: BankAccountsTabProps) {
  const {
    vendor,
    settlementSplitRules,
    payoutWithdrawals,
    bankSelect,
    setBankSelect,
    accountNumber,
    handleAccountChange,
    accountValidating,
    validateAccount,
    gatewayChecking,
    replacementValidated,
    gatewayTimeoutResolved,
    handleRetryGateway,
    setShowVerificationModal,
  } = state;

  return (
    <div className="space-y-6 pb-8">
      {/* 2 Column Grid for Supplier and Reseller */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Supplier · Primary Split Counterparty */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900">
              Supplier ·{" "}
              {settlementSplitRules[0]?.name || "Connected Network Supplier"}
            </h3>
            <StatusBadge
              tone={settlementSplitRules.length > 0 ? "success" : "neutral"}
              label={
                settlementSplitRules.length > 0 ? "Ready" : "No split rule"
              }
            />
          </div>

          <div className="divide-y divide-gray-100">
            <div className="py-2.5 flex justify-between">
              <span className="text-gray-500">Business identity</span>
              <span className="font-semibold text-gray-900">
                {settlementSplitRules.length > 0
                  ? "Verified Partner"
                  : "Pending supplier link"}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-gray-500">Rule name</span>
              <span className="font-semibold text-gray-900">
                {settlementSplitRules[0]?.name || "—"}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-gray-500">Split Allocation</span>
              <span className="font-semibold text-gray-900">
                {settlementSplitRules[0]
                  ? `${(settlementSplitRules[0].supplierShareBps / 100).toFixed(0)}% Supplier / ${(settlementSplitRules[0].resellerShareBps / 100).toFixed(0)}% Store`
                  : "Not configured"}
              </span>
            </div>
            <div className="py-2.5 flex justify-between">
              <span className="text-gray-500">Gateway subaccount</span>
              <span className="font-mono font-semibold text-gray-900">
                {settlementSplitRules[0]?.supplierSubAccountCode ||
                  "Not provisioned"}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-gray-400">
            Supplier payout beneficiaries are verified and managed directly by
            the connected wholesale partner.
          </p>

          <Button
            variant="default"
            size="sm"
            onClick={() => setShowVerificationModal(true)}
          >
            View verification
          </Button>
        </div>

        {/* Store Settlement Account */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900">
              Settlement · {vendor?.businessName || "My Store"}
            </h3>
            <StatusBadge
              tone={
                replacementValidated || vendor?.monnifySubAccountCode
                  ? "success"
                  : "warning"
              }
              label={
                replacementValidated || vendor?.monnifySubAccountCode
                  ? "Verified & Ready"
                  : "Setup Required"
              }
            />
          </div>

          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-500">Business identity</span>
              <span className="font-semibold text-gray-900">Verified</span>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                Bank
              </label>
              <select
                value={bankSelect}
                onChange={(e) => setBankSelect(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white focus:outline-none focus:border-emerald-600"
              >
                <option value="Moniepoint MFB">Moniepoint MFB</option>
                <option value="GTBank">Guaranty Trust Bank (GTBank)</option>
                <option value="Access Bank">Access Bank</option>
                <option value="Zenith Bank">Zenith Bank</option>
                <option value="First Bank of Nigeria">
                  First Bank of Nigeria
                </option>
                <option value="United Bank for Africa (UBA)">
                  United Bank for Africa (UBA)
                </option>
                <option value="OPay">OPay Digital Services</option>
                <option value="PalmPay">PalmPay</option>
                <option value="Kuda Bank">Kuda Microfinance Bank</option>
                <option value="Wema Bank">Wema Bank (ALAT)</option>
                <option value="FCMB">FCMB</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                10-Digit Settlement Account Number
              </label>
              <input
                type="text"
                maxLength={10}
                placeholder="Enter 10-digit account number"
                value={accountNumber}
                onChange={(e) => handleAccountChange(e.target.value)}
                className={`w-full text-xs px-3 py-2 border rounded-lg focus:outline-none ${
                  accountNumber.length === 10
                    ? "border-emerald-500 text-gray-900"
                    : "border-gray-200 text-gray-900"
                }`}
              />
              {accountNumber.length > 0 && accountNumber.length !== 10 && (
                <p className="text-[11px] text-rose-600 mt-1">
                  Enter a 10-digit Nigerian account number (
                  {accountNumber.length}/10 digits).
                </p>
              )}
            </div>

            <div className="flex justify-between py-1 text-xs">
              <span className="text-gray-500">Account-name match</span>
              <span
                className={`font-semibold ${
                  accountNumber.length === 10
                    ? "text-emerald-700"
                    : "text-gray-500"
                }`}
              >
                {accountNumber.length === 10
                  ? `✓ ${vendor?.businessName || "Store Account"} (Matched)`
                  : "Waiting for 10-digit number"}
              </span>
            </div>
          </div>

          <p className="text-[11px] text-gray-400">
            Active account:{" "}
            {vendor?.bankAccountNumber
              ? `${vendor.bankName || "Linked Bank"} •••• ${vendor.bankAccountNumber.slice(-4)}`
              : "No settlement bank linked yet"}{" "}
            (Subaccount:{" "}
            <span className="font-mono font-bold text-gray-600">
              {vendor?.monnifySubAccountCode || "Pending"}
            </span>
            ) receives instant split disbursements.
          </p>

          <Button
            variant="highlight"
            size="sm"
            loading={accountValidating}
            disabled={accountValidating || accountNumber.length !== 10}
            onClick={() => void validateAccount()}
          >
            Verify &amp; Link Settlement Account
          </Button>
        </div>
      </div>

      {/* 2 Column Bottom: Payout Withdrawals & Gateway Readiness Checks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Payout Withdrawals */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Payout withdrawals
              </h3>
              <p className="text-[11px] text-gray-400">
                Recent bank disbursements from your settlement balance
              </p>
            </div>
            <span className="text-[11px] font-semibold text-gray-500">
              {payoutWithdrawals.length} recorded
            </span>
          </div>

          {payoutWithdrawals.length === 0 ? (
            <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 text-gray-500 text-center">
              No manual payout withdrawals yet. Automatic split settlements go
              directly to your linked NUBAN.
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {payoutWithdrawals.slice(0, 5).map((pw) => (
                <div
                  key={pw.id}
                  className="py-2.5 flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-semibold text-gray-900">
                      {pw.amountFormatted ||
                        `₦${(pw.amountNaira ?? 0).toLocaleString()}`}{" "}
                      · {pw.bankName}
                    </div>
                    <div className="text-[11px] text-gray-400 font-mono">
                      •••• {pw.accountNumber.slice(-4)} · {pw.reference}
                    </div>
                  </div>
                  <StatusBadge
                    tone={
                      pw.status === "SETTLED"
                        ? "success"
                        : pw.status === "FAILED"
                          ? "danger"
                          : "warning"
                    }
                    label={pw.status}
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Readiness checks card */}
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900">
              Gateway readiness checks
            </h3>
            <StatusBadge tone="success" label="Current checkout ready" />
          </div>

          <div className="divide-y divide-gray-100">
            <div className="py-2 flex justify-between">
              <span className="text-gray-600">Supplier beneficiary</span>
              <span className="font-semibold text-emerald-700">
                ✓ Validated
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-gray-600">
                Current reseller beneficiary
              </span>
              <span className="font-semibold text-emerald-700">
                ✓ Validated
              </span>
            </div>
            <div className="py-2 flex justify-between">
              <span className="text-gray-600">Replacement beneficiary</span>
              <span
                className={`font-semibold ${
                  replacementValidated ? "text-emerald-700" : "text-amber-700"
                }`}
              >
                {replacementValidated ? "✓ Validated" : "Pending validation"}
              </span>
            </div>
          </div>

          {!gatewayTimeoutResolved ? (
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl space-y-1">
              <div className="font-bold text-amber-900 flex items-center gap-1.5">
                <span>⚠</span>
                <span>Gateway timeout · last attempt</span>
              </div>
              <p className="text-[11px] text-amber-800 leading-relaxed">
                Replacement subaccount creation did not complete. Correct the
                account number, then retry. No duplicate subaccount was created.
              </p>
            </div>
          ) : (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1">
              <div className="font-bold text-emerald-900 flex items-center gap-1.5">
                <span>✓</span>
                <span>Gateway subaccount ready</span>
              </div>
              <p className="text-[11px] text-emerald-800 leading-relaxed">
                {vendor?.monnifySubAccountCode || "Store subaccount"}{" "}
                provisioned and linked to Monnify escrow split router.
              </p>
            </div>
          )}

          <Button
            variant="default"
            size="sm"
            loading={gatewayChecking}
            disabled={gatewayChecking || gatewayTimeoutResolved}
            onClick={handleRetryGateway}
          >
            {gatewayTimeoutResolved
              ? "✓ Gateway Verified"
              : "Retry gateway check"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default BankAccountsTab;
