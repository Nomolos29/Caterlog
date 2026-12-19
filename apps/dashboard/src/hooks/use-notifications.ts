"use client";

import { useCallback, useEffect, useRef } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation, useAsyncQuery } from "@/hooks/use-async";
import { notify } from "@/components/utility/feedback-provider";
import type { VendorNotificationItem, VendorState } from "@/lib/types";

export interface SyncNotificationsInput {
  readKeys?: string[];
  dismissedKeys?: string[];
  markAllRead?: boolean;
}

export interface UseNotificationsOptions {
  /** Enable 30s live notification polling & focus sync (default: false). */
  enabled?: boolean;
  /** Polling interval in milliseconds (default: 30_000). */
  pollIntervalMs?: number;
  /** Called whenever a fresh notifications list is returned from `getLiveNotifications`. */
  onNotificationsUpdated?: (notifications: VendorNotificationItem[]) => void;
  /** Called when one or more brand-new notifications arrive after initial hydration. */
  onNewEvent?: () => void;
  /** Called with the updated `VendorState` returned by `syncNotifications`. */
  onStateChange?: (nextState: VendorState) => void;
}

/**
 * Computes a compact signature over notification keys and read/dismissed flags
 * to avoid unnecessary React state updates when nothing changed.
 */
export function buildNotificationSignature(
  items: VendorNotificationItem[] | undefined,
): string {
  return (items || [])
    .map(
      (n) =>
        `${n.notificationKey}:${n.isRead ? 1 : 0}:${n.isDismissed ? 1 : 0}`,
    )
    .join("|");
}

/**
 * Centralized live notifications hook wrapping:
 * - `api.getLiveNotifications()` (30s standby/visibility-aware poll + focus refresh + toast dedupe)
 * - `api.syncNotifications()` (`useAsyncMutation`)
 */
export function useNotifications(options: UseNotificationsOptions = {}) {
  const {
    enabled = false,
    pollIntervalMs = 30_000,
    onNotificationsUpdated,
    onNewEvent,
    onStateChange,
  } = options;

  const seenKeysRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef<boolean>(false);

  const onNotificationsUpdatedRef = useRef(onNotificationsUpdated);
  onNotificationsUpdatedRef.current = onNotificationsUpdated;
  const onNewEventRef = useRef(onNewEvent);
  onNewEventRef.current = onNewEvent;
  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  const liveQuery = useAsyncQuery<VendorNotificationItem[]>([enabled], {
    enabled,
    pollIntervalMs,
    pauseWhenHidden: true,
    fetcher: async () => {
      const res = await api.getLiveNotifications();
      return Array.isArray(res.notifications) ? res.notifications : [];
    },
    onSuccess: (items) => {
      let hasNewEvent = false;

      if (!initializedRef.current) {
        items.forEach((n) => seenKeysRef.current.add(n.notificationKey));
        initializedRef.current = true;
      } else {
        for (const n of items) {
          if (!seenKeysRef.current.has(n.notificationKey)) {
            seenKeysRef.current.add(n.notificationKey);
            hasNewEvent = true;
            if (!n.isRead && !n.isDismissed) {
              notify.info(
                n.message,
                n.category === "ANNOUNCEMENT" ? `📢 ${n.title}` : n.title,
              );
            }
          }
        }
      }

      onNotificationsUpdatedRef.current?.(items);

      if (hasNewEvent) {
        onNewEventRef.current?.();
      }
    },
  });

  // Also refresh notifications immediately on window focus / tab visibility return
  const refetchRef = useRef(liveQuery.refetch);
  refetchRef.current = liveQuery.refetch;

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        void refetchRef.current();
      }
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    return () => {
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [enabled]);

  const syncMutation = useAsyncMutation(
    async (input: SyncNotificationsInput) => {
      const next = await api.syncNotifications(input);
      onStateChangeRef.current?.(next);
      return next;
    },
    {
      preventConcurrent: false,
      notifyOnError: false,
    },
  );

  const syncNotifications = useCallback(
    async (input: SyncNotificationsInput): Promise<boolean> => {
      const next = await syncMutation.run(input);
      return Boolean(next);
    },
    [syncMutation],
  );

  return {
    liveNotifications: liveQuery.data ?? [],
    loadingNotifications: liveQuery.loading,
    refetchNotifications: liveQuery.refetch,
    syncNotifications,
    syncingNotifications: syncMutation.loading,
  };
}
