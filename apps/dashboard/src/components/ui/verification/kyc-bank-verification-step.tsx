"use client";

import { Button } from "@/components/utility";
import { KYC_SETTLEMENT_BANKS } from "@/lib/verification/verification-helpers";

export interface KycBankVerificationStepProps {
  bankCode: string;
  onBankCodeChange: (value: string) => void;
  accountNumber: string;
  onAccountNumberChange: (value: string) => void;
  resolvingAccount: boolean;
  resolvedAccountName: string;
  onBack: () => void;
  onNext: () => void;
}

export function KycBankVerificationStep({
  bankCode,
  onBankCodeChange,
  accountNumber,
  onAccountNumberChange,
  resolvingAccount,
  resolvedAccountName,
  onBack,
  onNext,
}: KycBankVerificationStepProps) {
  return (
    <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-2xs space-y-6">
      <div className="border-b border-gray-100 pb-4">
        <h2 className="text-base font-bold text-gray-900">
          Step 2: Monnify Settlement Account
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Connect the Nigerian commercial bank account where reseller
          commissions and sales will be settled automatically.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
            Settlement Bank *
          </label>
          <select
            value={bankCode}
            onChange={(e) => onBankCodeChange(e.target.value)}
            className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500 font-medium"
          >
            {KYC_SETTLEMENT_BANKS.map((bank) => (
              <option key={bank.code} value={bank.code}>
                {bank.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
            10-Digit NUBAN Account Number *
          </label>
          <input
            type="text"
            maxLength={10}
            value={accountNumber}
            onChange={(e) => onAccountNumberChange(e.target.value)}
            className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500 font-mono font-bold"
          />
        </div>
      </div>

      {/* Dynamic Resolution Banner */}
      <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-4 flex items-center justify-between">
        <div>
          <div className="text-[10px] uppercase font-bold text-emerald-800">
            Verified NIBSS Account Name
          </div>
          <div className="text-sm font-extrabold text-emerald-950 mt-0.5">
            {resolvingAccount
              ? "Resolving via Monnify NIBSS..."
              : resolvedAccountName}
          </div>
        </div>
        <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">
          ✓
        </div>
      </div>

      <div className="flex justify-between pt-4">
        <Button variant="default" size="md" onClick={onBack}>
          ← Back
        </Button>
        <Button variant="solid" size="md" onClick={onNext}>
          Next: Socials &amp; Channels →
        </Button>
      </div>
    </div>
  );
}
