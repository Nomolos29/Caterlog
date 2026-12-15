"use client";

import React, { useEffect, useState } from "react";
import type { VendorProfile } from "@/lib/types";
import { StatusBadge } from "../../../utility";

export interface SettingsNotificationsTabProps {
  vendor: VendorProfile;
}

export function SettingsNotificationsTab({
  vendor,
}: SettingsNotificationsTabProps) {
  const [inAppNotifications, setInAppNotifications] = useState(true);
  const [waNotifications, setWaNotifications] = useState(true);
  const [emailDigest, setEmailDigest] = useState(true);
  const [soundAlerts, setSoundAlerts] = useState(false);
  const [notifTypes, setNotifTypes] = useState({
    orders: true,
    payouts: true,
    inventory: true,
    customerMessages: true,
    supplierBookings: true,
    securityBilling: true,
  });
  const [notifSavedToast, setNotifSavedToast] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = localStorage.getItem("caterlog_notif_prefs");
      if (raw) {
        const parsed = JSON.parse(raw) as {
          channels?: {
            inApp?: boolean;
            wa?: boolean;
            email?: boolean;
            sound?: boolean;
          };
          types?: Partial<typeof notifTypes>;
        };
        if (parsed.channels) {
          if (typeof parsed.channels.inApp === "boolean")
            setInAppNotifications(parsed.channels.inApp);
          if (typeof parsed.channels.wa === "boolean")
            setWaNotifications(parsed.channels.wa);
          if (typeof parsed.channels.email === "boolean")
            setEmailDigest(parsed.channels.email);
          if (typeof parsed.channels.sound === "boolean")
            setSoundAlerts(parsed.channels.sound);
        }
        if (parsed.types) {
          setNotifTypes((prev) => ({ ...prev, ...parsed.types }));
        }
      }
    } catch {
      // Ignore malformed stored prefs
    }
  }, []);

  const persistNotifPrefs = (
    nextChannels: {
      inApp: boolean;
      wa: boolean;
      email: boolean;
      sound: boolean;
    },
    nextTypes: typeof notifTypes,
  ) => {
    if (typeof window !== "undefined") {
      localStorage.setItem(
        "caterlog_notif_prefs",
        JSON.stringify({ channels: nextChannels, types: nextTypes }),
      );
    }
    setNotifSavedToast(true);
    setTimeout(() => setNotifSavedToast(false), 2000);
  };

  const activeChannelCount = [
    inAppNotifications,
    waNotifications,
    emailDigest,
    soundAlerts,
  ].filter(Boolean).length;
  const activeTypeCount = Object.values(notifTypes).filter(Boolean).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge
          label={`${activeChannelCount} / 4 Channels Active`}
          tone="emerald"
        />
        <StatusBadge
          label={`${activeTypeCount} / 6 Types Active`}
          tone="neutral"
        />
      </div>

      {notifSavedToast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl">
          ✓ Notification preferences saved
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-5 text-xs">
        <div className="border-b border-gray-100 pb-3">
          <h2 className="text-sm font-extrabold text-gray-900">
            1. Notification Channels ({activeChannelCount} enabled)
          </h2>
          <p className="text-[11px] text-gray-500 mt-0.5">
            Select how many channels should alert you when store events occur.
          </p>
        </div>

        {[
          {
            key: "inApp" as const,
            title: "In-App Dashboard Inbox (30-slot limit)",
            desc: "Displays alerts inside your Notifications center with single-item detail cards and bulk deletion.",
            checked: inAppNotifications,
            onChange: (val: boolean) => {
              setInAppNotifications(val);
              persistNotifPrefs(
                {
                  inApp: val,
                  wa: waNotifications,
                  email: emailDigest,
                  sound: soundAlerts,
                },
                notifTypes,
              );
            },
          },
          {
            key: "wa" as const,
            title: "WhatsApp Instant Alerts",
            desc: `Receive instant WhatsApp alerts on ${vendor.whatsappPhone || "your store WhatsApp line"} for paid orders and customer messages.`,
            checked: waNotifications,
            onChange: (val: boolean) => {
              setWaNotifications(val);
              persistNotifPrefs(
                {
                  inApp: inAppNotifications,
                  wa: val,
                  email: emailDigest,
                  sound: soundAlerts,
                },
                notifTypes,
              );
            },
          },
          {
            key: "email" as const,
            title: "Email Alerts & Daily Financial Digest",
            desc: "Receive payment confirmations, security alerts, and a daily settlement summary by email.",
            checked: emailDigest,
            onChange: (val: boolean) => {
              setEmailDigest(val);
              persistNotifPrefs(
                {
                  inApp: inAppNotifications,
                  wa: waNotifications,
                  email: val,
                  sound: soundAlerts,
                },
                notifTypes,
              );
            },
          },
          {
            key: "sound" as const,
            title: "Dashboard Sound Chime",
            desc: "Play a subtle audio chime when new customer messages or paid orders arrive while the tab is open.",
            checked: soundAlerts,
            onChange: (val: boolean) => {
              setSoundAlerts(val);
              persistNotifPrefs(
                {
                  inApp: inAppNotifications,
                  wa: waNotifications,
                  email: emailDigest,
                  sound: val,
                },
                notifTypes,
              );
            },
          },
        ].map((ch, idx) => (
          <div
            key={ch.key}
            className={`flex items-start justify-between gap-4 ${idx > 0 ? "border-t border-gray-100 pt-4" : ""}`}
          >
            <div>
              <div className="font-bold text-gray-900">{ch.title}</div>
              <div className="text-[11px] text-gray-500 mt-0.5">{ch.desc}</div>
            </div>
            <input
              type="checkbox"
              checked={ch.checked}
              onChange={(e) => ch.onChange(e.target.checked)}
              className="rounded text-emerald-600 cursor-pointer mt-0.5"
            />
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-5 text-xs">
        <div className="border-b border-gray-100 pb-3">
          <h2 className="text-sm font-extrabold text-gray-900">
            2. Notification Types ({activeTypeCount} enabled)
          </h2>
          <p className="text-[11px] text-gray-500 mt-0.5">
            Choose which categories of alerts are delivered across your enabled
            channels.
          </p>
        </div>

        {(
          [
            {
              key: "orders",
              title: "New Orders & Checkout Activity",
              desc: "Alerts when a customer places an order, reserves stock, or completes checkout.",
            },
            {
              key: "payouts",
              title: "Payouts & Monnify Split Settlements",
              desc: "Alerts when transfers are verified and net revenue is credited to your wallet.",
            },
            {
              key: "inventory",
              title: "Low Stock & Sold-Out Alerts",
              desc: "Alerts when any product or color/size variant drops to 5 units or fewer.",
            },
            {
              key: "customerMessages",
              title: "Customer Messages & Assistance",
              desc: "Alerts when a customer sends a WhatsApp message or requests direct owner help.",
            },
            {
              key: "supplierBookings",
              title: "Supplier Catalog & Advance Bookings",
              desc: "Alerts when wholesale bookings are confirmed or mirrored supplier stock changes.",
            },
            {
              key: "securityBilling",
              title: "Security, Login & Subscription Reminders",
              desc: "1-week, 3-day, and 1-day renewal reminders plus bank-change security alerts.",
            },
          ] as const
        ).map((item, idx) => (
          <div
            key={item.key}
            className={`flex items-start justify-between gap-4 ${idx > 0 ? "border-t border-gray-100 pt-4" : ""}`}
          >
            <div>
              <div className="font-bold text-gray-900">{item.title}</div>
              <div className="text-[11px] text-gray-500 mt-0.5">{item.desc}</div>
            </div>
            <input
              type="checkbox"
              checked={notifTypes[item.key]}
              onChange={(e) => {
                const next = { ...notifTypes, [item.key]: e.target.checked };
                setNotifTypes(next);
                persistNotifPrefs(
                  {
                    inApp: inAppNotifications,
                    wa: waNotifications,
                    email: emailDigest,
                    sound: soundAlerts,
                  },
                  next,
                );
              }}
              className="rounded text-emerald-600 cursor-pointer mt-0.5"
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default SettingsNotificationsTab;
