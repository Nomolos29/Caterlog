"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { useDashboardBootstrap } from "@/hooks/use-dashboard-bootstrap";
import { useTeamAndSecurity } from "@/hooks/use-team-and-security";
import type { VendorFeatureFlags, VendorProfile, VendorState } from "@/lib/types";
import { Button, StatusBadge } from "../../../utility";
import { notify } from "../../../utility/feedback-provider";
import { useSecurityModals } from "../../../utility/security-modals-provider";
import type { FeatureConfirmModalState } from "../types";

const FeatureFlagConfirmModal = dynamic(
  () => import("../../../modals/settings/feature-flag-confirm-modal"),
  { ssr: false },
);

export interface SettingsFeaturesTabProps {
  vendor: VendorProfile;
  isVendor: boolean;
  onStateChange?: (state: VendorState) => void;
}

export function SettingsFeaturesTab({
  vendor,
  isVendor,
  onStateChange,
}: SettingsFeaturesTabProps) {
  const { refreshState } = useDashboardBootstrap({
    onStateLoaded: (s) => onStateChange?.(s),
  });
  const { getSecurityPinStatus, updateFeatureFlags } = useTeamAndSecurity({
    onStateChange,
    notifyOnError: false,
    onError: (err, action) => {
      if (action === "updateFeatureFlags") {
        const msg =
          err.message || "Could not verify and save feature setting to database.";
        setFeatureConfirmError(msg);
        notify.error(msg);
      }
    },
  });

  const [pinStatus, setPinStatus] = useState<{
    hasPin: boolean;
    pinEnabled: boolean;
    pinSetAt: string | null;
    totpEnabled: boolean;
    emailMasked: string;
  }>({
    hasPin: false,
    pinEnabled: false,
    pinSetAt: null,
    totpEnabled: Boolean(vendor.totpEnabled),
    emailMasked: "",
  });
  const { openPinModal, openGoogleAuthModal } = useSecurityModals();

  const refreshPinStatus = () => {
    void getSecurityPinStatus().then((st) => {
      if (st) setPinStatus(st);
    });
  };

  useEffect(() => {
    refreshPinStatus();
  }, [vendor.id, vendor.totpEnabled]);

  const [featureFlags, setFeatureFlags] = useState<VendorFeatureFlags>(() => ({
    webCheckoutEnabled: vendor.featureFlags?.webCheckoutEnabled ?? true,
    guestCheckoutEnabled: vendor.featureFlags?.guestCheckoutEnabled ?? true,
    liveStockCountdownEnabled:
      vendor.featureFlags?.liveStockCountdownEnabled ?? true,
    vacationModeEnabled: vendor.featureFlags?.vacationModeEnabled ?? false,
    whatsappCopilotEnabled:
      vendor.featureFlags?.whatsappCopilotEnabled ??
      vendor.copilotMode !== "MANUAL",
    instagramDmCopilotEnabled:
      vendor.featureFlags?.instagramDmCopilotEnabled ?? true,
    facebookMessengerCopilotEnabled:
      vendor.featureFlags?.facebookMessengerCopilotEnabled ?? true,
    autoHoldStockOnChatCheckout:
      vendor.featureFlags?.autoHoldStockOnChatCheckout ?? true,
    marketBoostDiscoveryEnabled:
      vendor.featureFlags?.marketBoostDiscoveryEnabled ?? true,
    autoApproveResellerMirrors:
      vendor.featureFlags?.autoApproveResellerMirrors ?? true,
    interstateMirroringEnabled:
      vendor.featureFlags?.interstateMirroringEnabled ?? false,
    requirePasskeyForWithdrawals:
      vendor.featureFlags?.requirePasskeyForWithdrawals ?? false,
    requireSmsOtpOnNewDevice:
      vendor.featureFlags?.requireSmsOtpOnNewDevice ?? false,
  }));
  const [featureConfirmModal, setFeatureConfirmModal] =
    useState<FeatureConfirmModalState | null>(null);
  const [featureConfirmError, setFeatureConfirmError] = useState<string | null>(
    null,
  );
  const [featureToast, setFeatureToast] = useState<string | null>(null);
  const [savingFeatureKey, setSavingFeatureKey] = useState<string | null>(null);

  useEffect(() => {
    if (vendor.featureFlags) {
      setFeatureFlags((prev) => ({
        ...prev,
        ...vendor.featureFlags,
      }));
    }
  }, [vendor.featureFlags]);

  const applyFeatureToggle = async (
    key: keyof VendorFeatureFlags,
    nextValue: boolean,
    securityPin?: string,
  ) => {
    setSavingFeatureKey(key);
    setFeatureConfirmError(null);
    try {
      const payload: Partial<VendorFeatureFlags> & { securityPin?: string } = {
        [key]: nextValue,
      };
      if (securityPin) {
        payload.securityPin = securityPin;
      }
      const res = await updateFeatureFlags(payload);
      if (res) {
        setFeatureFlags(
          res.featureFlags ?? { ...featureFlags, [key]: nextValue },
        );
        setFeatureConfirmModal(null);
        setFeatureConfirmError(null);
        setFeatureToast(`✓ Feature "${key}" verified & synced with PostgreSQL`);
        setTimeout(() => setFeatureToast(null), 3000);
      }
    } finally {
      setSavingFeatureKey(null);
    }
  };

  const featureGroups: Array<{
    groupTitle: string;
    groupDesc: string;
    icon: string;
    items: Array<{
      key: keyof VendorFeatureFlags;
      label: string;
      desc: string;
      badge?: string;
      confirmOnDisable?: boolean;
      confirmOnEnable?: boolean;
      requiresPasskey?: boolean;
      impactText: string;
    }>;
  }> = [
    {
      groupTitle: "Storefront & Web Checkout Controls",
      groupDesc:
        "Manage how buyers browse and pay on your standalone web storefront and brand website.",
      icon: "🛍️",
      items: [
        {
          key: "webCheckoutEnabled",
          label: "Standard Web Checkout (Monnify Escrow / Card / Bank Transfer)",
          desc: "Allows customers to complete checkout directly on your website with instant virtual NUBAN generation and automatic database sync.",
          badge: "Core Storefront",
          confirmOnDisable: true,
          impactText:
            "Turning off Standard Web Checkout will temporarily prevent customers from placing new orders on your web storefront until re-enabled.",
        },
        {
          key: "guestCheckoutEnabled",
          label: "Frictionless Guest Checkout",
          desc: "Let shoppers buy without creating a password—automatically upserting their profile into your PostgreSQL Customers CRM.",
          impactText: "Updates guest checkout behavior across your live storefront.",
        },
        {
          key: "liveStockCountdownEnabled",
          label: "Real-Time Stock & Reservation Badges",
          desc: "Show live remaining unit counts on product cards so shoppers see real-time inventory availability.",
          impactText: "Toggles live inventory badges on your storefront product cards.",
        },
        {
          key: "vacationModeEnabled",
          label: "Storefront Vacation / Maintenance Mode",
          desc: "Temporarily pause new order intake on your storefront while keeping your catalog visible in browse-only mode.",
          badge: "Confirmation Required",
          confirmOnEnable: true,
          impactText:
            "Enabling Vacation Mode pauses new customer checkouts on your website and notifies WhatsApp/Instagram shoppers that fulfillment is paused.",
        },
      ],
    },
    {
      groupTitle: "AI Sales Co-Pilot & Omnichannel Automation",
      groupDesc:
        "Control automated DM replies, inventory holds, and order capture across WhatsApp, Instagram, and Facebook.",
      icon: "🤖",
      items: [
        {
          key: "whatsappCopilotEnabled",
          label: "WhatsApp Business AI Sales Co-Pilot",
          desc: "Automatically replies to product inquiries, checks stock, and issues payment accounts on WhatsApp.",
          confirmOnDisable: true,
          impactText:
            "Disabling WhatsApp AI Co-Pilot switches your WhatsApp channel to Manual Mode—all customer chats will wait for your human reply.",
        },
        {
          key: "instagramDmCopilotEnabled",
          label: "Instagram DM & Story Reply Automation",
          desc: "Captures orders from Instagram DMs and tagged product inquiries automatically.",
          impactText: "Updates Instagram Direct automation status in PostgreSQL.",
        },
        {
          key: "facebookMessengerCopilotEnabled",
          label: "Facebook Page Messenger Co-Pilot",
          desc: "Handles Click-to-Messenger ads and Facebook Shop inquiries 24/7.",
          impactText: "Updates Facebook Page Messenger automation status.",
        },
        {
          key: "autoHoldStockOnChatCheckout",
          label: "Auto-Hold Inventory During Chat Checkout",
          desc: "Reserves stock for the configured hold window as soon as a buyer receives a virtual account number.",
          impactText: "Changes stock reservation hold behavior for chat orders.",
        },
      ],
    },
    ...(isVendor
      ? [
          {
            groupTitle: "B2B Wholesale & Market Boost Controls",
            groupDesc:
              "Included in your vendor tier. Control how resellers and dropshippers discover and mirror your catalog.",
            icon: "🚀",
            items: [
              {
                key: "marketBoostDiscoveryEnabled" as keyof VendorFeatureFlags,
                label: "Market Boost Supplier Directory Visibility",
                desc: "Makes your wholesale profile and selected visible products discoverable to verified resellers.",
                badge: "Included in Tier",
                confirmOnDisable: true,
                impactText:
                  "Pausing Market Boost Discovery hides your profile from new resellers in the Wholesale Directory (existing connected resellers remain linked).",
              },
              {
                key: "autoApproveResellerMirrors" as keyof VendorFeatureFlags,
                label: "Auto-Approve Verified Reseller Mirror Requests",
                desc: "Allow verified resellers in your covered states/LGAs to mirror your visible products immediately.",
                impactText: "Updates reseller mirror approval rules.",
              },
              {
                key: "interstateMirroringEnabled" as keyof VendorFeatureFlags,
                label: "Allow Interstate Reseller Mirroring",
                desc: "Let resellers outside your base state mirror and sell your wholesale inventory.",
                confirmOnEnable: true,
                impactText:
                  "Enabling Interstate Mirroring allows resellers outside your base state to mirror your catalog and route interstate orders to your dispatch desk.",
              },
            ],
          },
        ]
      : []),
    {
      groupTitle: "Account Security & Step-Up Guardrails",
      groupDesc:
        "Protect payouts, bank modifications, and new device sign-ins with your 6-digit passkey and SMS OTP.",
      icon: "🔒",
      items: [
        {
          key: "requirePasskeyForWithdrawals",
          label: "Require 6-Digit Security Passkey for Withdrawals & Bank Edits",
          desc: "Enforces your 6-digit passkey modal before any payout withdrawal or settlement bank modification.",
          badge: "Security Guard",
          confirmOnDisable: true,
          requiresPasskey: true,
          impactText:
            "Disabling the 6-digit passkey requirement lowers financial step-up protection on wallet withdrawals.",
        },
        {
          key: "requireSmsOtpOnNewDevice",
          label: "Require Phone SMS / Authenticator OTP on New Device Login",
          desc: "Sends a 6-digit carrier SMS / Authenticator code (never WhatsApp) when signing in from an unrecognized device.",
          confirmOnDisable: true,
          impactText:
            "Updates 2FA SMS verification enforcement on new browser sessions.",
        },
      ],
    },
  ];

  return (
    <div className="space-y-6">
      {featureToast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
          <span>{featureToast}</span>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => setFeatureToast(null)}
            className="text-emerald-700"
          >
            ✕
          </Button>
        </div>
      )}

      <div className="space-y-6">
        {featureGroups.map((group) => (
          <div
            key={group.groupTitle}
            className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4"
          >
            <div className="border-b border-gray-100 pb-3 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-base shrink-0">
                {group.icon}
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">
                  {group.groupTitle}
                </h3>
                <p className="text-[11px] text-gray-500 mt-0.5">
                  {group.groupDesc}
                </p>
              </div>
            </div>

            <div className="divide-y divide-gray-100">
              {group.items.map((item) => {
                const isOn = Boolean(featureFlags[item.key]);
                const isSaving = savingFeatureKey === item.key;

                const handleToggleClick = () => {
                  const nextVal = !isOn;
                  const needsModal =
                    (item.confirmOnDisable && !nextVal) ||
                    (item.confirmOnEnable && nextVal) ||
                    item.requiresPasskey;

                  if (needsModal) {
                    setFeatureConfirmModal({
                      key: item.key,
                      nextValue: nextVal,
                      title: `${nextVal ? "Enable" : "Disable"} ${item.label}?`,
                      description: item.desc,
                      impact: item.impactText,
                      requiresPasskey: item.requiresPasskey,
                    });
                  } else {
                    void applyFeatureToggle(item.key, nextVal);
                  }
                };

                return (
                  <div
                    key={item.key}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1 max-w-2xl">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-gray-900">
                          {item.label}
                        </span>
                        {item.badge && (
                          <StatusBadge label={item.badge} tone="emerald" />
                        )}
                        <StatusBadge
                          label={isOn ? "Active" : "Off"}
                          tone={isOn ? "success" : "neutral"}
                        />
                      </div>
                      <p className="text-[11px] text-gray-500 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={handleToggleClick}
                        aria-label={`Toggle ${item.label}`}
                        className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
                          isOn ? "bg-[#0d5c3a]" : "bg-gray-300"
                        }`}
                      >
                        <div
                          className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                            isOn ? "translate-x-6" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* 6-Digit Security PIN Lifecycle Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center text-lg shrink-0">
              🔢
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-gray-900">
                  6-Digit Standby &amp; Security PIN
                </h3>
                <StatusBadge
                  label={
                    pinStatus.pinEnabled
                      ? "✓ Active & Protecting Session"
                      : pinStatus.hasPin
                        ? "Paused (Deactivated)"
                        : "Not Created Yet"
                  }
                  tone={
                    pinStatus.pinEnabled
                      ? "success"
                      : pinStatus.hasPin
                        ? "warning"
                        : "neutral"
                  }
                />
              </div>
              <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">
                Protects your dashboard during 15-minute inactivity standby lock
                and sensitive payout actions. Resetting a forgotten PIN always
                requires a secondary channel (Email OTP or Google Authenticator).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!pinStatus.hasPin ? (
              <Button
                variant="solid"
                size="md"
                onClick={() =>
                  openPinModal({
                    initialMode: "CREATE",
                    hasPin: pinStatus.hasPin,
                    totpEnabled: Boolean(pinStatus.totpEnabled || vendor.totpEnabled),
                    emailMasked: pinStatus.emailMasked,
                    onSuccess: (res) => {
                      refreshPinStatus();
                      const msgMap: Record<string, string> = {
                        created: "6-Digit Security PIN created and activated!",
                        activated: "6-Digit Security PIN reactivated!",
                        deactivated: "6-Digit Security PIN deactivated.",
                        changed: "6-Digit Security PIN updated successfully.",
                        reset: "6-Digit Security PIN reset and activated!",
                      };
                      notify.success(msgMap[res.action] || "Security PIN updated.");
                    },
                  })
                }
              >
                Create 6-Digit PIN →
              </Button>
            ) : pinStatus.pinEnabled ? (
              <>
                <Button
                  variant="default"
                  size="sm"
                onClick={() =>
                  openPinModal({
                    initialMode: "CHANGE",
                    hasPin: pinStatus.hasPin,
                    totpEnabled: Boolean(pinStatus.totpEnabled || vendor.totpEnabled),
                    emailMasked: pinStatus.emailMasked,
                    onSuccess: (res) => {
                      refreshPinStatus();
                      const msgMap: Record<string, string> = {
                        created: "6-Digit Security PIN created and activated!",
                        activated: "6-Digit Security PIN reactivated!",
                        deactivated: "6-Digit Security PIN deactivated.",
                        changed: "6-Digit Security PIN updated successfully.",
                        reset: "6-Digit Security PIN reset and activated!",
                      };
                      notify.success(msgMap[res.action] || "Security PIN updated.");
                    },
                  })
                }
                >
                  Change PIN
                </Button>
                <Button
                  variant="highlight"
                  size="sm"
                onClick={() =>
                  openPinModal({
                    initialMode: "FORGOT_VERIFY",
                    hasPin: pinStatus.hasPin,
                    totpEnabled: Boolean(pinStatus.totpEnabled || vendor.totpEnabled),
                    emailMasked: pinStatus.emailMasked,
                    onSuccess: (res) => {
                      refreshPinStatus();
                      const msgMap: Record<string, string> = {
                        created: "6-Digit Security PIN created and activated!",
                        activated: "6-Digit Security PIN reactivated!",
                        deactivated: "6-Digit Security PIN deactivated.",
                        changed: "6-Digit Security PIN updated successfully.",
                        reset: "6-Digit Security PIN reset and activated!",
                      };
                      notify.success(msgMap[res.action] || "Security PIN updated.");
                    },
                  })
                }
                >
                  Reset via OTP / Auth
                </Button>
                <Button
                  variant="danger-outline"
                  size="sm"
                onClick={() =>
                  openPinModal({
                    initialMode: "DEACTIVATE",
                    hasPin: pinStatus.hasPin,
                    totpEnabled: Boolean(pinStatus.totpEnabled || vendor.totpEnabled),
                    emailMasked: pinStatus.emailMasked,
                    onSuccess: (res) => {
                      refreshPinStatus();
                      const msgMap: Record<string, string> = {
                        created: "6-Digit Security PIN created and activated!",
                        activated: "6-Digit Security PIN reactivated!",
                        deactivated: "6-Digit Security PIN deactivated.",
                        changed: "6-Digit Security PIN updated successfully.",
                        reset: "6-Digit Security PIN reset and activated!",
                      };
                      notify.success(msgMap[res.action] || "Security PIN updated.");
                    },
                  })
                }
                >
                  Deactivate PIN
                </Button>
              </>
            ) : (
              <>
                <Button
                  variant="solid"
                  size="md"
                onClick={() =>
                  openPinModal({
                    initialMode: "ACTIVATE",
                    hasPin: pinStatus.hasPin,
                    totpEnabled: Boolean(pinStatus.totpEnabled || vendor.totpEnabled),
                    emailMasked: pinStatus.emailMasked,
                    onSuccess: (res) => {
                      refreshPinStatus();
                      const msgMap: Record<string, string> = {
                        created: "6-Digit Security PIN created and activated!",
                        activated: "6-Digit Security PIN reactivated!",
                        deactivated: "6-Digit Security PIN deactivated.",
                        changed: "6-Digit Security PIN updated successfully.",
                        reset: "6-Digit Security PIN reset and activated!",
                      };
                      notify.success(msgMap[res.action] || "Security PIN updated.");
                    },
                  })
                }
                >
                  Activate PIN →
                </Button>
                <Button
                  variant="highlight"
                  size="sm"
                onClick={() =>
                  openPinModal({
                    initialMode: "FORGOT_VERIFY",
                    hasPin: pinStatus.hasPin,
                    totpEnabled: Boolean(pinStatus.totpEnabled || vendor.totpEnabled),
                    emailMasked: pinStatus.emailMasked,
                    onSuccess: (res) => {
                      refreshPinStatus();
                      const msgMap: Record<string, string> = {
                        created: "6-Digit Security PIN created and activated!",
                        activated: "6-Digit Security PIN reactivated!",
                        deactivated: "6-Digit Security PIN deactivated.",
                        changed: "6-Digit Security PIN updated successfully.",
                        reset: "6-Digit Security PIN reset and activated!",
                      };
                      notify.success(msgMap[res.action] || "Security PIN updated.");
                    },
                  })
                }
                >
                  Forgot PIN? Reset
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Google Authenticator Linking Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center text-lg shrink-0">
            🔐
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-gray-900">
                Google Authenticator App (RFC 6238 TOTP)
              </h3>
              <StatusBadge
                label={vendor.totpEnabled ? "✓ Linked & Active" : "Ready to Link"}
                tone={vendor.totpEnabled ? "success" : "warning"}
              />
            </div>
            <p className="text-[11px] text-gray-500 mt-0.5">
              Link Google Authenticator or Authy via QR code / Base32 setup key
              for 30-second offline 6-digit security codes.
            </p>
          </div>
        </div>

        <Button
          variant="solid"
          size="md"
          onClick={() =>
            openGoogleAuthModal({
              email: vendor.email || `${vendor.slug}@caterlog.store`,
              businessName: vendor.businessName,
              purpose: "SETTINGS",
              onVerified: () => {
                refreshPinStatus();
                void refreshState();
              },
            })
          }
          className="shrink-0"
        >
          {vendor.totpEnabled
            ? "Manage / Re-Link Authenticator →"
            : "Link Google Authenticator →"}
        </Button>
      </div>


      {featureConfirmModal && (
        <FeatureFlagConfirmModal
          modal={featureConfirmModal}
          saving={Boolean(savingFeatureKey)}
          error={featureConfirmError}
          onClose={() => {
            setFeatureConfirmModal(null);
            setFeatureConfirmError(null);
          }}
          onConfirm={(key, nextVal, pin) =>
            applyFeatureToggle(key, nextVal, pin)
          }
        />
      )}

    </div>
  );
}

export default SettingsFeaturesTab;
