"use client";

import React from "react";
import { Button, ModalShell } from "../../utility";

export interface BankOption {
  code: string;
  name: string;
}

export interface UpdateBankAccountModalProps {
  open: boolean;
  onClose: () => void;
  whatsappPhone?: string;
  verifiedLegalName: string;
  banks: BankOption[];
  selectedBankCode: string;
  onChangeBankCode: (code: string) => void;
  accountNumberInput: string;
  onChangeAccountNumber: (value: string) => void;
  simulatedMuleAccount: boolean;
  onChangeSimulatedMuleAccount: (value: boolean) => void;
  pinInput: string;
  onChangePinInput: (value: string) => void;
  otpInput: string;
  onChangeOtpInput: (value: string) => void;
  otpSending: boolean;
  otpSent: boolean;
  onSendOtp: () => void;
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function UpdateBankAccountModal({
  open,
  onClose,
  whatsappPhone,
  verifiedLegalName,
  banks,
  selectedBankCode,
  onChangeBankCode,
  accountNumberInput,
  onChangeAccountNumber,
  simulatedMuleAccount,
  onChangeSimulatedMuleAccount,
  pinInput,
  onChangePinInput,
  otpInput,
  onChangeOtpInput,
  otpSending,
  otpSent,
  onSendOtp,
  submitting,
  onSubmit,
}: UpdateBankAccountModalProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="lg"
      icon="🔒"
      badge="Identity Lock & 72-Hour Security Protocol"
      title="Update Payout Bank Account"
      footer={
        <>
          <Button variant="default" size="md" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="update-bank-account-form"
            variant="dark"
            size="md"
            loading={submitting}
            loadingText="Queuing Lockout..."
          >
            Confirm &amp; Lock for 72h
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold text-amber-900">
            <span>⚠️ Mandatory 72-Hour Cooling-Off Protocol</span>
          </div>
          <p className="text-[11px] text-amber-800 leading-relaxed">
            To protect against account hijacking, changing payout details will
            immediately{" "}
            <strong>freeze all pending &amp; incoming payouts for 72 hours</strong>.
            An emergency SMS/WhatsApp alert with a 1-tap Panic Killswitch will be
            sent to your phone (<code>{whatsappPhone}</code>).
          </p>
        </div>

        <form id="update-bank-account-form" onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">
              Destination Commercial Bank
            </label>
            <select
              value={selectedBankCode}
              onChange={(e) => onChangeBankCode(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-xs bg-white focus:outline-none focus:border-emerald-600"
            >
              {banks.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">
              10-Digit NUBAN Account Number
            </label>
            <input
              type="text"
              required
              maxLength={10}
              pattern="[0-9]{10}"
              placeholder="e.g. 0123456789"
              value={accountNumberInput}
              onChange={(e) =>
                onChangeAccountNumber(e.target.value.replace(/\D/g, ""))
              }
              className="w-full px-3 py-2 border border-gray-200 rounded-lg font-mono text-xs focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-2">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-gray-500 font-medium">
                KYC Verified Legal Anchor:
              </span>
              <span className="font-mono font-bold text-gray-900 uppercase">
                {verifiedLegalName}
              </span>
            </div>

            <div className="pt-2 border-t border-gray-200">
              <div className="text-[11px] font-semibold text-gray-600 mb-1.5">
                Live Anti-Hacking Mule Check Preview:
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onChangeSimulatedMuleAccount(false)}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                    !simulatedMuleAccount
                      ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                      : "bg-white border-gray-200 text-gray-600"
                  }`}
                >
                  ✓ Matching Name ({verifiedLegalName.split(" ")[0]})
                </button>
                <button
                  type="button"
                  onClick={() => onChangeSimulatedMuleAccount(true)}
                  className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                    simulatedMuleAccount
                      ? "bg-rose-50 border-rose-300 text-rose-800"
                      : "bg-white border-gray-200 text-gray-600"
                  }`}
                >
                  ❌ Test Mule Account (&quot;TUNDE BAKARE&quot;)
                </button>
              </div>
              {simulatedMuleAccount ? (
                <div className="mt-1.5 text-[10px] text-rose-700 font-semibold">
                  ⚠️ Resolved name &apos;TUNDE BAKARE&apos; will be REJECTED at
                  submission. Payouts cannot be diverted to mule accounts.
                </div>
              ) : (
                <div className="mt-1.5 text-[10px] text-emerald-700 font-semibold">
                  ✓ Resolved name matches verified merchant identity.
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-gray-700 mb-1">
              6-Digit Transaction Security PIN
            </label>
            <input
              type="password"
              required
              maxLength={6}
              placeholder="••••••"
              value={pinInput}
              onChange={(e) => onChangePinInput(e.target.value.replace(/\D/g, ""))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg font-mono text-xs focus:outline-none focus:border-emerald-600 tracking-widest"
            />
            <div className="text-[10px] text-gray-400 mt-1">
              Default demo PIN: 849204
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-semibold text-gray-700">
                6-Digit WhatsApp Verification Code
              </label>
              <Button
                variant="link"
                size="xs"
                disabled={otpSending}
                onClick={onSendOtp}
              >
                {otpSending
                  ? "Sending Code..."
                  : otpSent
                    ? "Resend Code"
                    : "Send Code to WhatsApp"}
              </Button>
            </div>
            <input
              type="text"
              required
              maxLength={6}
              placeholder="Enter 6-digit code"
              value={otpInput}
              onChange={(e) => onChangeOtpInput(e.target.value.replace(/\D/g, ""))}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg font-mono text-xs focus:outline-none focus:border-emerald-600 tracking-wider"
            />
          </div>
        </form>
      </div>
    </ModalShell>
  );
}

export default UpdateBankAccountModal;
