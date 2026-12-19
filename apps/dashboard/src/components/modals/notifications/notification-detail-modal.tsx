"use client";

import { Button, ModalShell, StatusBadge } from "@/components/utility";
import type { NotificationRecord } from "@/lib/notifications/notifications-helpers";

export interface NotificationDetailModalProps {
  notification: NotificationRecord | null;
  onClose: () => void;
  onDelete: (ids: string[]) => void;
  onDeepLink: (notification: NotificationRecord) => void;
}

export function NotificationDetailModal({
  notification,
  onClose,
  onDelete,
  onDeepLink,
}: NotificationDetailModalProps) {
  if (!notification) return null;

  return (
    <ModalShell
      open={Boolean(notification)}
      onClose={onClose}
      size="lg"
      badge={
        <span className="inline-flex items-center gap-2">
          <StatusBadge label={notification.category} tone="emerald" />
          <span className="text-[11px] text-gray-400 font-medium normal-case tracking-normal">
            {notification.timestamp}
          </span>
        </span>
      }
      title={notification.title}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          <Button
            variant="danger-outline"
            size="sm"
            onClick={() => onDelete([notification.id])}
          >
            🗑️ Delete Notification
          </Button>
          <div className="flex items-center gap-2">
            {notification.linkText && (
              <Button
                variant="solid"
                size="sm"
                onClick={() => onDeepLink(notification)}
              >
                {notification.linkText} →
              </Button>
            )}
            <Button variant="default" size="sm" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      }
    >
      <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200/70 text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
        {notification.message}
      </div>
    </ModalShell>
  );
}
