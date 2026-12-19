"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAsyncMutation } from "@/hooks/use-async";
import type {
  ChatMessageItem,
  OrderItem,
  ProductItem,
  VendorNotificationItem,
} from "@/lib/types";
import {
  buildAllNotifications,
  filterNotifications,
  MAX_NOTIFICATION_SLOTS,
  type NotificationFilter,
  type NotificationRecord,
} from "@/lib/notifications/notifications-helpers";

interface UseNotificationsStateParams {
  orders: OrderItem[];
  products: ProductItem[];
  chatMessages: ChatMessageItem[];
  dbNotifications: VendorNotificationItem[];
  onSyncNotifications?: (input: {
    readKeys?: string[];
    dismissedKeys?: string[];
    markAllRead?: boolean;
  }) => Promise<boolean>;
  onNavigateToOrder?: (code: string) => void;
  onNavigateToPayments?: () => void;
  onNavigateToProducts?: () => void;
}

export function useNotificationsState({
  orders,
  products,
  chatMessages,
  dbNotifications,
  onSyncNotifications,
  onNavigateToOrder,
  onNavigateToPayments,
  onNavigateToProducts,
}: UseNotificationsStateParams) {
  const [filter, setFilter] = useState<NotificationFilter>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [activeNotification, setActiveNotification] =
    useState<NotificationRecord | null>(null);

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

  const onSyncRef = useRef(onSyncNotifications);
  onSyncRef.current = onSyncNotifications;

  const syncMutation = useAsyncMutation(
    async (input: {
      readKeys?: string[];
      dismissedKeys?: string[];
      markAllRead?: boolean;
    }) => {
      if (!onSyncRef.current) return true;
      return onSyncRef.current(input);
    },
    { preventConcurrent: false, notifyOnError: false },
  );

  const allNotifications = useMemo(
    () =>
      buildAllNotifications({
        orders,
        products,
        chatMessages,
        dbNotifications,
        readIds,
        deletedIds,
      }),
    [orders, products, chatMessages, dbNotifications, readIds, deletedIds],
  );

  const notifications = useMemo(
    () => allNotifications.slice(0, MAX_NOTIFICATION_SLOTS),
    [allNotifications],
  );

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
  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications],
  );
  const hasReadNotifications = useMemo(
    () => notifications.some((n) => n.read),
    [notifications],
  );
  const announcementCount = useMemo(
    () => notifications.filter((n) => n.category === "ANNOUNCEMENT").length,
    [notifications],
  );

  const filteredNotifications = useMemo(
    () => filterNotifications(notifications, filter, searchQuery),
    [notifications, filter, searchQuery],
  );

  const handleMarkAllRead = useCallback(() => {
    const allIds = notifications.map((n) => n.id);
    setReadIds((prev) => new Set([...prev, ...allIds]));
    void syncMutation.run({ readKeys: allIds, markAllRead: true });
  }, [notifications, syncMutation]);

  const handleMarkAsRead = useCallback(
    (id: string) => {
      setReadIds((prev) => new Set([...prev, id]));
      void syncMutation.run({ readKeys: [id] });
    },
    [syncMutation],
  );

  const handleMarkSelectedRead = useCallback(() => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setReadIds((prev) => new Set([...prev, ...ids]));
    void syncMutation.run({ readKeys: ids });
    setSelectedIds(new Set());
  }, [selectedIds, syncMutation]);

  const handleDeleteNotifications = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      setDeletedIds((prev) => new Set([...prev, ...ids]));
      setSelectedIds((prev) => {
        const next = new Set(prev);
        ids.forEach((id) => next.delete(id));
        return next;
      });
      setActiveNotification((curr) =>
        curr && ids.includes(curr.id) ? null : curr,
      );
      void syncMutation.run({ dismissedKeys: ids });
    },
    [syncMutation],
  );

  const handleClearAllRead = useCallback(() => {
    const readList = notifications.filter((n) => n.read).map((n) => n.id);
    handleDeleteNotifications(readList);
  }, [notifications, handleDeleteNotifications]);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const allFilteredSelected =
    filteredNotifications.length > 0 &&
    filteredNotifications.every((n) => selectedIds.has(n.id));

  const toggleSelectAll = useCallback(() => {
    if (allFilteredSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredNotifications.map((n) => n.id)));
    }
  }, [allFilteredSelected, filteredNotifications]);

  const openNotificationDetail = useCallback(
    (n: NotificationRecord) => {
      if (!n.read) handleMarkAsRead(n.id);
      setActiveNotification({ ...n, read: true });
    },
    [handleMarkAsRead],
  );

  const handleDeepLink = useCallback(
    (n: NotificationRecord) => {
      handleMarkAsRead(n.id);
      setActiveNotification(null);
      if (n.targetView === "orders" && n.targetRef && onNavigateToOrder) {
        onNavigateToOrder(n.targetRef);
      } else if (n.targetView === "payments" && onNavigateToPayments) {
        onNavigateToPayments();
      } else if (n.targetView === "products" && onNavigateToProducts) {
        onNavigateToProducts();
      }
    },
    [
      handleMarkAsRead,
      onNavigateToOrder,
      onNavigateToPayments,
      onNavigateToProducts,
    ],
  );

  return {
    filter,
    setFilter,
    searchQuery,
    setSearchQuery,
    selectedIds,
    activeNotification,
    setActiveNotification,
    notifications,
    filteredNotifications,
    overflowCount,
    slotsUsed,
    slotPercent,
    isInboxFull,
    unreadCount,
    hasReadNotifications,
    announcementCount,
    allFilteredSelected,
    handleMarkAllRead,
    handleMarkSelectedRead,
    handleDeleteNotifications,
    handleClearAllRead,
    toggleSelect,
    toggleSelectAll,
    openNotificationDetail,
    handleDeepLink,
  };
}
