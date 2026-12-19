"use client";

import { TabBar } from "@/components/utility";
import { EmptyState } from "@/components/utility/empty-state";
import {
  getNotificationCategoryStyle,
  type NotificationFilter,
  type NotificationRecord,
} from "@/lib/notifications/notifications-helpers";

export interface NotificationsFeedListProps {
  totalCount: number;
  unreadCount: number;
  announcementCount: number;
  filter: NotificationFilter;
  onFilterChange: (filter: NotificationFilter) => void;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
  filteredNotifications: NotificationRecord[];
  selectedIds: Set<string>;
  allFilteredSelected: boolean;
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
  onMarkSelectedRead: () => void;
  onDeleteNotifications: (ids: string[]) => void;
  onOpenDetail: (notification: NotificationRecord) => void;
}

export function NotificationsFeedList({
  totalCount,
  unreadCount,
  announcementCount,
  filter,
  onFilterChange,
  searchQuery,
  onSearchQueryChange,
  filteredNotifications,
  selectedIds,
  allFilteredSelected,
  onToggleSelect,
  onToggleSelectAll,
  onMarkSelectedRead,
  onDeleteNotifications,
  onOpenDetail,
}: NotificationsFeedListProps) {
  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <TabBar<NotificationFilter>
          activeTab={filter}
          onChange={onFilterChange}
          tabs={[
            { id: "ALL", label: "All", badge: totalCount },
            {
              id: "ANNOUNCEMENT",
              label: "📢 Announcements",
              badge: announcementCount,
            },
            { id: "UNREAD", label: "Unread", badge: unreadCount },
            { id: "ORDERS", label: "Orders & Chat" },
            { id: "PAYOUTS", label: "Settlements" },
            { id: "INVENTORY", label: "Inventory" },
            { id: "SYSTEM", label: "Admin & Security" },
          ]}
        />

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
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
              onChange={onToggleSelectAll}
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
                onClick={onMarkSelectedRead}
                className="px-3 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 font-bold text-slate-700 cursor-pointer"
              >
                ✓ Mark Read
              </button>
              <button
                type="button"
                onClick={() => onDeleteNotifications(Array.from(selectedIds))}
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
            const style = getNotificationCategoryStyle(n.category);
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
                    onChange={() => onToggleSelect(n.id)}
                    className="mt-2.5 rounded text-emerald-600 cursor-pointer shrink-0"
                  />

                  <button
                    type="button"
                    onClick={() => onOpenDetail(n)}
                    className="flex items-start gap-3.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <div
                      className={`w-10 h-10 rounded-2xl flex items-center justify-center text-sm font-bold shrink-0 ${style.bgClass}`}
                    >
                      {style.icon}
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
                    onClick={() => onOpenDetail(n)}
                    className="text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 px-2.5 py-1 rounded-lg cursor-pointer"
                  >
                    Open
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteNotifications([n.id])}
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
  );
}
