"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { StatCard, TabBar, type TabItem } from "@/components/utility";
import { useMarketingState } from "@/hooks/use-marketing-state";
import type {
  MarketingTab,
  MarketingViewProps,
} from "@/lib/marketing/marketing-helpers";

const TabFallback = () => (
  <div className="p-8 text-center text-xs font-semibold text-slate-400">
    Loading section…
  </div>
);

const FunnelsUpsellsTab = dynamic(
  () => import("@/components/ui/marketing/funnels-upsells-tab"),
  { ssr: false, loading: TabFallback },
);

const LeadFormsBuilderTab = dynamic(
  () => import("@/components/ui/marketing/lead-forms-builder-tab"),
  { ssr: false, loading: TabFallback },
);

const AnnouncementBarAndPopupTab = dynamic(
  () => import("@/components/ui/marketing/announcement-bar-popup-tab"),
  { ssr: false, loading: TabFallback },
);

const NewsletterSubscribersTab = dynamic(
  () => import("@/components/ui/marketing/newsletter-subscribers-tab"),
  { ssr: false, loading: TabFallback },
);

const AbandonedCartsTab = dynamic(
  () => import("@/components/ui/marketing/abandoned-carts-tab"),
  { ssr: false, loading: TabFallback },
);

const MarketingCampaignsTab = dynamic(
  () => import("@/components/ui/marketing/marketing-campaigns-tab"),
  { ssr: false, loading: TabFallback },
);

const CustomerSegmentsTab = dynamic(
  () => import("@/components/ui/marketing/customer-segments-tab"),
  { ssr: false, loading: TabFallback },
);

export function MarketingView({
  vendor,
  products,
  discounts,
  activeWorkspace = "growth",
}: MarketingViewProps) {
  const [tab, setTab] = useState<MarketingTab>("funnels");
  const marketing = useMarketingState({ vendor, products, activeWorkspace });

  const {
    loading,
    upsells,
    combos,
    quantityDiscounts,
    subscribers,
    submissions,
    abandonedOrders,
    campaigns,
  } = marketing;

  const activeOffersCount =
    upsells.length + combos.length + quantityDiscounts.length;
  const activeSubscribersCount = useMemo(
    () => subscribers.filter((s) => s.status === "ACTIVE").length,
    [subscribers],
  );
  const newSubmissionsCount = useMemo(
    () => submissions.filter((s) => s.status === "NEW").length,
    [submissions],
  );
  const abandonedTotalNaira = useMemo(
    () =>
      abandonedOrders.reduce((sum, o) => sum + (o.totalAmountNaira || 0), 0),
    [abandonedOrders],
  );

  const tabs = useMemo<TabItem<MarketingTab>[]>(
    () => [
      {
        id: "funnels",
        label: "⚡ Upsells, Combos & Auto Discounts",
        badge: activeOffersCount || undefined,
      },
      {
        id: "forms",
        label: "📋 Dynamic Lead Forms",
        badge: newSubmissionsCount || undefined,
      },
      { id: "bar-popup", label: "🖼️ Bar & Image Popup" },
      {
        id: "newsletter",
        label: "📬 Newsletter & Broadcasts",
        badge: subscribers.length || undefined,
      },
      {
        id: "abandoned",
        label: "🛒 Abandoned Recovery",
        badge: abandonedOrders.length || undefined,
      },
      {
        id: "campaigns",
        label: "🔗 Campaign UTM Links",
        badge: campaigns.length || undefined,
      },
      { id: "segments", label: "🎯 Smart Segments" },
    ],
    [
      activeOffersCount,
      newSubmissionsCount,
      subscribers.length,
      abandonedOrders.length,
      campaigns.length,
    ],
  );

  if (loading) {
    return (
      <div className="p-8 text-center text-xs font-semibold text-slate-500">
        Loading Marketing &amp; Funnels Studio…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active Funnel Offers"
          value={activeOffersCount}
          subtext={`${upsells.length} upsells · ${combos.length} combos · ${quantityDiscounts.length} qty rules`}
        />
        <StatCard
          label="Active Subscribers"
          value={activeSubscribersCount}
          subtext="Captured from storefront & popups"
        />
        <StatCard
          label="Lead Form Inquiries"
          value={submissions.length}
          subtext={`${newSubmissionsCount} new leads to contact`}
        />
        <StatCard
          label="Recoverable Carts"
          value={abandonedOrders.length}
          subtext={`₦${abandonedTotalNaira.toLocaleString()} unpaid`}
        />
      </div>

      {/* Sub-navigation */}
      <TabBar
        tabs={tabs}
        activeTab={tab}
        onChange={setTab}
        variant="pills"
      />

      {/* Lazy-loaded Tab Views */}
      {tab === "funnels" && (
        <FunnelsUpsellsTab marketing={marketing} products={products} />
      )}
      {tab === "forms" && (
        <LeadFormsBuilderTab
          marketing={marketing}
          vendorBusinessName={vendor.businessName}
        />
      )}
      {tab === "bar-popup" && (
        <AnnouncementBarAndPopupTab
          marketing={marketing}
          discounts={discounts}
        />
      )}
      {tab === "newsletter" && (
        <NewsletterSubscribersTab
          marketing={marketing}
          vendorSlug={vendor.slug}
        />
      )}
      {tab === "abandoned" && (
        <AbandonedCartsTab
          marketing={marketing}
          vendorBusinessName={vendor.businessName}
        />
      )}
      {tab === "campaigns" && <MarketingCampaignsTab marketing={marketing} />}
      {tab === "segments" && <CustomerSegmentsTab marketing={marketing} />}
    </div>
  );
}
