"use client";

import type React from "react";
import { ShieldCheckIcon, SparklesIcon } from "@/components/icons";
import { Button, StatusBadge } from "@/components/utility";
import type {
  SubscriptionInfo,
  TrustTierInfo,
  VendorProfile,
} from "@/lib/types";
import type { ProfileTabId } from "@/lib/profile/profile-helpers";

export interface ProfileDetailsTabProps {
  vendor: VendorProfile;
  activeSub: SubscriptionInfo;
  activeTier: TrustTierInfo;
  businessName: string;
  onBusinessNameChange: (value: string) => void;
  whatsappPhone: string;
  onWhatsappPhoneChange: (value: string) => void;
  instagramHandle: string;
  onInstagramHandleChange: (value: string) => void;
  baseState: string;
  onBaseStateChange: (value: string) => void;
  baseCity: string;
  onBaseCityChange: (value: string) => void;
  saving: boolean;
  onSaveProfile: (e: React.FormEvent) => Promise<void>;
  onNavigateTab: (tab: ProfileTabId) => void;
}

export function ProfileDetailsTab({
  vendor,
  activeSub,
  activeTier,
  businessName,
  onBusinessNameChange,
  whatsappPhone,
  onWhatsappPhoneChange,
  instagramHandle,
  onInstagramHandleChange,
  baseState,
  onBaseStateChange,
  baseCity,
  onBaseCityChange,
  saving,
  onSaveProfile,
  onNavigateTab,
}: ProfileDetailsTabProps) {
  const initials = (businessName || "CS")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-6">
      {/* Quick Status Cards: Account Tier & Active Plan */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Account Trust Tier Card */}
        <div className="bg-linear-to-r from-indigo-50/50 to-white rounded-2xl border border-indigo-100 p-5 shadow-2xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-xs">
              <ShieldCheckIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-gray-900">
                  Settlement Speed: {activeTier.tierName}
                </span>
              </div>
              <p className="text-[11px] text-gray-500 mt-0.5">
                {activeTier.settlementSpeed} · Limit: ₦
                {activeTier.dailyPayoutLimitNaira.toLocaleString()}/day
              </p>
            </div>
          </div>
          <Button
            variant="default"
            size="xs"
            onClick={() => onNavigateTab("trust-tier")}
            className="!border-indigo-200 !text-indigo-700 hover:!bg-indigo-50 shrink-0"
          >
            Upgrade Tier →
          </Button>
        </div>

        {/* Platform Subscription Card */}
        <div className="bg-linear-to-r from-emerald-50/50 to-white rounded-2xl border border-emerald-100 p-5 shadow-2xs flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#0d5c3a] text-white flex items-center justify-center shrink-0 shadow-xs">
              <SparklesIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-gray-900">
                  Platform Plan: {activeSub.planName}
                </span>
                <StatusBadge
                  label={`${(activeSub.platformFeeBps / 100).toFixed(2)}% fee`}
                  tone="success"
                />
              </div>
              <p className="text-[11px] text-gray-500 mt-0.5">
                {activeSub.priceUsd
                  ? `$${activeSub.priceUsd}`
                  : `₦${activeSub.priceNaira.toLocaleString()}`}
                <span className="text-gray-400">
                  {" "}
                  (~₦{activeSub.priceNaira.toLocaleString()})
                </span>
                /{activeSub.billingCycle.toLowerCase()} · Billed via Card
              </p>
            </div>
          </div>
          <Button
            variant="default"
            size="xs"
            onClick={() => onNavigateTab("billing")}
            className="!border-emerald-200 !text-emerald-800 hover:!bg-emerald-50 shrink-0"
          >
            Manage Billing →
          </Button>
        </div>
      </div>

      {/* Store Profile Form */}
      <form
        onSubmit={onSaveProfile}
        className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-5 text-xs"
      >
        <div className="flex items-center gap-4 pb-4 border-b border-gray-100">
          <div className="w-12 h-12 rounded-full bg-[#eef2ff] text-[#1e1b4b] border border-indigo-200 flex items-center justify-center font-bold text-sm shrink-0">
            {initials}
          </div>
          <div>
            <div className="text-sm font-bold text-gray-900">
              {businessName || vendor.businessName}
            </div>
            <div className="text-[11px] text-gray-500 font-mono">
              Store slug: /{vendor.slug} · Status: {vendor.verificationStatus}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
              Business Name
            </label>
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => onBusinessNameChange(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
              WhatsApp Business Phone
            </label>
            <input
              type="text"
              required
              value={whatsappPhone}
              onChange={(e) => onWhatsappPhoneChange(e.target.value)}
              placeholder="+234803..."
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600 font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
              Instagram Handle
            </label>
            <input
              type="text"
              value={instagramHandle}
              onChange={(e) => onInstagramHandleChange(e.target.value)}
              placeholder="@yourstore"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                Base State
              </label>
              <input
                type="text"
                value={baseState}
                onChange={(e) => onBaseStateChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                Base City
              </label>
              <input
                type="text"
                value={baseCity}
                onChange={(e) => onBaseCityChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600"
              />
            </div>
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <Button
            type="submit"
            variant="solid"
            size="sm"
            loading={saving}
            loadingText="Saving Profile..."
          >
            Save Profile
          </Button>
        </div>
      </form>
    </div>
  );
}
