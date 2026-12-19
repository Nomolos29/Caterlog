"use client";

import dynamic from "next/dynamic";
import { CheckIcon } from "@/components/icons";
import { Button, StatusBadge } from "@/components/utility";
import { useNotificationsState } from "@/hooks/use-notifications-state";
import {
  MAX_NOTIFICATION_SLOTS,
  type NotificationRecord,
  type NotificationsViewProps,
} from "@/lib/notifications/notifications-helpers";

export { MAX_NOTIFICATION_SLOTS };
export type { NotificationRecord };

const NotificationsFeedList = dynamic(
  () =>
    import("@/components/ui/notifications/notifications-feed-list").then(
      (m) => m.NotificationsFeedList,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 rounded-3xl border border-gray-100 bg-white animate-pulse" />
    ),
  },
);

const NotificationDetailModal = dynamic(
  () =>
    import("@/components/modals/notifications/notification-detail-modal").then(
      (m) => m.NotificationDetailModal,
    ),
  { ssr: false },
);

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
  const notif = useNotificationsState({
    orders,
    products,
    chatMessages,
    dbNotifications,
    onSyncNotifications,
    onNavigateToOrder,
    onNavigateToPayments,
    onNavigateToProducts,
  });

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <StatusBadge label="Alerts & Activity" tone="emerald" />
            {notif.unreadCount > 0 && (
              <StatusBadge
                label={`${notif.unreadCount} Unread`}
                tone="danger"
              />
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
          {notif.unreadCount > 0 && (
            <Button
              variant="default"
              size="sm"
              leftIcon={<CheckIcon className="w-3.5 h-3.5 text-emerald-600" />}
              onClick={notif.handleMarkAllRead}
            >
              Mark All Read
            </Button>
          )}
          {notif.hasReadNotifications && (
            <Button
              variant="danger-outline"
              size="sm"
              onClick={notif.handleClearAllRead}
            >
              🗑️ Clear Read
            </Button>
          )}
        </div>
      </div>

      {/* Notification Slot Capacity Meter */}
      <div
        className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
          notif.isInboxFull
            ? "bg-rose-50 border-rose-200"
            : notif.slotPercent >= 75
              ? "bg-amber-50 border-amber-200"
              : "bg-white border-gray-200"
        }`}
      >
        <div className="space-y-1 flex-1">
          <div className="flex items-center justify-between text-xs font-bold">
            <span
              className={notif.isInboxFull ? "text-rose-900" : "text-gray-900"}
            >
              Inbox Slot Capacity: {notif.slotsUsed} / {MAX_NOTIFICATION_SLOTS}{" "}
              slots used
            </span>
            <span
              className={notif.isInboxFull ? "text-rose-700" : "text-gray-500"}
            >
              {notif.slotPercent}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-gray-200/80 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${
                notif.isInboxFull
                  ? "bg-rose-600"
                  : notif.slotPercent >= 75
                    ? "bg-amber-500"
                    : "bg-emerald-600"
              }`}
              style={{ width: `${notif.slotPercent}%` }}
            />
          </div>
          {notif.isInboxFull && (
            <p className="text-[11px] font-semibold text-rose-800 pt-0.5">
              ⚠️ Your {MAX_NOTIFICATION_SLOTS}-slot notification inbox is full
              {notif.overflowCount > 0
                ? ` (${notif.overflowCount} older alert${notif.overflowCount === 1 ? "" : "s"} hidden)`
                : ""}
              . Delete unnecessary notifications to free up slots.
            </p>
          )}
        </div>
      </div>

      {/* Lazy-Loaded Notifications Feed */}
      <NotificationsFeedList
        totalCount={notif.notifications.length}
        unreadCount={notif.unreadCount}
        announcementCount={notif.announcementCount}
        filter={notif.filter}
        onFilterChange={notif.setFilter}
        searchQuery={notif.searchQuery}
        onSearchQueryChange={notif.setSearchQuery}
        filteredNotifications={notif.filteredNotifications}
        selectedIds={notif.selectedIds}
        allFilteredSelected={notif.allFilteredSelected}
        onToggleSelect={notif.toggleSelect}
        onToggleSelectAll={notif.toggleSelectAll}
        onMarkSelectedRead={notif.handleMarkSelectedRead}
        onDeleteNotifications={notif.handleDeleteNotifications}
        onOpenDetail={notif.openNotificationDetail}
      />

      {/* Lazy-Loaded Notification Detail Modal */}
      {notif.activeNotification && (
        <NotificationDetailModal
          notification={notif.activeNotification}
          onClose={() => notif.setActiveNotification(null)}
          onDelete={notif.handleDeleteNotifications}
          onDeepLink={notif.handleDeepLink}
        />
      )}
    </div>
  );
}
