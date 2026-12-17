"use client";

import { Button } from "@/components/utility";
import { KYC_BUSINESS_CATEGORIES } from "@/lib/verification/verification-helpers";

export interface KycBusinessDetailsStepProps {
  businessName: string;
  onBusinessNameChange: (value: string) => void;
  cacNumber: string;
  onCacNumberChange: (value: string) => void;
  tinNumber: string;
  onTinNumberChange: (value: string) => void;
  businessCategory: string;
  onBusinessCategoryChange: (value: string) => void;
  businessAddress: string;
  onBusinessAddressChange: (value: string) => void;
  onNext: () => void;
}

export function KycBusinessDetailsStep({
  businessName,
  onBusinessNameChange,
  cacNumber,
  onCacNumberChange,
  tinNumber,
  onTinNumberChange,
  businessCategory,
  onBusinessCategoryChange,
  businessAddress,
  onBusinessAddressChange,
  onNext,
}: KycBusinessDetailsStepProps) {
  return (
    <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-2xs space-y-6">
      <div className="border-b border-gray-100 pb-4">
        <h2 className="text-base font-bold text-gray-900">
          Step 1: Registered Business Details
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Enter details as registered with the Corporate Affairs Commission
          (CAC).
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
            Registered Business Name *
          </label>
          <input
            type="text"
            value={businessName}
            onChange={(e) => onBusinessNameChange(e.target.value)}
            className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500 font-medium"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
            CAC Registration / RC Number *
          </label>
          <input
            type="text"
            value={cacNumber}
            onChange={(e) => onCacNumberChange(e.target.value)}
            className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500 font-mono font-medium"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
            Tax Identification Number (TIN)
          </label>
          <input
            type="text"
            value={tinNumber}
            onChange={(e) => onTinNumberChange(e.target.value)}
            className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500 font-mono font-medium"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
            Business Category
          </label>
          <select
            value={businessCategory}
            onChange={(e) => onBusinessCategoryChange(e.target.value)}
            className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500 font-medium"
          >
            {KYC_BUSINESS_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
          Registered Office Address
        </label>
        <input
          type="text"
          value={businessAddress}
          onChange={(e) => onBusinessAddressChange(e.target.value)}
          className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500 font-medium"
        />
      </div>

      <div className="flex justify-end pt-4">
        <Button variant="solid" size="md" onClick={onNext}>
          Next: Bank Settlement →
        </Button>
      </div>
    </div>
  );
}
