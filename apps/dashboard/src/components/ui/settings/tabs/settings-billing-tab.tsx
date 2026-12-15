"use client";

import React from "react";
import dynamic from "next/dynamic";
import type {
  BillingCycle,
  PlatformInvoiceItem,
  SubscriptionInfo,
  SubscriptionPlanId,
  TrustTierInfo,
  VendorProfile,
} from "@/lib/types";

const BillingSubscriptionView = dynamic(
  () =>
    import("../../../views/billing-subscription-view").then((m) => ({
      default: m.BillingSubscriptionView,
    })),
  {
    ssr: false,
    loading: () => (
      <div className="bg-white rounded-2xl border border-gray-200 p-8 text-xs text-gray-400 animate-pulse">
        Loading billing &amp; subscription controls...
      </div>
    ),
  },
);

export interface SettingsBillingTabProps {
  vendor: VendorProfile;
  subscription?: SubscriptionInfo;
  trustTier?: TrustTierInfo;
  invoices?: PlatformInvoiceItem[];
  onUpgradePlan?: (
    planId: SubscriptionPlanId,
    cycle: BillingCycle,
  ) => Promise<boolean>;
  onFastTrackTrustTier?: (cacNumber?: string) => Promise<boolean>;
  onNavigateToPlans?: () => void;
}

export function SettingsBillingTab({
  vendor,
  subscription,
  trustTier,
  invoices = [],
  onUpgradePlan,
  onFastTrackTrustTier,
  onNavigateToPlans,
}: SettingsBillingTabProps) {
  return (
    <BillingSubscriptionView
      vendor={vendor}
      subscription={subscription}
      trustTier={trustTier}
      invoices={invoices}
      onUpgradePlan={onUpgradePlan}
      onFastTrackTrustTier={onFastTrackTrustTier}
      onNavigateToPlans={onNavigateToPlans}
    />
  );
}

export default SettingsBillingTab;
