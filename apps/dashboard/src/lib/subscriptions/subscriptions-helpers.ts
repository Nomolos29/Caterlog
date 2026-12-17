import type {
  BillingCycle,
  SubscriptionInfo,
  SubscriptionPlanId,
  TrustTierInfo,
  VendorProfile,
} from "@/lib/types";

export interface SubscriptionsViewProps {
  vendor: VendorProfile;
  subscription?: SubscriptionInfo;
  trustTier?: TrustTierInfo;
  onUpgradePlan?: (
    planId: SubscriptionPlanId,
    cycle: BillingCycle,
  ) => Promise<boolean>;
  onNavigateToKyc?: () => void;
  onNavigateToBilling?: () => void;
}

export type CurrencyMode = "USD" | "NGN";
export type SubscriptionPaymentMethod = "CARD" | "TRANSFER" | "USDT";

export interface PlanDefinition {
  id: SubscriptionPlanId;
  name: string;
  badge?: string;
  badgeColor?: string;
  coreIdentity: string;
  tagline: string;
  whyUpgrade: string;
  monthlyUsd: number;
  annualUsd: number;
  monthlyNaira: number;
  annualNaira: number;
  platformFeePercent: string;
  productsLimit: string;
  teamSeats: string;
  copilotDescription: string;
  shippingIdentity: string;
  features: string[];
  ctaLabel: string;
  isPopular?: boolean;
}

export interface ComparisonSection {
  category: string;
  items: Array<{
    name: string;
    reseller: string;
    starter: string;
    growth: string;
    pro: string;
  }>;
}

export interface SubscriptionFaqItem {
  q: string;
  a: string;
}

