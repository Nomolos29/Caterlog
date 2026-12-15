"use client";

import React, { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { CheckIcon } from "../icons";
import { EmptyState } from "../utility/empty-state";
import type {
  OrderItem,
  ProductItem,
  ChatMessageItem,
  VendorNotificationItem,
} from "@/lib/types";

export const MAX_NOTIFICATION_SLOTS = 500;

export interface NotificationRecord {
  id: string;
  title: string;
  message: string;
  category:
    | "ANNOUNCEMENT"
    | "KYC"
    | "DISPUTES"
    | "SECURITY"
    | "ACCOUNT"
    | "ORDERS"
    | "PAYOUTS"
    | "INVENTORY"
    | "COPILOT"
    | "SYSTEM";
  timestamp: string;
  read: boolean;
  linkText?: string;
  targetView?: string;
  targetRef?: string;
}

interface NotificationsViewProps {
  orders?: OrderItem[];
  products?: ProductItem[];
  chatMessages?: ChatMessageItem[];
  dbNotifications?: VendorNotificationItem[];
  onSyncNotifications?: (input: {
    readKeys?: string[];
    dismissedKeys?: string[];
    markAllRead?: boolean;
  }) => Promise<boolean>;
  onNavigateToOrder?: (code: string) => void;
  onNavigateToPayments?: () => void;
  onNavigateToProducts?: () => void;
}

export function NotificationsView({
  orders = [],
  products = [],
  chatMessages = [],
  dbNotifications = [],
  onSyncNotifications,
  onNavigateToOrder,
  onNavigateToPayments,
  onNavigateToProducts,
}: NotificationsViewProps) {
  const [filter, setFilter] = useState<
    | "ALL"
    | "ANNOUNCEMENT"
    | "UNREAD"
    | "ORDERS"
    | "PAYOUTS"
    | "INVENTORY"
    | "SYSTEM"
  >("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [activeNotification, setActiveNotification] =
    useState<NotificationRecord | null>(null);

  // Track user reads & permanent deletions hydrated from DB
  const [readIds, setReadIds] = useState<Set<string>>(
    () =>
      new Set(
        dbNotifications.filter((n) => n.isRead).map((n) => n.notificationKey),
      ),
  );
  const [deletedIds, setDeletedIds] = useState<Set<string>>(
    () =>
      new Set(
        dbNotifications
          .filter((n) => n.isDismissed)
          .map((n) => n.notificationKey),
      ),
  );

  useEffect(() => {
    if (dbNotifications && dbNotifications.length > 0) {
      setReadIds((prev) => {
        const next = new Set(prev);
        for (const n of dbNotifications) {
          if (n.isRead) next.add(n.notificationKey);
        }
        return next;
      });
      setDeletedIds((prev) => {
        const next = new Set(prev);
        for (const n of dbNotifications) {
          if (n.isDismissed) next.add(n.notificationKey);
        }
        return next;
      });
    }
  }, [dbNotifications]);

  // Dynamically combine DB notifications + live derived notifications, capped at MAX_NOTIFICATION_SLOTS
  const allNotifications: NotificationRecord[] = useMemo(() => {
    const list: NotificationRecord[] = [];
    const seen = new Set<string>();

    // 0. Persisted DB notifications (subscription reminders, owner message alerts, bookings)
    for (const dn of dbNotifications) {
      if (dn.isDismissed || deletedIds.has(dn.notificationKey)) continue;
      if (seen.has(dn.notificationKey)) continue;
      seen.add(dn.notificationKey);
      list.push({
        id: dn.notificationKey,
        title: dn.title,
        message: dn.message,
        category: (dn.category as NotificationRecord["category"]) || "SYSTEM",
        timestamp: new Date(dn.createdAt).toLocaleString([], {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }),
        read: dn.isRead || readIds.has(dn.notificationKey),
        linkText: dn.linkText,
        targetView: dn.targetView,
        targetRef: dn.targetRef,
      });
    }

    // 1. Orders and Escrow settlements
    for (const o of orders) {
      const orderDate = new Date(o.paidAt || o.createdAt);
      const timeStr = orderDate.toLocaleString([], {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      const paidKey = `notif-paid-${o.shortCode}`;
      if (o.status === "PAID" && !seen.has(paidKey)) {
        seen.add(paidKey);
        list.push({
          id: paidKey,
          title: `Payment Verified: ${o.shortCode}`,
          message: `Monnify verified ₦${(o.amountPaidNaira || o.totalAmountNaira).toLocaleString()} transfer from ${o.customerName} (${o.customerPhone}). Escrow split allocated.`,
          category: "PAYOUTS",
          timestamp: timeStr,
          read: readIds.has(paidKey),
          linkText: "View Settlement",
          targetView: "payments",
          targetRef: o.shortCode,
        });
      }

      const ordKey = `notif-ord-${o.shortCode}`;
      if (!seen.has(ordKey)) {
        seen.add(ordKey);
        const itemsSummary =
          o.items && o.items.length > 0
            ? o.items
                .map(
                  (it) =>
                    `${it.quantity}× ${it.productName}${it.variantName ? ` (${it.variantName})` : ""}`,
                )
                .join(", ")
            : `${o.quantity}× ${o.productName}${o.variantName ? ` (${o.variantName})` : ""}`;

        list.push({
          id: ordKey,
          title: `Order Placed: ${o.shortCode}`,
          message: `${o.customerName} ordered ${itemsSummary} (${o.totalAmountFormatted}). Status: ${o.status}. Delivery to ${o.shippingZoneName || "Local Delivery"}.`,
          category: "ORDERS",
          timestamp: timeStr,
          read: readIds.has(ordKey) || o.status === "PAID",
          linkText: "Inspect Order",
          targetView: "orders",
          targetRef: o.shortCode,
        });
      }
    }

    // 2. Inventory / Low Stock Alerts
    for (const p of products) {
      if (p.variants && p.variants.length > 0) {
        for (const v of p.variants) {
          if (v.stock <= 5) {
            const notifId = `notif-stock-${v.sku}`;
            if (!seen.has(notifId)) {
              seen.add(notifId);
              list.push({
                id: notifId,
                title: `Low Stock: ${p.name} (${v.name})`,
                message: `Variant SKU ${v.sku} has only ${v.stock} unit${v.stock === 1 ? "" : "s"} left.`,
                category: "INVENTORY",
                timestamp: "Live Alert",
                read: readIds.has(notifId),
                linkText: "Update Stock",
                targetView: "products",
                targetRef: p.skuCode,
              });
            }
          }
        }
      } else if (p.availableStock <= 5) {
        const notifId = `notif-stock-${p.skuCode}`;
        if (!seen.has(notifId)) {
          seen.add(notifId);
          list.push({
            id: notifId,
            title: `Low Stock: ${p.name}`,
            message: `SKU ${p.skuCode} has only ${p.availableStock} unit${p.availableStock === 1 ? "" : "s"} left.`,
            category: "INVENTORY",
            timestamp: "Live Alert",
            read: readIds.has(notifId),
            linkText: "Update Stock",
            targetView: "products",
            targetRef: p.skuCode,
          });
        }
      }
    }

    // 3. Buyer WhatsApp Inquiries / Handoffs
    if (chatMessages && chatMessages.length > 0) {
      const recentBuyerMessages = chatMessages
        .filter((m) => m.sender === "BUYER")
        .slice(-5);
      for (const msg of recentBuyerMessages) {
        const notifId = `notif-chat-${msg.id}`;
        if (!seen.has(notifId)) {
          seen.add(notifId);
          const isAssist =
            /talk|human|owner|vendor|support|help|assistance|care|agent/i.test(
              msg.text,
            );
          list.push({
            id: notifId,
            title: isAssist
              ? `🔔 Customer Assistance: ${msg.fromPhone || "Buyer"}`
              : `WhatsApp Inquiry: ${msg.fromPhone || "Buyer"}`,
            message: `"${msg.text}"`,
            category: "COPILOT",
            timestamp: new Date(msg.timestamp).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            }),
            read: readIds.has(notifId),
            linkText: isAssist ? "Assist Customer" : "Open Chat",
            targetView: "orders",
          });
        }
      }
    }

    return list.filter((n) => !deletedIds.has(n.id));
  }, [orders, products, chatMessages, dbNotifications, readIds, deletedIds]);

  // Enforce hard slot limit so old piles must be deleted to free up slots
  const notifications = allNotifications.slice(0, MAX_NOTIFICATION_SLOTS);
  const overflowCount = Math.max(
    0,
    allNotifications.length - MAX_NOTIFICATION_SLOTS,
  );
  const slotsUsed = notifications.length;
  const slotPercent = Math.min(
    100,
    Math.round((slotsUsed / MAX_NOTIFICATION_SLOTS) * 100),
  );
  const isInboxFull = slotsUsed >= MAX_NOTIFICATION_SLOTS;

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleMarkAllRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadIds((prev) => new Set([...prev, ...allIds]));
    if (onSyncNotifications) {
      void onSyncNotifications({ readKeys: allIds, markAllRead: true });
    }
  };

  const handleMarkAsRead = (id: string) => {
    setReadIds((prev) => new Set([...prev, id]));
    if (onSyncNotifications) {
      void onSyncNotifications({ readKeys: [id] });
    }
  };

  const handleDeleteNotifications = (ids: string[]) => {
    if (ids.length === 0) return;
    setDeletedIds((prev) => new Set([...prev, ...ids]));
    setSelectedIds((prev) => {
      const next = new Set(prev);
      ids.forEach((id) => next.delete(id));
      return next;
    });
    if (activeNotification && ids.includes(activeNotification.id)) {
      setActiveNotification(null);
    }
    if (onSyncNotifications) {
      void onSyncNotifications({ dismissedKeys: ids });
    }
  };

  const handleClearAllRead = () => {
    const readList = notifications.filter((n) => n.read).map((n) => n.id);
    handleDeleteNotifications(readList);
  };

  const filteredNotifications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notifications.filter((n) => {
      if (filter === "UNREAD" && n.read) return false;
      if (filter === "ANNOUNCEMENT" && n.category !== "ANNOUNCEMENT")
        return false;
      if (
        filter === "ORDERS" &&
        n.category !== "ORDERS" &&
        n.category !== "COPILOT"
      )
        return false;
      if (filter === "PAYOUTS" && n.category !== "PAYOUTS") return false;
      if (filter === "INVENTORY" && n.category !== "INVENTORY") return false;
      if (
        filter === "SYSTEM" &&
        n.category !== "SYSTEM" &&
        n.category !== "KYC" &&
        n.category !== "DISPUTES" &&
        n.category !== "SECURITY" &&
        n.category !== "ACCOUNT"
      ) {
        return false;
      }
      if (
        q &&
        !n.title.toLowerCase().includes(q) &&
        !n.message.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [notifications, filter, searchQuery]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const allFilteredSelected =
    filteredNotifications.length > 0 &&
    filteredNotifications.every((n) => selectedIds.has(n.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredNotifications.map((n) => n.id)));
    }
  };

  const openNotificationDetail = (n: NotificationRecord) => {
    if (!n.read) handleMarkAsRead(n.id);
    setActiveNotification({ ...n, read: true });
  };

  const handleDeepLink = (n: NotificationRecord) => {
    handleMarkAsRead(n.id);
    setActiveNotification(null);
    if (n.targetView === "orders" && n.targetRef && onNavigateToOrder) {
      onNavigateToOrder(n.targetRef);
    } else if (n.targetView === "payments" && onNavigateToPayments) {
      onNavigateToPayments();
    } else if (n.targetView === "products" && onNavigateToProducts) {
      onNavigateToProducts();
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 uppercase tracking-wider">
              Alerts &amp; Activity
            </span>
            {unreadCount > 0 && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">
                {unreadCount} Unread
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900">
            Notifications &amp; Alerts
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Click any alert to view its full details, or delete old
            notifications to keep your inbox slots clear.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-white border border-gray-300 hover:bg-gray-50 text-gray-700 shadow-2xs transition-all cursor-pointer flex items-center gap-1.5"
            >
              <CheckIcon className="w-3.5 h-3.5 text-emerald-600" />
              <span>Mark All Read</span>
            </button>
          )}
          {notifications.some((n) => n.read) && (
            <button
              onClick={handleClearAllRead}
              className="text-xs font-semibold px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 transition-all cursor-pointer"
            >
              🗑️ Clear Read
            </button>
          )}
        </div>
      </div>

      {/* Notification Slot Capacity Meter */}
      <div
        className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          isInboxFull
            ? "bg-rose-50 border-rose-200"
            : slotPercent >= 75
              ? "bg-amber-50 border-amber-200"
              : "bg-white border-gray-200"
        }`}
      >
        <div className="space-y-1 flex-1">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className={isInboxFull ? "text-rose-900" : "text-gray-900"}>
              Inbox Slot Capacity: {slotsUsed} / {MAX_NOTIFICATION_SLOTS} slots
              used
            </span>
            <span className={isInboxFull ? "text-rose-700" : "text-gray-500"}>
              {slotPercent}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-gray-200/80 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                isInboxFull
                  ? "bg-rose-600"
                  : slotPercent >= 75
                    ? "bg-amber-500"
                    : "bg-emerald-600"
              }`}
              style={{ width: `${slotPercent}%` }}
            />
          </div>
          {isInboxFull && (
            <p className="text-[11px] font-semibold text-rose-800 pt-0.5">
              ⚠️ Your {MAX_NOTIFICATION_SLOTS}-slot notification inbox is full
              {overflowCount > 0
                ? ` (${overflowCount} older alert${overflowCount === 1 ? "" : "s"} hidden)`
                : ""}
              . Delete unnecessary notifications to free up slots.
            </p>
          )}
        </div>
      </div>

      {/* Search + Category Filter Tabs + Bulk Action Bar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex border-b border-gray-200 text-xs font-semibold gap-4 overflow-x-auto pb-0.5">
            {[
              { id: "ALL", label: `All (${notifications.length})` },
              {
                id: "ANNOUNCEMENT",
                label: `📢 Announcements (${notifications.filter((n) => n.category === "ANNOUNCEMENT").length})`,
              },
              { id: "UNREAD", label: `Unread (${unreadCount})` },
              { id: "ORDERS", label: "Orders & Chat" },
              { id: "PAYOUTS", label: "Settlements" },
              { id: "INVENTORY", label: "Inventory" },
              { id: "SYSTEM", label: "Admin & Security" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id as typeof filter)}
                className={`pb-2.5 border-b-2 whitespace-nowrap transition-all cursor-pointer ${
                  filter === tab.id
                    ? "border-emerald-600 text-emerald-700 font-bold"
                    : "border-transparent text-gray-500 hover:text-gray-900 hover:border-gray-300"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search alerts..."
            className="w-full sm:w-56 px-3.5 py-2 rounded-xl border border-gray-200 bg-white text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Bulk Action Bar */}
        {filteredNotifications.length > 0 && (
          <div className="flex items-center justify-between bg-slate-50 border border-slate-200/80 rounded-xl px-4 py-2 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={allFilteredSelected}
                onChange={toggleSelectAll}
                className="rounded text-emerald-600 cursor-pointer"
              />
              <span>
                {selectedIds.size > 0
                  ? `${selectedIds.size} selected`
                  : `Select all (${filteredNotifications.length})`}
              </span>
            </label>

            {selectedIds.size > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const ids = Array.from(selectedIds);
                    setReadIds((prev) => new Set([...prev, ...ids]));
                    if (onSyncNotifications)
                      void onSyncNotifications({ readKeys: ids });
                    setSelectedIds(new Set());
                  }}
                  className="px-3 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 font-bold text-slate-700 cursor-pointer"
                >
                  ✓ Mark Read
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleDeleteNotifications(Array.from(selectedIds))
                  }
                  className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                >
                  🗑️ Delete ({selectedIds.size})
                </button>
              </div>
            )}
          </div>
        )}

        {/* Notifications Feed */}
        {filteredNotifications.length === 0 ? (
          <EmptyState
            badge="Alerts & Live Activity"
            icon="🔔"
            title="No Notifications Found"
            description="Instant escrow payout confirmations, buyer inquiries, and low stock alerts will appear here in real time."
          />
        ) : (
          <div className="bg-white rounded-3xl border border-gray-100 shadow-2xs overflow-hidden divide-y divide-gray-100">
            {filteredNotifications.map((n) => {
              const isSelected = selectedIds.has(n.id);
              return (
                <div
                  key={n.id}
                  className={`p-4 sm:p-5 transition-colors flex items-start justify-between gap-3 ${
                    isSelected
                      ? "bg-emerald-50/50"
                      : !n.read
                        ? "bg-emerald-50/20 hover:bg-emerald-50/35"
                        : "hover:bg-gray-50/70"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(n.id)}
                      className="mt-2.5 rounded text-emerald-600 cursor-pointer shrink-0"
                    />

                    <button
                      type="button"
                      onClick={() => openNotificationDetail(n)}
                      className="flex items-start gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <div
                        className={`w-10 h-10 rounded-2xl flex items-center justify-center text-sm font-bold shrink-0 ${
                          n.category === "ANNOUNCEMENT"
                            ? "bg-indigo-100 text-indigo-700"
                            : n.category === "SECURITY" ||
                                n.category === "DISPUTES"
                              ? "bg-rose-100 text-rose-700"
                              : n.category === "KYC"
                                ? "bg-teal-100 text-teal-700"
                                : n.category === "PAYOUTS"
                                  ? "bg-purple-100 text-purple-700"
                                  : n.category === "ORDERS"
                                    ? "bg-blue-100 text-blue-700"
                                    : n.category === "INVENTORY"
                                      ? "bg-amber-100 text-amber-700"
                                      : n.category === "COPILOT"
                                        ? "bg-emerald-100 text-emerald-700"
                                        : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {n.category === "ANNOUNCEMENT"
                          ? "📢"
                          : n.category === "SECURITY"
                            ? "🛡️"
                            : n.category === "DISPUTES"
                              ? "⚖️"
                              : n.category === "KYC"
                                ? "✓"
                                : n.category === "PAYOUTS"
                                  ? "₦"
                                  : n.category === "ORDERS"
                                    ? "📦"
                                    : n.category === "INVENTORY"
                                      ? "📊"
                                      : n.category === "COPILOT"
                                        ? "💬"
                                        : "🔔"}
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-xs text-gray-900">
                            {n.title}
                          </span>
                          {!n.read && (
                            <span
                              className="w-2 h-2 rounded-full bg-emerald-500"
                              title="Unread"
                            />
                          )}
                          <span className="text-[10px] text-gray-400 font-medium">
                            {n.timestamp}
                          </span>
                        </div>
                        <p className="text-xs text-gray-600 leading-relaxed line-clamp-2">
                          {n.message}
                        </p>
                      </div>
                    </button>
                  </div>

                  {/* Row Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openNotificationDetail(n)}
                      className="text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 px-2.5 py-1 rounded-lg cursor-pointer"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteNotifications([n.id])}
                      className="text-gray-400 hover:text-rose-600 hover:bg-rose-50 px-2 py-1 rounded-lg cursor-pointer text-xs"
                      title="Delete notification"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Single Notification Detail Card Modal */}
      {activeNotification &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-md flex items-center justify-center p-4"
            onClick={() => setActiveNotification(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-gray-100 space-y-5"
            >
              <div className="flex items-start justify-between gap-3 border-b border-gray-100 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {activeNotification.category}
                    </span>
                    <span className="text-[11px] text-gray-400 font-medium">
                      {activeNotification.timestamp}
                    </span>
                  </div>
                  <h2 className="text-base font-black text-gray-900">
                    {activeNotification.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveNotification(null)}
                  className="text-gray-400 hover:text-gray-700 font-bold px-2 py-1 cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70 text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                {activeNotification.message}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    handleDeleteNotifications([activeNotification.id])
                  }
                  className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                >
                  🗑️ Delete Notification
                </button>

                <div className="flex items-center gap-2">
                  {activeNotification.linkText && (
                    <button
                      type="button"
                      onClick={() => handleDeepLink(activeNotification)}
                      className="px-4 py-2 rounded-xl bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white text-xs font-bold cursor-pointer"
                    >
                      {activeNotification.linkText} →
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveNotification(null)}
                    className="px-4 py-2 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 text-xs font-bold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
