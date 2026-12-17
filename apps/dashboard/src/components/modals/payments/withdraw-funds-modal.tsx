"use client";

import React from "react";
import type { PaymentsState } from "@/hooks/use-payments-state";
import { Button, ModalShell } from "@/components/utility";

interface WithdrawFundsModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: PaymentsState;
}

export function WithdrawFundsModal({
  isOpen,
  onClose,
  state,
}: WithdrawFundsModalProps) {
  const {
    withdrawAmount,
    setWithdrawAmount,
    withdrawBank,
    setWithdrawBank,
    withdrawAccount,
    setWithdrawAccount,
    withdrawPin,
    setWithdrawPin,
    withdrawSubmitting,
    withdrawError,
    withdrawSuccess,
    codeSentNotice,
    requestWithdrawalPin,
    executeWithdrawal,
  } = state;

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      badge="Bank Disbursement"
      title="💸 Withdraw Funds"
      subtitle="Disburse settlement balance to your Nigerian bank"
      size="sm"
      footer={
        <div className="flex gap-2.5 w-full">
          <Button variant="default" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="solid"
            size="sm"
            fullWidth
            loading={withdrawSubmitting}
            disabled={withdrawSubmitting || withdrawPin.length !== 6}
            onClick={() => void executeWithdrawal()}
          >
            Confirm &amp; Disburse Payout →
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {withdrawError && (
          <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-xl">
            {withdrawError}
          </div>
        )}

        {withdrawSuccess && (
          <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium rounded-xl flex items-center gap-2">
            <span>✓</span>
            <span>{withdrawSuccess}</span>
          </div>
        )}

        {codeSentNotice && (
          <div className="p-3 bg-blue-50 border border-blue-200 text-blue-800 text-xs font-medium rounded-xl flex items-center gap-2">
            <span>📩</span>
            <span>{codeSentNotice}</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void executeWithdrawal();
          }}
          className="space-y-4"
        >
          <div>
            <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
              Withdrawal Amount (₦)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-xs text-gray-500 font-bold">
                ₦
              </span>
              <input
                type="number"
                required
                min={1000}
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-emerald-600 font-bold text-gray-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                Bank Name
              </label>
              <input
                type="text"
                required
                value={withdrawBank}
                onChange={(e) => setWithdrawBank(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-emerald-600 text-gray-900"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-gray-600 uppercase mb-1">
                Account Number
              </label>
              <input
                type="text"
                required
                value={withdrawAccount}
                onChange={(e) => setWithdrawAccount(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-emerald-600 font-mono text-gray-900"
              />
            </div>
          </div>

          <div className="p-4 bg-gray-50 border border-gray-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-bold text-gray-700 uppercase">
                6-Digit WhatsApp Security Code
              </label>
              <button
                type="button"
                onClick={() => void requestWithdrawalPin()}
                className="text-[11px] font-bold text-emerald-600 hover:text-emerald-700 underline cursor-pointer"
              >
                Request Code on WhatsApp
              </button>
            </div>
            <input
              type="text"
              maxLength={6}
              required
              value={withdrawPin}
              onChange={(e) =>
                setWithdrawPin(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="••••••"
              className="w-full px-3 py-2.5 text-center text-lg font-mono font-bold tracking-[0.4em] bg-white border border-gray-300 rounded-lg focus:outline-none focus:border-emerald-600"
            />
            <p className="text-[10px] text-gray-500">
              A 6-digit confirmation code will be sent to your verified store
              phone on WhatsApp.
            </p>
          </div>
        </form>
      </div>
    </ModalShell>
  );
}

export default WithdrawFundsModal;