export const PLANS: PlanDefinition[] = [
  {
    id: "RESELLER",
    name: "Reseller / Dropshipper",
    badge: "Zero-Capital",
    badgeColor: "bg-blue-600 text-white",
    coreIdentity: "Zero-Capital Sales Rep",
    tagline:
      "Start selling online immediately without owning or holding a single product in stock.",
    whyUpgrade:
      "Cheapest entry point to start selling with zero inventory capital.",
    monthlyUsd: 5,
    annualUsd: 50,
    monthlyNaira: 7500,
    annualNaira: 75000,
    platformFeePercent: "1.5%",
    productsLimit: "Unlimited supplier catalog mirrors",
    teamSeats: "1 Admin seat",
    copilotDescription: "Keyword auto-checkout links (#catalog, #buy)",
    shippingIdentity: "Supplier ships direct to customer",
    features: [
      "Copy & markup any verified Market Boost supplier catalog",
      "Instant auto-storefront + branded WhatsApp checkout links",
      "Instant Monnify markup payouts directly to your bank account",
      "Zero warehouse, zero packing, zero inventory risk",
      "1.5% platform transaction fee",
      "Customer delivery notifications via WhatsApp/SMS",
      "Standard community support",
    ],
    ctaLabel: "Start as Reseller ($5)",
  },
  {
    id: "STARTER",
    name: "Starter Vendor",
    badge: "Solo Brand",
    badgeColor: "bg-amber-600 text-white",
    coreIdentity: "Solo Brand & Storefront",
    tagline:
      "For independent social merchants running their own boutique or product brand.",
    whyUpgrade:
      "Replaces a ₦150k+ website developer and automates daily WhatsApp/IG selling.",
    monthlyUsd: 10,
    annualUsd: 100,
    monthlyNaira: 15000,
    annualNaira: 150000,
    platformFeePercent: "1.25%",
    productsLimit: "Up to 100 products (high storage)",
    teamSeats: "2 Team seats",
    copilotDescription: "Inactivity Co-Pilot (auto-replies after 60s)",
    shippingIdentity:
      "100% self-managed shipping (vendor sets flat fee & books own rider)",
    features: [
      "Full WhatsApp & Instagram chat-to-checkout automation",
      "Auto-Generated Website (turns your inventory into a live site instantly)",
      "Smart Sales Co-Pilot (inactivity timer auto-takes over when you're busy)",
      "Omnichannel Story/Status Auto-Scheduler (4-in-1 best-seller grids)",
      "100% self-managed shipping: set your own flat delivery fees and call your riders",
      "Up to 100 active products with multi-photo variations",
      "Level 0/1 escrow integration with Shipbubble/Kwik tracking",
      "1.25% platform transaction fee",
      "2 Team Member accounts",
    ],
    ctaLabel: "Select Starter ($10)",
  },
  {
    id: "GROWTH",
    name: "Growth Vendor (Market Boost)",
    badge: "Most Popular",
    badgeColor: "bg-emerald-600 text-white",
    coreIdentity: "Wholesale & Distribution",
    tagline:
      "For established merchants and suppliers ready to recruit an army of resellers.",
    whyUpgrade:
      "Adding just 2–3 active resellers easily pays back the extra $5/month in extra sales volume.",
    monthlyUsd: 15,
    annualUsd: 150,
    monthlyNaira: 22500,
    annualNaira: 225000,
    platformFeePercent: "1.0% (save 33% on fees)",
    productsLimit: "Unlimited products + Reseller Mirrors",
    teamSeats: "5 Team seats",
    copilotDescription:
      "Full-Auto AI Co-Pilot (natural speech inquiries & orders)",
    shippingIdentity:
      "Pickup Station / Hub Delivery (discounted station-to-station courier rates)",
    features: [
      "Everything in $10 Starter Vendor, plus:",
      "Market Boost (Geofenced Wholesale Directory): publish SKUs to approved states/LGAs",
      "Allow hundreds of verified resellers to copy and sell your products across Nigeria",
      "Pickup Station / Hub Delivery Integration (discounted station-to-station courier rates)",
      "Unlimited products & real-time inventory synchronization",
      "Visual Status Matching (pHash image quotation for screenshot inquiries)",
      "Level 1 Dispatch Escrow eligible (50% restock capital upfront at rider pickup)",
      "Automated WhatsApp cart abandonment recovery",
      "1.0% platform transaction fee",
      "5 Team Member seats (Sales reps, dispatchers, accountants)",
      "Priority WhatsApp Human Support (<15 min response)",
    ],
    ctaLabel: "Upgrade to Growth ($15)",
    isPopular: true,
  },
  {
    id: "PRO",
    name: "Pro Concierge Vendor",
    badge: "All-In-One Flagship",
    badgeColor: "bg-indigo-600 text-white",
    coreIdentity: "Hands-Free Scale & Express",
    tagline:
      "For high-volume wholesalers and brands that want 100% hands-off logistics.",
    whyUpgrade:
      "Saves hours of daily rider calls, protects vendor privacy, and wins buyer trust with guaranteed doorstep delivery.",
    monthlyUsd: 20,
    annualUsd: 200,
    monthlyNaira: 30000,
    annualNaira: 300000,
    platformFeePercent: "0.75% (lowest platform fee)",
    productsLimit: "Unlimited products + Multi-branch",
    teamSeats: "15 Team seats + Audit Log",
    copilotDescription:
      "Multi-Agent AI with bulk wholesale quotations & custom price lists",
    shippingIdentity:
      "3 Daily Pickup Windows (10AM, 1PM, 4PM) + Express Doorstep Concierge",
    features: [
      "Everything in $15 Growth Vendor (including full Market Boost directory access), plus:",
      "3 Daily Scheduled Pickup Windows: 10:00 AM, 1:00 PM, 4:00 PM",
      "Express Doorstep Delivery at bulk discounted platform rates",
      "Caterlog Delivery Concierge: Caterlog handles rider coordination end-to-end",
      "Shielded Privacy: Buyers call Caterlog Support (vendor personal number stays 100% private)",
      "Level 2 Instant 0-Second Monnify Split Settlement eligible",
      "Custom Storefront Domain (shop.yourbrand.ng)",
      "15 Team Member seats + granular role permissions and audit logging",
      "0.75% platform transaction fee (lowest fee tier)",
      "Dedicated WhatsApp VIP Account Manager + 24/7 Phone SLA",
    ],
    ctaLabel: "Upgrade to Pro Concierge ($20)",
  },
];

