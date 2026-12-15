"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { isResellerRole, isVendorRole } from "@/lib/types";
import { Button, StatusBadge, TabBar, ViewTitleHeading } from "../utility";
import type { SettingsTabId, SettingsViewProps } from "../ui/settings/types";

export type { SettingsTabId, SettingsViewProps } from "../ui/settings/types";

function TabSkeleton() {
  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-8 text-xs text-gray-400 animate-pulse">
      Loading settings module...
    </div>
  );
}

const SettingsSetupTab = dynamic(
  () => import("../ui/settings/tabs/settings-setup-tab"),
  { ssr: false, loading: TabSkeleton },
);
const SettingsFeaturesTab = dynamic(
  () => import("../ui/settings/tabs/settings-features-tab"),
  { ssr: false, loading: TabSkeleton },
);
const SettingsLegalTab = dynamic(
  () => import("../ui/settings/tabs/settings-legal-tab"),
  { ssr: false, loading: TabSkeleton },
);
const SettingsConversationsTab = dynamic(
  () => import("../ui/settings/tabs/settings-conversations-tab"),
  { ssr: false, loading: TabSkeleton },
);
const SettingsDetailTab = dynamic(
  () => import("../ui/settings/tabs/settings-detail-tab"),
  { ssr: false, loading: TabSkeleton },
);
const SettingsShippingTab = dynamic(
  () => import("../ui/settings/tabs/settings-shipping-tab"),
  { ssr: false, loading: TabSkeleton },
);
const SettingsNotificationsTab = dynamic(
  () => import("../ui/settings/tabs/settings-notifications-tab"),
  { ssr: false, loading: TabSkeleton },
);
const SettingsBillingTab = dynamic(
  () => import("../ui/settings/tabs/settings-billing-tab"),
  { ssr: false, loading: TabSkeleton },
);
const SettingsGeneralTab = dynamic(
  () => import("../ui/settings/tabs/settings-general-tab"),
  { ssr: false, loading: TabSkeleton },
);

const HEADER_META: Record<
  SettingsTabId,
  { title: string; description: string }
> = {
  setup: {
    title: "Sales co-pilot",
    description:
      "Unified Meta omnichannel co-pilot for WhatsApp, Instagram Direct, and Facebook Messenger.",
  },
  features: {
    title: "Feature Controls & Guardrails",
    description:
      "Toggle platform capabilities on or off in real time. Critical changes prompt a confirmation modal before syncing to PostgreSQL.",
  },
  legal: {
    title: "Legal Documents & Store Policies",
    description:
      "Centralize your Terms of Sale, Return & Refund Policy, Shipping & Dispatch SLA, and Wholesale Booking Policy. Automatically published to your Web Storefront and WhatsApp Co-Pilot.",
  },
  conversations: {
    title: "Co-pilot conversations",
    description:
      "Review automated selling sessions, paid outcomes and merchant handoffs.",
  },
  detail: {
    title: "Conversation Detail",
    description:
      "Inspect omnichannel messages, take over from Co-Pilot, and reply directly.",
  },
  shipping: {
    title: "Delivery & Shipping",
    description:
      "Configure delivery rates, Shipbubble multi-courier settings, and pickup hubs.",
  },
  notifications: {
    title: "Notification Settings",
    description:
      "Choose how many channels deliver your alerts, which notification types you want to receive, and manage your 30-slot inbox policy.",
  },
  billing: {
    title: "Billing & Subscription",
    description:
      "Manage your active subscription, payment card/direct debit, and platform billing invoices.",
  },
  general: {
    title: "Shop Settings",
    description:
      "Manage your shop profile, WhatsApp Coexistence, delivery zones, and Monnify webhooks.",
  },
};

