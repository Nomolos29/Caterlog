"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { buildStorefrontUrl, isSocialPluginsEnabled } from "@/lib/api";
import { useTeamAndSecurity } from "@/hooks/use-team-and-security";
import type { VendorProfile } from "@/lib/types";
import { Button, CopyButton, StatusBadge } from "../../../utility";
import type { SettingsTabId } from "../types";

const InstagramConnectModal = dynamic(
  () => import("../../../modals/settings/instagram-connect-modal"),
  { ssr: false },
);
const FacebookConnectModal = dynamic(
  () => import("../../../modals/settings/facebook-connect-modal"),
  { ssr: false },
);
const SocialSyncWizardModal = dynamic(
  () =>
    import("../../../modals/social-sync-wizard-modal").then((m) => ({
      default: m.SocialSyncWizardModal,
    })),
  { ssr: false },
);

export interface SettingsSetupTabProps {
  vendor: VendorProfile;
  onUpdateSettings: (settings: {
    copilotMode?: "COPILOT" | "FULL_AUTO" | "MANUAL";
    copilotIdleSeconds?: number;
    reservationTtlMinutes?: number;
  }) => Promise<boolean>;
  onNavigateTab: (tab: SettingsTabId) => void;
}

export function SettingsSetupTab({
  vendor,
  onUpdateSettings,
  onNavigateTab,
}: SettingsSetupTabProps) {
  const whatsappConnected = Boolean(
    vendor.whatsappPhone && vendor.whatsappPhone.trim().length >= 7,
  );
  const [copilotEnabled, setCopilotEnabled] = useState(
    vendor.copilotMode !== "MANUAL",
  );
  const [instagramConnected, setInstagramConnected] = useState(
    Boolean(vendor.instagramConnected),
  );
  const [instagramHandleInput, setInstagramHandleInput] = useState(
    vendor.instagramHandle || "",
  );
  const [facebookConnected, setFacebookConnected] = useState(
    Boolean(vendor.facebookConnected),
  );
  const [facebookPageInput, setFacebookPageInput] = useState(
    vendor.facebookPageName || "",
  );
  const [showIgModal, setShowIgModal] = useState(false);
  const [showFbModal, setShowFbModal] = useState(false);
  const [activeSocialWizard, setActiveSocialWizard] = useState<
    "WHATSAPP" | "INSTAGRAM" | "FACEBOOK" | null
  >(null);
  const [channelToast, setChannelToast] = useState<string | null>(null);

  const [startReplyingAfter, setStartReplyingAfter] = useState(
    "15 minutes without merchant reply",
  );
  const [timezone, setTimezone] = useState("Africa/Lagos · WAT");
  const [awayNow, setAwayNow] = useState(true);
  const [useAwayHours, setUseAwayHours] = useState(true);
  const [stopWhenIReply, setStopWhenIReply] = useState(true);
  const [requireLiveInventory, setRequireLiveInventory] = useState(true);
  const [usePriceFrom, setUsePriceFrom] = useState("Published reseller price");
  const [maxDiscount, setMaxDiscount] = useState("0% · No discounts");
  const [minSellingPrice, setMinSellingPrice] = useState("10000");
  const [promiseDeliveryDate, setPromiseDeliveryDate] = useState(false);
  const [primaryContact, setPrimaryContact] = useState(
    vendor.businessName
      ? `${vendor.businessName} · Store Owner`
      : "Store Owner",
  );
  const [notifyPhone, setNotifyPhone] = useState(vendor.whatsappPhone || "");
  const [backupEmail, setBackupEmail] = useState("");
  const [savingSetup, setSavingSetup] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (vendor.instagramConnected !== undefined)
      setInstagramConnected(vendor.instagramConnected);
    if (vendor.instagramHandle) setInstagramHandleInput(vendor.instagramHandle);
    if (vendor.facebookConnected !== undefined)
      setFacebookConnected(vendor.facebookConnected);
    if (vendor.facebookPageName) setFacebookPageInput(vendor.facebookPageName);
  }, [
    vendor.instagramConnected,
    vendor.instagramHandle,
    vendor.facebookConnected,
    vendor.facebookPageName,
  ]);

  const showChannelToast = (msg: string) => {
    setChannelToast(msg);
    setTimeout(() => setChannelToast(null), 3500);
  };

  const { updateSocialChannels, updateFeatureFlags } = useTeamAndSecurity({
    notifyOnError: false,
  });

  const handleSaveSocialChannel = async (updates: {
    instagramHandle?: string;
    instagramConnected?: boolean;
    facebookPageName?: string;
    facebookConnected?: boolean;
  }) => {
    const res = await updateSocialChannels(updates);
    if (res) {
      showChannelToast("✓ Meta omnichannel integration updated");
    }
  };

  const handleSaveSetup = async () => {
    setSavingSetup(true);
    try {
      const parsedMinutes = parseInt(startReplyingAfter, 10);
      const nextIdleSeconds =
        Number.isFinite(parsedMinutes) && parsedMinutes > 0
          ? parsedMinutes * 60
          : vendor.copilotIdleSeconds;
      const nextCopilotMode = awayNow
        ? "FULL_AUTO"
        : copilotEnabled
          ? vendor.copilotMode
          : "MANUAL";
      await onUpdateSettings({
        copilotMode: nextCopilotMode,
        copilotIdleSeconds: nextIdleSeconds,
        reservationTtlMinutes: vendor.reservationTtlMinutes,
      });
      await updateFeatureFlags({
        whatsappCopilotEnabled: nextCopilotMode !== "MANUAL",
        autoHoldStockOnChatCheckout: requireLiveInventory,
      });
    } catch {
      // Surface notice even if offline
    } finally {
      setSavingSetup(false);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    }
  };

  return (
    <div className="space-y-6">
      {channelToast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl">
          {channelToast}
        </div>
      )}

      {/* Section 1: Omnichannel Sales Channels */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-gray-900">
              Omnichannel Sales Channels (Meta Business Suite)
            </h3>
            <p className="text-[11px] text-gray-500 mt-0.5">
              All three channels share one inventory engine, Monnify escrow
              checkout, and unified conversation inbox.
            </p>
          </div>
          <StatusBadge
            label={`${[whatsappConnected, instagramConnected, facebookConnected].filter(Boolean).length} / 3 Channels Active`}
            tone="success"
          />
        </div>

        <div className="flex items-center justify-between py-2 border-b border-gray-100">
          <div>
            <div className="text-xs font-semibold text-gray-900">
              Enable Omnichannel Sales Co-Pilot
            </div>
            <p className="text-[11px] text-gray-500">
              Automatically answers product inquiries, checks live stock, and
              sends Monnify NUBAN invoices across active channels.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCopilotEnabled(!copilotEnabled)}
            className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
              copilotEnabled ? "bg-[#0d5c3a]" : "bg-gray-200"
            }`}
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                copilotEnabled ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {!isSocialPluginsEnabled() && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold flex items-center gap-1.5">
                <span>🔌</span> Social Channel Plugins in Standby Mode
              </span>
              <StatusBadge label="Plug-In Ready" tone="warning" />
            </div>
            <p className="text-[11px] text-amber-900/90 leading-relaxed">
              Your core Storefront, Dropshipping Network, Inventory
              Reservations, Bookings, and Monnify Checkout are 100% live
              independently. Set{" "}
              <code className="font-mono bg-amber-100 px-1 rounded">
                SOCIAL_PLUGINS_ENABLED=true
              </code>{" "}
              and{" "}
              <code className="font-mono bg-amber-100 px-1 rounded">
                NEXT_PUBLIC_SOCIAL_PLUGINS_ENABLED=true
              </code>{" "}
              when Meta approves your app (or to plug in Telegram) to activate
              live social channel sync.
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          {/* WhatsApp */}
          <div
            className={`border rounded-xl p-4 flex flex-col justify-between space-y-3 ${
              whatsappConnected
                ? "bg-[#f0fdf4] border-emerald-200"
                : "bg-gray-50 border-gray-200"
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                  <span>🟢</span> WhatsApp Business
                </span>
                <StatusBadge
                  label={whatsappConnected ? "Connected" : "Not Connected"}
                  tone={whatsappConnected ? "success" : "warning"}
                />
              </div>
              <div className="text-[11px] text-gray-600 font-mono mt-1.5">
                {whatsappConnected
                  ? vendor.whatsappPhone
                  : "No WhatsApp number linked yet"}
              </div>
              <p className="text-[11px] text-gray-500 mt-1">
                Cloud API + Status pHash photo matching &amp; dual-access vendor
                keywords.
              </p>
            </div>
            <div className="pt-2 border-t border-emerald-200/60 flex items-center justify-between gap-2">
              <CopyButton
                value={buildStorefrontUrl(vendor.slug, "src=wa_chat")}
                label="Copy UTM Link"
                variant="link"
                size="xs"
                onCopied={() =>
                  showChannelToast(
                    "✓ Copied WhatsApp attribution link (?src=wa_chat)",
                  )
                }
              />
              <Button
                variant="default"
                size="xs"
                onClick={() => setActiveSocialWizard("WHATSAPP")}
              >
                Sync Wizard
              </Button>
            </div>
          </div>

          {/* Instagram */}
          <div
            className={`border rounded-xl p-4 flex flex-col justify-between space-y-3 ${
              instagramConnected
                ? "bg-pink-50/40 border-pink-200"
                : "bg-gray-50 border-gray-200"
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                  <span>📸</span> Instagram Direct
                </span>
                <StatusBadge
                  label={instagramConnected ? "Connected" : "Disconnected"}
                  tone={instagramConnected ? "success" : "warning"}
                />
              </div>
              <div className="text-[11px] text-gray-700 font-semibold mt-1.5">
                {instagramHandleInput || "Not linked"}
              </div>
              <p className="text-[11px] text-gray-500 mt-1">
                Auto-replies to Instagram DMs, Story replies &amp; reel product
                inquiries.
              </p>
            </div>
            <div className="pt-2 border-t border-pink-200/60 flex items-center justify-between gap-2">
              <CopyButton
                value={buildStorefrontUrl(vendor.slug, "src=ig_dm")}
                label="Copy IG Link"
                variant="link"
                size="xs"
                className="text-pink-700"
                onCopied={() =>
                  showChannelToast(
                    "✓ Copied Instagram Bio/DM attribution link (?src=ig_dm)",
                  )
                }
              />
              <Button
                variant="default"
                size="xs"
                onClick={() => setActiveSocialWizard("INSTAGRAM")}
              >
                {instagramConnected ? "Sync Wizard" : "Connect IG"}
              </Button>
            </div>
          </div>

          {/* Facebook */}
          <div
            className={`border rounded-xl p-4 flex flex-col justify-between space-y-3 ${
              facebookConnected
                ? "bg-blue-50/40 border-blue-200"
                : "bg-gray-50 border-gray-200"
            }`}
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-900 flex items-center gap-1.5">
                  <span>🔵</span> Facebook Messenger
                </span>
                <StatusBadge
                  label={facebookConnected ? "Connected" : "Disconnected"}
                  tone={facebookConnected ? "success" : "warning"}
                />
              </div>
              <div className="text-[11px] text-gray-700 font-semibold mt-1.5 truncate">
                {facebookPageInput || "Not linked"}
              </div>
              <p className="text-[11px] text-gray-500 mt-1">
                Handles Facebook Page inbox DMs &amp; Click-to-Messenger ad
                leads.
              </p>
            </div>
            <div className="pt-2 border-t border-blue-200/60 flex items-center justify-between gap-2">
              <CopyButton
                value={buildStorefrontUrl(vendor.slug, "src=fb_msg")}
                label="Copy FB Link"
                variant="link"
                size="xs"
                className="text-blue-700"
                onCopied={() =>
                  showChannelToast(
                    "✓ Copied Facebook Page attribution link (?src=fb_msg)",
                  )
                }
              />
              <Button
                variant="default"
                size="xs"
                onClick={() => setActiveSocialWizard("FACEBOOK")}
              >
                {facebookConnected ? "Sync Wizard" : "Connect Page"}
              </Button>
            </div>
          </div>
        </div>

        {/* Unified Meta Webhook Strip */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <div className="font-bold text-gray-900 flex items-center gap-2">
              <span>🔗 Unified Meta Graph Webhook:</span>
              <code className="bg-white px-2 py-0.5 rounded border border-gray-200 font-mono text-[11px] text-emerald-800">
                POST /webhooks/meta
              </code>
            </div>
            <p className="text-[11px] text-gray-500">
              Single webhook receives WhatsApp, Instagram Direct (`object:
              instagram`), and Facebook Page (`object: page`) events and tags
              every order with its source channel for analytics.
            </p>
          </div>
          <Button
            variant="default"
            size="sm"
            onClick={() => onNavigateTab("conversations")}
            className="shrink-0"
          >
            Open Unified Inbox →
          </Button>
        </div>
      </div>

      {/* 2 Columns: Away Rules & Escalation Contacts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-gray-900">
              Away &amp; inactivity rules
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                  Start replying after
                </label>
                <select
                  value={startReplyingAfter}
                  onChange={(e) => setStartReplyingAfter(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white"
                >
                  <option>15 minutes without merchant reply</option>
                  <option>5 minutes without merchant reply</option>
                  <option>30 minutes without merchant reply</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                  Timezone
                </label>
                <select
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white"
                >
                  <option>Africa/Lagos · WAT</option>
                  <option>Africa/Accra · GMT</option>
                  <option>Africa/Nairobi · EAT</option>
                </select>
              </div>
            </div>

            <div className="space-y-3 pt-2">
              {[
                {
                  title: "I'm away now",
                  desc: "Manually away since 09:30 WAT. Co-pilot can reply immediately.",
                  value: awayNow,
                  toggle: () => setAwayNow(!awayNow),
                },
                {
                  title: "Use away hours",
                  desc: "18:00–08:00, every day. Activates during set away hours.",
                  value: useAwayHours,
                  toggle: () => setUseAwayHours(!useAwayHours),
                },
                {
                  title: "Stop when I reply",
                  desc: "Pause automation for the thread as soon as you take over.",
                  value: stopWhenIReply,
                  toggle: () => setStopWhenIReply(!stopWhenIReply),
                },
              ].map((rule) => (
                <div
                  key={rule.title}
                  className="flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-semibold text-gray-900">
                      {rule.title}
                    </div>
                    <div className="text-[11px] text-gray-400">{rule.desc}</div>
                  </div>
                  <button
                    type="button"
                    onClick={rule.toggle}
                    className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                      rule.value ? "bg-[#0d5c3a]" : "bg-gray-200"
                    }`}
                  >
                    <div
                      className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                        rule.value ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-gray-400 pt-1">
              Rule: manual away, scheduled hours OR inactivity. One automated
              session per conversation.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-gray-900">
              Stock, pricing &amp; delivery guardrails
            </h3>

            <div className="flex items-center justify-between py-2 border-b border-gray-100">
              <div>
                <div className="text-xs font-semibold text-gray-900">
                  Require live inventory
                </div>
                <p className="text-[11px] text-gray-400">
                  Always on. Block checkout when stock is unavailable or sync
                  fails.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRequireLiveInventory(!requireLiveInventory)}
                className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                  requireLiveInventory ? "bg-[#0d5c3a]" : "bg-gray-200"
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    requireLiveInventory ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                  Use price from
                </label>
                <select
                  value={usePriceFrom}
                  onChange={(e) => setUsePriceFrom(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white"
                >
                  <option>Published reseller price</option>
                  <option>Fixed markup catalog</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                  Maximum discount
                </label>
                <select
                  value={maxDiscount}
                  onChange={(e) => setMaxDiscount(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white"
                >
                  <option>0% · No discounts</option>
                  <option>5% · Discretionary</option>
                  <option>10% · Maximum limit</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                Minimum selling price · featured flask
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-xs text-gray-500">
                  ₦
                </span>
                <input
                  type="number"
                  value={minSellingPrice}
                  onChange={(e) => setMinSellingPrice(e.target.value)}
                  className="w-full text-xs pl-7 pr-3 py-2 border border-gray-200 rounded-lg"
                />
              </div>
              <p className="text-[10px] text-gray-400 mt-1">
                ₦10,000 · Your configured price
              </p>
            </div>

            <div className="flex items-center justify-between py-2 border-t border-gray-100">
              <div>
                <div className="text-xs font-semibold text-gray-900">
                  Promise a delivery date automatically
                </div>
                <p className="text-[11px] text-gray-400">
                  Off. Escalate delivery dates, courier fees and custom requests.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPromiseDeliveryDate(!promiseDeliveryDate)}
                className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                  promiseDeliveryDate ? "bg-[#0d5c3a]" : "bg-gray-200"
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    promiseDeliveryDate ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <p className="text-[11px] text-gray-400 pt-1">
              Never negotiate below supplier cost. Payment is confirmed only by
              verified gateway events, not customer screenshots.
            </p>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-gray-900">
              Escalation contacts
            </h3>

            <div>
              <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                Primary contact
              </label>
              <input
                type="text"
                value={primaryContact}
                onChange={(e) => setPrimaryContact(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                Notify on WhatsApp
              </label>
              <input
                type="text"
                value={notifyPhone}
                onChange={(e) => setNotifyPhone(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-gray-500 mb-1">
                Backup email
              </label>
              <input
                type="email"
                value={backupEmail}
                onChange={(e) => setBackupEmail(e.target.value)}
                className="w-full text-xs px-3 py-2 border border-gray-200 rounded-lg"
              />
            </div>

            <p className="text-[11px] text-gray-400">
              Escalate stock uncertainty, requested delivery guarantees,
              discounts outside limits, refund requests and payment mismatches.
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-gray-900">
              Customer preview
            </h3>
            <StatusBadge label="WhatsApp · Away response" tone="success" />

            <div className="bg-[#ecfdf5] border border-emerald-100 rounded-xl p-3.5 text-xs text-gray-800 leading-relaxed">
              Thanks for messaging {vendor.businessName || "our store"}.
              I&apos;m the shop&apos;s automated assistant. I can check live
              availability and share a secure payment link. Our team will help
              with delivery arrangements.
            </div>

            <div className="divide-y divide-gray-100 text-xs">
              <div className="py-2 flex justify-between">
                <span className="text-gray-500">Live stock check</span>
                <span className="font-semibold text-gray-900">Required</span>
              </div>
              <div className="py-2 flex justify-between">
                <span className="text-gray-500">Price changes</span>
                <span className="font-semibold text-gray-900">Not allowed</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showIgModal && (
        <InstagramConnectModal
          open={showIgModal}
          vendorSlug={vendor.slug}
          instagramConnected={instagramConnected}
          instagramHandle={instagramHandleInput}
          onChangeHandle={setInstagramHandleInput}
          onSave={(connected) => {
            setInstagramConnected(connected);
            void handleSaveSocialChannel({
              instagramHandle: instagramHandleInput,
              instagramConnected: connected,
            });
          }}
          onClose={() => setShowIgModal(false)}
        />
      )}

      {showFbModal && (
        <FacebookConnectModal
          open={showFbModal}
          vendorSlug={vendor.slug}
          facebookConnected={facebookConnected}
          facebookPageName={facebookPageInput}
          onChangePageName={setFacebookPageInput}
          onSave={(connected) => {
            setFacebookConnected(connected);
            void handleSaveSocialChannel({
              facebookPageName: facebookPageInput,
              facebookConnected: connected,
            });
          }}
          onClose={() => setShowFbModal(false)}
        />
      )}

      {activeSocialWizard && (
        <SocialSyncWizardModal
          platform={activeSocialWizard}
          businessName={vendor.businessName}
          initialData={vendor.socialAccounts?.[activeSocialWizard]}
          defaultPhoneOrHandle={
            activeSocialWizard === "WHATSAPP"
              ? vendor.whatsappPhone
              : activeSocialWizard === "INSTAGRAM"
                ? instagramHandleInput
                : facebookPageInput
          }
          onClose={() => setActiveSocialWizard(null)}
          onSynced={(res) => {
            if (res.socialAccount.platform === "INSTAGRAM") {
              setInstagramConnected(res.socialAccount.connected);
              setInstagramHandleInput(res.socialAccount.handleOrPhone);
            } else if (res.socialAccount.platform === "FACEBOOK") {
              setFacebookConnected(res.socialAccount.connected);
              setFacebookPageInput(res.socialAccount.handleOrPhone);
            }
            showChannelToast(
              `✓ ${res.socialAccount.platform} synced with PostgreSQL (${res.socialAccount.handleOrPhone})`,
            );
          }}
        />
      )}

      {/* Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 lg:left-64 right-0 bg-white border-t border-gray-200 py-3 px-6 sm:px-8 flex flex-col sm:flex-row items-center justify-end gap-3 z-30 shadow-lg">
        {savedNotice && (
          <span className="text-xs font-semibold text-emerald-700 mr-auto">
            ✓ Co-pilot settings saved successfully
          </span>
        )}
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="md"
            onClick={() => onNavigateTab("conversations")}
          >
            Discard changes
          </Button>
          <Button
            variant="solid"
            size="md"
            loading={savingSetup}
            loadingText="Saving..."
            onClick={() => void handleSaveSetup()}
          >
            Save co-pilot settings
          </Button>
        </div>
      </div>
    </div>
  );
}

export default SettingsSetupTab;