export const COMPARISON_ROWS: ComparisonSection[] = [
  {
    category: "Core Positioning & Value",
    items: [
      {
        name: "Core Identity",
        reseller: "Zero-Capital Sales Rep",
        starter: "Solo Brand & Storefront",
        growth: "Wholesale & Distribution",
        pro: "Hands-Free Scale & Express",
      },
      {
        name: "Primary ROI Hook",
        reseller: "Zero upfront stock capital",
        starter: "Replaces ₦150k website dev",
        growth: "2-3 resellers pay the fee",
        pro: "Zero rider phone calls + privacy",
      },
    ],
  },
  {
    category: "Storefront & Selling Capabilities",
    items: [
      {
        name: "Active Catalog Limit",
        reseller: "Mirrored SKUs",
        starter: "Up to 100 products",
        growth: "Unlimited products",
        pro: "Unlimited + Multi-branch",
      },
      {
        name: "Auto-Generated Website",
        reseller: "Reseller Storefront",
        starter: "Included (Full Site)",
        growth: "Included (Full Site)",
        pro: "Custom Domain (shop.brand.ng)",
      },
      {
        name: "Story / Status Auto-Scheduler",
        reseller: "Manual links",
        starter: "4-in-1 Best-Seller Grids",
        growth: "4-in-1 Best-Seller Grids",
        pro: "Automated Omnichannel Grids",
      },
      {
        name: "Market Boost Wholesale Directory",
        reseller: "Browse & Copy",
        starter: "—",
        growth: "Publish to approved states",
        pro: "Publish to approved states + VIP boost",
      },
      {
        name: "Reseller Network Recruitment",
        reseller: "Sell for suppliers",
        starter: "—",
        growth: "Hundreds of active resellers",
        pro: "Hundreds of active resellers",
      },
    ],
  },
  {
    category: "Logistics & Shipping Orchestration",
    items: [
      {
        name: "Shipping Model",
        reseller: "Supplier dropships",
        starter: "100% Self-Managed (flat fee)",
        growth: "Pickup Station / Hub Delivery",
        pro: "Express Doorstep Concierge",
      },
      {
        name: "Scheduled Pickup Windows",
        reseller: "N/A",
        starter: "Manual rider booking",
        growth: "Vendor coordinates drop-off",
        pro: "3 Windows (10AM, 1PM, 4PM)",
      },
      {
        name: "Shielded Privacy & Buyer Support",
        reseller: "Vendor / supplier phone",
        starter: "Vendor handles calls",
        growth: "Vendor handles calls",
        pro: "Caterlog Support takes buyer calls",
      },
    ],
  },
  {
    category: "WhatsApp AI & Financial Settlement",
    items: [
      {
        name: "Sales Co-Pilot Mode",
        reseller: "Keyword Links",
        starter: "Inactivity Co-Pilot (60s)",
        growth: "Full-Auto AI (Natural Lang)",
        pro: "Multi-Agent AI (Bulk Quotations)",
      },
      {
        name: "Visual Status pHash Match",
        reseller: "—",
        starter: "—",
        growth: "Included",
        pro: "Included (High-res)",
      },
      {
        name: "Platform Transaction Fee",
        reseller: "1.5%",
        starter: "1.25%",
        growth: "1.0%",
        pro: "0.75%",
      },
      {
        name: "Settlement Escrow Tier",
        reseller: "Instant Markup Split",
        starter: "Level 0 (Delivery-Triggered)",
        growth: "Level 1 (50% at Pickup)",
        pro: "Level 2 (0-Sec Instant Split)",
      },
      {
        name: "Team Seats",
        reseller: "1 Seat",
        starter: "2 Seats",
        growth: "5 Seats",
        pro: "15 Seats + Audit Logs",
      },
      {
        name: "Support Level",
        reseller: "Community",
        starter: "Standard Email/WA",
        growth: "Priority WhatsApp (<15m)",
        pro: "Dedicated VIP Manager (24/7)",
      },
    ],
  },
];

