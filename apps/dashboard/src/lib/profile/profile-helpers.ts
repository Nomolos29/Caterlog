import type {
  BillingCycle,
  KycSubmissionItem,
  PlatformInvoiceItem,
  PlatformRole,
  SubscriptionInfo,
  SubscriptionPlanId,
  TrustTierInfo,
  VendorProfile,
} from "@/lib/types";

export type ProfileTabId =
  | "profile"
  | "verification"
  | "billing"
  | "trust-tier"
  | "plans";

export interface UpdateProfileInput {
  businessName?: string;
  whatsappPhone?: string;
  instagramHandle?: string;
  baseState?: string;
  baseCity?: string;
}

export interface ProfileViewProps {
  vendor: VendorProfile;
  kycSubmissions?: KycSubmissionItem[];
  subscription?: SubscriptionInfo;
  trustTier?: TrustTierInfo;
  invoices?: PlatformInvoiceItem[];
  initialTab?: ProfileTabId;
  onUpdateProfile?: (profile: UpdateProfileInput) => Promise<boolean>;
  onSubmitKyc?: (input: {
    businessName: string;
    cacNumber?: string;
    tinNumber?: string;
    businessAddress?: string;
    businessCategory?: string;
    bankCode?: string;
    accountNumber?: string;
    resolvedAccountName?: string;
    whatsappPhone?: string;
    instagramHandle?: string;
  }) => Promise<boolean>;
  onUpgradePlan?: (
    planId: SubscriptionPlanId,
    cycle: BillingCycle,
  ) => Promise<boolean>;
  onFastTrackTrustTier?: (cacNumber?: string) => Promise<boolean>;
}

export const PROFILE_HEADER_COPY: Record<
  ProfileTabId,
  { title: string; subtitle: string }
> = {
  profile: {
    title: "Merchant Profile & Settings",
    subtitle:
      "Manage your storefront identity, WhatsApp business line, social handle, and dispatch location.",
  },
  verification: {
    title: "Business Verification (KYC)",
    subtitle:
      "Complete CAC, TIN, and settlement bank verification for instant Monnify split payouts.",
  },
  billing: {
    title: "Billing & Subscription Management",
    subtitle:
      "Manage your active SaaS plan, payment card, invoice receipts, and transaction fee rates.",
  },
  "trust-tier": {
    title: "Account Trust & Settlement Tier",
    subtitle:
      "Monitor your payout settlement release speed, clean order track record, and fast-track eligibility.",
  },
  plans: {
    title: "Platform Subscription Plans",
    subtitle:
      "Compare feature breakdowns and role coverage across Reseller ($5), Starter ($10), Growth ($15), and Pro Concierge ($20).",
  },
};

export function getRoleBadgeMeta(role?: PlatformRole): {
  label: string;
  className: string;
} {
  switch (role) {
    case "reseller":
      return {
        label: "Role: Reseller / Dropshipper ($5)",
        className: "bg-blue-50 text-blue-800 border-blue-200",
      };
    case "starter":
      return {
        label: "Role: Starter Vendor ($10)",
        className: "bg-amber-50 text-amber-900 border-amber-200",
      };
    case "growth":
      return {
        label: "Role: Growth Vendor ($15)",
        className: "bg-emerald-50 text-emerald-800 border-emerald-200",
      };
    default:
      return {
        label: "Role: Pro Concierge ($20)",
        className: "bg-purple-50 text-purple-900 border-purple-200",
      };
  }
}

export function resolveActiveSubscription(
  vendor: VendorProfile,
  subscription?: SubscriptionInfo,
): SubscriptionInfo {
  return (
    subscription ||
    vendor.subscription || {
      planId: "GROWTH",
      planName: "Growth Vendor (Market Boost)",
      billingCycle: "MONTHLY",
      status: "ACTIVE",
      currentPeriodStart: new Date(Date.now() - 15 * 86400000).toISOString(),
      currentPeriodEnd: new Date(Date.now() + 15 * 86400000).toISOString(),
      cancelAtPeriodEnd: false,
      priceNaira: 22500,
      priceUsd: 15,
      platformFeeBps: 100,
      maxProducts: -1,
      maxTeamSeats: 5,
      copilotTier: "FULL_AUTO",
      hasCustomDomain: false,
      hasResellerMirroring: false,
      hasPhashStatusMatching: true,
      hasMarketBoost: true,
      pickupStationEnabled: true,
    }
  );
}

export function resolveActiveTrustTier(
  vendor: VendorProfile,
  trustTier?: TrustTierInfo,
): TrustTierInfo {
  return (
    trustTier ||
    vendor.trustTier || {
      currentTier: 0,
      tierName: "Level 0: Delivery Escrow",
      settlementSpeed: "Released upon confirmed delivery",
      dailyPayoutLimitNaira: 500000,
      completedCleanOrders: 0,
      requiredOrdersForNextTier: 10,
      isKycVerified: vendor.verificationStatus === "VERIFIED",
      isCacVerified: Boolean(vendor.cacNumber),
      disputeRatePercent: 0.0,
      canFastTrackLevel2: true,
    }
  );
}
