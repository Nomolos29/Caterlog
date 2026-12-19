"use client";

import dynamic from "next/dynamic";
import { SparklesIcon } from "@/components/icons";
import { TabBar } from "@/components/utility";
import { useProfileState } from "@/hooks/use-profile-state";
import {
  getRoleBadgeMeta,
  PROFILE_HEADER_COPY,
  type ProfileTabId,
  type ProfileViewProps,
} from "@/lib/profile/profile-helpers";

export type { ProfileTabId };

const TabSkeleton = () => (
  <div className="h-72 rounded-2xl border border-gray-200 bg-white animate-pulse" />
);

const ProfileDetailsTab = dynamic(
  () =>
    import("@/components/ui/profile/profile-details-tab").then(
      (m) => m.ProfileDetailsTab,
    ),
  { ssr: false, loading: TabSkeleton },
);

const VerificationView = dynamic(
  () => import("./verification-view").then((m) => m.VerificationView),
  { ssr: false, loading: TabSkeleton },
);

const BillingSubscriptionView = dynamic(
  () =>
    import("./billing-subscription-view").then(
      (m) => m.BillingSubscriptionView,
    ),
  { ssr: false, loading: TabSkeleton },
);

const TrustTierView = dynamic(
  () => import("./trust-tier-view").then((m) => m.TrustTierView),
  { ssr: false, loading: TabSkeleton },
);

const SubscriptionsView = dynamic(
  () => import("./subscriptions-view").then((m) => m.SubscriptionsView),
  { ssr: false, loading: TabSkeleton },
);

export function ProfileView({
  vendor,
  kycSubmissions = [],
  subscription,
  trustTier,
  invoices,
  initialTab = "profile",
  onUpdateProfile,
  onSubmitKyc,
  onUpgradePlan,
  onFastTrackTrustTier,
}: ProfileViewProps) {
  const prof = useProfileState({
    vendor,
    subscription,
    trustTier,
    initialTab,
    onUpdateProfile,
  });

  const headerCopy = PROFILE_HEADER_COPY[prof.activeTab];
  const roleBadge = getRoleBadgeMeta(vendor.role);

  return (
    <div className="space-y-6 max-w-6xl mx-auto w-full pb-24">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-h-[52px]">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">
              {headerCopy.title}
            </h1>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${roleBadge.className}`}
            >
              {roleBadge.label}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">{headerCopy.subtitle}</p>
        </div>
      </div>

      {/* Tab Strip */}
      <TabBar<ProfileTabId>
        activeTab={prof.activeTab}
        onChange={prof.setActiveTab}
        tabs={[
          { id: "profile", label: "Store Profile" },
          {
            id: "billing",
            label: "Billing & Subscription",
            badge: prof.activeSub.planName.split(" ")[0],
          },
          {
            id: "trust-tier",
            label: "Account Trust Tier",
            badge: `Level ${prof.activeTier.currentTier}`,
          },
          { id: "verification", label: "Verification (KYC)" },
          {
            id: "plans",
            label: "All Plans & Pricing",
            icon: <SparklesIcon className="w-3.5 h-3.5 text-emerald-600" />,
          },
        ]}
      />

      {/* Lazy-Loaded Tab Contents */}
      {prof.activeTab === "profile" && (
        <ProfileDetailsTab
          vendor={vendor}
          activeSub={prof.activeSub}
          activeTier={prof.activeTier}
          businessName={prof.businessName}
          onBusinessNameChange={prof.setBusinessName}
          whatsappPhone={prof.whatsappPhone}
          onWhatsappPhoneChange={prof.setWhatsappPhone}
          instagramHandle={prof.instagramHandle}
          onInstagramHandleChange={prof.setInstagramHandle}
          baseState={prof.baseState}
          onBaseStateChange={prof.setBaseState}
          baseCity={prof.baseCity}
          onBaseCityChange={prof.setBaseCity}
          saving={prof.saving}
          onSaveProfile={prof.handleSaveProfile}
          onNavigateTab={prof.setActiveTab}
        />
      )}

      {prof.activeTab === "billing" && (
        <BillingSubscriptionView
          vendor={vendor}
          subscription={prof.activeSub}
          trustTier={prof.activeTier}
          invoices={invoices}
          onUpgradePlan={onUpgradePlan}
          onFastTrackTrustTier={onFastTrackTrustTier}
          onNavigateToKyc={() => prof.setActiveTab("verification")}
          onNavigateToPlans={() => prof.setActiveTab("plans")}
        />
      )}

      {prof.activeTab === "trust-tier" && (
        <TrustTierView
          vendor={vendor}
          trustTier={prof.activeTier}
          onFastTrack={onFastTrackTrustTier}
          onNavigateToKyc={() => prof.setActiveTab("verification")}
        />
      )}

      {prof.activeTab === "verification" && (
        <VerificationView
          vendor={vendor}
          vendorName={vendor.businessName}
          whatsappPhone={vendor.whatsappPhone}
          kycSubmissions={kycSubmissions}
          onSubmitKyc={onSubmitKyc}
          onComplete={() => prof.setActiveTab("profile")}
        />
      )}

      {prof.activeTab === "plans" && (
        <SubscriptionsView
          vendor={vendor}
          subscription={prof.activeSub}
          trustTier={prof.activeTier}
          onUpgradePlan={onUpgradePlan}
          onNavigateToKyc={() => prof.setActiveTab("verification")}
          onNavigateToBilling={() => prof.setActiveTab("billing")}
        />
      )}
    </div>
  );
}