export const SUBSCRIPTION_FAQS: SubscriptionFaqItem[] = [
  {
    q: "What are the two platform roles in Caterlog, and which one is right for me?",
    a: "Caterlog operates with two primary roles: Reseller and Vendor. If you do not own physical inventory and want to earn profit margins by sharing products to your contacts, choose the Reseller role ($5/mo). If you own physical stock, manage inventory, or manufacture goods, choose the Vendor role (Free, $10 Starter, $15 Growth, or $20 Pro Concierge). You can also switch or operate both from your account switcher.",
  },
  {
    q: "What features are covered under the Reseller subscription ($5/mo)?",
    a: "The $5/mo (or $50/yr) Reseller plan gives you 1-click catalog mirroring from verified Market Boost suppliers, custom markup controls, personal branded WhatsApp checkout links, an automated online storefront, and real-time delivery notifications for your customers. When an order is paid and delivered, your profit markup is automatically disbursed straight to your verified bank account via Monnify, while the supplier fulfills and ships the item.",
  },
  {
    q: "How do Reseller profit markups get paid out?",
    a: "Reseller payouts use Monnify's multi-party settlement engine. When your customer pays, the system calculates your markup margin. Once the order reaches its settlement trigger (such as courier delivery confirmation), your profit is routed directly to your KYC-verified bank account without waiting for manual platform approval or pooling in a vulnerable shared balance.",
  },
  {
    q: "What is the difference between the 3 Vendor subscription plans ($10, $15, $20)?",
    a: "The $10 Starter plan is built for solo brands selling direct-to-consumer with an auto-generated website, Sales Co-Pilot, and self-managed shipping. The $15 Growth plan unlocks Wholesale Distribution through Market Boost (allowing hundreds of resellers to sell for you) plus pickup station hub logistics. The $20 Pro Concierge plan is our all-in-one flagship for hands-free scale, adding 3 Daily Scheduled Pickup Sweeps (10AM, 1PM, 4PM), Express Doorstep Delivery, Caterlog Delivery Concierge, and Shielded Privacy Support.",
  },
  {
    q: "Why is Market Boost on the $15 Growth plan instead of the $10 Starter plan?",
    a: "The $10 tier provides solo merchants with a complete storefront, AI sales co-pilot, and status scheduler for their direct customer sales. Vendors upgrade to $15 specifically when they want to recruit dropshippers and wholesale resellers across Nigeria. Adding just 2 to 3 active resellers typically generates enough additional sales volume to pay back the $5/month difference immediately.",
  },
  {
    q: "What if I am on the $10 Starter tier and want managed shipping without Market Boost?",
    a: "Because Market Boost syndication is opt-in on a per-product basis, upgrading to the $20 Pro Concierge tier gives you the full concierge shipping suite (3 daily scheduled pickup windows, express doorstep delivery, Caterlog rider care). You can simply leave Market Boost toggled OFF on your individual products if you only sell direct-to-consumer.",
  },
  {
    q: "How do shipping logistics differ across each Vendor plan?",
    a: "On Starter ($10), shipping is 100% self-managed—you set your flat delivery fees and book your own dispatch riders. On Growth ($15), you get Pickup Station / Hub Delivery integration with discounted courier rates where you drop off packages at local partner hubs (GIGL, Shipbubble, Kwik). On Pro Concierge ($20), dedicated couriers arrive at your shop or home during 3 scheduled daily windows (10:00 AM, 1:00 PM, 4:00 PM) for express doorstep delivery, and Caterlog manages all rider tracking.",
  },
  {
    q: "What are the 3 daily pickup sweeps on the $20 Pro Concierge tier?",
    a: "Pro Concierge subscribers enjoy scheduled courier sweeps at 10:00 AM, 1:00 PM, and 4:00 PM every business day. Riders arrive automatically on schedule to pick up packed parcels directly from your shop, warehouse, or home, eliminating phone-tag and daily rider delays.",
  },
  {
    q: "What does Shielded Privacy & Caterlog Customer Care mean on the $20 tier?",
    a: "On order waybills, dispatch tags, and customer tracking portals, buyers are directed to call Caterlog Customer Support instead of your personal phone number. Caterlog manages rider coordination, landmark instructions, and package safety end-to-end, keeping your personal phone line private and spam-free.",
  },
  {
    q: "What is the Free Explorer ($0) tier and what are its limits?",
    a: "The Free Explorer tier allows new vendors to test Caterlog with up to 5 products and standard WhatsApp checkout links. It is subject to Level 0 delivery-triggered escrow release and standard 1.5% transaction fees, making it an easy sandbox before upgrading to a growth plan.",
  },
  {
    q: "How does Caterlog's Dynamic Trust Settlement Engine work (Level 0, 1, 2)?",
    a: "Instead of freezing capital indefinitely, Caterlog graduates vendors based on verification and clean fulfillment: Level 0 (New/Unverified) unlocks funds upon courier delivery confirmation. Level 1 (KYC verified + 5 clean orders) releases 50% of the funds the instant the courier scans the package at pickup. Level 2 (Wholesalers with CAC or 20+ clean orders) receives Instant Monnify Split Settlement (0-second escrow) straight to their bank account at payment time.",
  },
  {
    q: "What is the 72-Hour Payout Bank Change Lockout and how does it prevent hacks?",
    a: "If an account is ever compromised, hackers often attempt to redirect payouts to unverified mule accounts. Caterlog prevents this by requiring a 6-digit transaction PIN, a WhatsApp OTP, and strict BVN/NIN name matching to update bank details. Once changed, a mandatory 72-hour cooling-off freeze is applied to all outgoing payouts, accompanied by immediate SMS and WhatsApp security alerts with a 1-tap Panic Killswitch to abort the modification.",
  },
  {
    q: "Can I pay for my subscription in Nigerian Naira (₦) or USDT ($)?",
    a: "Yes! You can pay in Nigerian Naira via local debit card or Monnify direct bank transfer, or in USD / USDT via supported web3 gateways. Annual subscriptions receive 2 months completely free across all plans.",
  },
];

export function formatPlanPrices(
  plan: PlanDefinition,
  currencyMode: CurrencyMode,
  isAnnual: boolean,
) {
  const displayPrice =
    currencyMode === "USD"
      ? isAnnual
        ? `$${plan.annualUsd}`
        : `$${plan.monthlyUsd}`
      : isAnnual
        ? `₦${plan.annualNaira.toLocaleString()}`
        : `₦${plan.monthlyNaira.toLocaleString()}`;

  const secondaryPrice =
    currencyMode === "USD"
      ? isAnnual
        ? `~₦${plan.annualNaira.toLocaleString()}/yr`
        : `~₦${plan.monthlyNaira.toLocaleString()}/mo`
      : isAnnual
        ? `$${plan.annualUsd}/yr`
        : `$${plan.monthlyUsd}/mo`;

  const periodLabel = isAnnual ? "/ year" : "/ month";
  return { displayPrice, secondaryPrice, periodLabel };
}