export function SettingsView({
  vendor,
  workspaceRole = "growth",
  bookingCatalogRules,
  storefrontConfig,
  onStateChange,
  shippingZones,
  chatMessages = [],
  orders = [],
  initialTab = "setup",
  activeBuyerSession,
  subscription,
  trustTier,
  invoices = [],
  onNavigateToPlans,
  onUpgradePlan,
  onFastTrackTrustTier,
  onSendVendorManualEcho,
  onUpdateSettings,
  onAddShippingZone,
  onDeleteShippingZone,
  onNavigateToOrder,
}: SettingsViewProps) {
  const isVendor = isVendorRole(workspaceRole);
  const isReseller = isResellerRole(workspaceRole);
  const isHighestTier =
    workspaceRole === "pro" ||
    vendor.role === "pro" ||
    subscription?.planId === "PRO" ||
    subscription?.planId === "SCALE";

  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);

  useEffect(() => {
    if (isReseller && activeTab === "shipping") {
      setActiveTab("setup");
    }
  }, [isReseller, activeTab]);

  const tabs: Array<{ id: SettingsTabId; label: string }> = [
    { id: "setup", label: "Sales co-pilot & Socials" },
    { id: "features", label: "Feature Controls" },
    { id: "legal", label: "Legal Documents & Policies" },
    { id: "conversations", label: "Conversations" },
    ...(isVendor
      ? [{ id: "shipping" as const, label: "Delivery & Shipping" }]
      : []),
    { id: "notifications", label: "Notifications" },
    { id: "billing", label: "Billing & Subscription" },
    { id: "general", label: "Shop & Webhooks" },
  ];

  const meta = HEADER_META[activeTab];
  const shippingDescription =
    workspaceRole === "starter"
      ? "Configure flat delivery rates for live WhatsApp & web checkout. You book and coordinate your own dispatch riders."
      : workspaceRole === "growth"
        ? "Configure local delivery rates and partner hub drop-off logistics (GIGL, Shipbubble, Kwik) for interstate orders."
        : "Full operations suite: 3 Daily Scheduled Pickup Sweeps (10AM, 1PM, 4PM), Express Doorstep Delivery, and Shielded Privacy Support.";

  return (
    <div className="space-y-6 max-w-6xl mx-auto w-full pb-24">
      {activeTab !== "detail" && (
        <>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 min-h-[52px]">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <ViewTitleHeading
                  titleHeading={meta.title}
                  description={
                    activeTab === "shipping"
                      ? shippingDescription
                      : meta.description
                  }
                  size="lg"
                />
                {activeTab === "shipping" && (
                  <StatusBadge
                    label={
                      workspaceRole === "starter"
                        ? "Starter: Self-Managed Flat Rates"
                        : workspaceRole === "growth"
                          ? "Growth: Pickup Hub Delivery"
                          : "Pro: 3-Window Concierge Pickup"
                    }
                    tone={
                      workspaceRole === "starter"
                        ? "warning"
                        : workspaceRole === "growth"
                          ? "emerald"
                          : "info"
                    }
                  />
                )}
              </div>
            </div>

            <div className="self-start sm:self-center shrink-0">
              {activeTab === "legal" && (
                <StatusBadge
                  label="Synced with Storefront & PostgreSQL"
                  tone="success"
                  dot
                  pulse
                />
              )}
              {activeTab === "features" && (
                <StatusBadge
                  label="Synced with PostgreSQL"
                  tone="success"
                  dot
                  pulse
                />
              )}
              {activeTab === "billing" && onNavigateToPlans && (
                <Button
                  variant="highlight"
                  size="md"
                  onClick={onNavigateToPlans}
                >
                  Compare All Plans &amp; Pricing →
                </Button>
              )}
              {activeTab === "conversations" && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setActiveTab("setup")}
                >
                  Edit setup
                </Button>
              )}
              {activeTab === "setup" && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setActiveTab("detail")}
                >
                  Preview conversation
                </Button>
              )}
              {activeTab === "general" && (
                <Button
                  variant="highlight"
                  size="md"
                  onClick={() => setActiveTab("setup")}
                >
                  Open Sales co-pilot →
                </Button>
              )}
            </div>
          </div>

          <TabBar
            tabs={tabs}
            activeTab={activeTab}
            onChange={setActiveTab}
            variant="underline"
          />
        </>
      )}

      {activeTab === "legal" && (
        <SettingsLegalTab
          vendor={vendor}
          workspaceRole={workspaceRole}
          bookingCatalogRules={bookingCatalogRules}
          storefrontConfig={storefrontConfig}
          onStateChange={onStateChange}
        />
      )}

      {activeTab === "features" && (
        <SettingsFeaturesTab
          vendor={vendor}
          isVendor={isVendor}
          onStateChange={onStateChange}
        />
      )}

      {activeTab === "billing" && (
        <SettingsBillingTab
          vendor={vendor}
          subscription={subscription}
          trustTier={trustTier}
          invoices={invoices}
          onUpgradePlan={onUpgradePlan}
          onFastTrackTrustTier={onFastTrackTrustTier}
          onNavigateToPlans={onNavigateToPlans}
        />
      )}

      {activeTab === "notifications" && (
        <SettingsNotificationsTab vendor={vendor} />
      )}

      {activeTab === "shipping" && (
        <SettingsShippingTab
          vendor={vendor}
          isHighestTier={isHighestTier}
          shippingZones={shippingZones}
          onStateChange={onStateChange}
          onAddShippingZone={onAddShippingZone}
          onDeleteShippingZone={onDeleteShippingZone}
        />
      )}

      {activeTab === "detail" && (
        <SettingsDetailTab
          vendor={vendor}
          chatMessages={chatMessages}
          orders={orders}
          activeBuyerSession={activeBuyerSession}
          onSendVendorManualEcho={onSendVendorManualEcho}
          onNavigateToOrder={onNavigateToOrder}
          onNavigateTab={setActiveTab}
        />
      )}

      {activeTab === "conversations" && (
        <SettingsConversationsTab
          vendor={vendor}
          chatMessages={chatMessages}
          orders={orders}
          onNavigateTab={setActiveTab}
        />
      )}

      {activeTab === "setup" && (
        <SettingsSetupTab
          vendor={vendor}
          onUpdateSettings={onUpdateSettings}
          onNavigateTab={setActiveTab}
        />
      )}

      {activeTab === "general" && (
        <SettingsGeneralTab
          vendor={vendor}
          onUpdateSettings={onUpdateSettings}
        />
      )}
    </div>
  );
}
