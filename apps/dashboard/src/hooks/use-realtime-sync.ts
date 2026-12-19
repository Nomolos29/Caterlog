"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { subscribeToNeonRealtime } from "@/lib/neon-realtime";

export const REALTIME_SYNC_CHANNEL = "caterlog_realtime_sync";

export interface RealtimeSyncMessage {
  type: string;
  [key: string]: unknown;
}

export interface UseRealtimeSyncOptions {
  /** Enable listening to BroadcastChannel, visibility/focus events, and Neon Realtime WS (default: false). */
  enabled?: boolean;
  /** Vendor ID for Neon Realtime WebSocket live query subscription. */
  vendorId?: string | null;
  /** Trigger `onSync` when the tab becomes visible again (default: true). */
  syncOnVisibility?: boolean;
  /** Trigger `onSync` when the window regains focus (default: false). */
  syncOnFocus?: boolean;
  /** Callback invoked when any realtime trigger fires. */
  onSync?: () => void;
  /** Optional raw BroadcastChannel message handler. */
  onMessage?: (payload: unknown) => void;
}

/**
 * Publishes a cross-tab realtime sync message on `BroadcastChannel("caterlog_realtime_sync")`.
 * Safe to call in SSR or environments without BroadcastChannel support.
 */
export function broadcastRealtimeEvent(message: RealtimeSyncMessage): void {
  if (typeof window === "undefined" || !("BroadcastChannel" in window)) return;
  try {
    const bc = new BroadcastChannel(REALTIME_SYNC_CHANNEL);
    bc.postMessage(message);
    bc.close();
  } catch {
    // Ignore restricted/closed channel environments
  }
}

/**
 * Unified realtime synchronization hook combining:
 * - `BroadcastChannel("caterlog_realtime_sync")` cross-tab messaging (publish & subscribe)
 * - `subscribeToNeonRealtime` WebSocket live query subscription
 * - `visibilitychange` and optional `focus` refresh listeners
 */
export function useRealtimeSync(options: UseRealtimeSyncOptions = {}) {
  const {
    enabled = false,
    vendorId,
    syncOnVisibility = true,
    syncOnFocus = false,
    onSync,
    onMessage,
  } = options;

  const [connected, setConnected] = useState(false);

  const onSyncRef = useRef(onSync);
  onSyncRef.current = onSync;
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  // BroadcastChannel + visibilitychange + focus listeners
  useEffect(() => {
    if (typeof window === "undefined" || !enabled) {
      setConnected(false);
      return;
    }

    setConnected(true);

    let channel: BroadcastChannel | null = null;
    if ("BroadcastChannel" in window) {
      channel = new BroadcastChannel(REALTIME_SYNC_CHANNEL);
      channel.onmessage = (event) => {
        onMessageRef.current?.(event.data);
        onSyncRef.current?.();
      };
    }

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        onSyncRef.current?.();
      }
    };

    const handleFocus = () => {
      onSyncRef.current?.();
    };

    if (syncOnVisibility) {
      document.addEventListener("visibilitychange", handleVisibility);
    }
    if (syncOnFocus) {
      window.addEventListener("focus", handleFocus);
    }

    return () => {
      if (channel) channel.close();
      if (syncOnVisibility) {
        document.removeEventListener("visibilitychange", handleVisibility);
      }
      if (syncOnFocus) {
        window.removeEventListener("focus", handleFocus);
      }
    };
  }, [enabled, syncOnVisibility, syncOnFocus]);

  // Neon Realtime WebSocket live query subscription on Lakebase Postgres orders
  useEffect(() => {
    if (typeof window === "undefined" || !enabled || !vendorId) return;

    let cleanup: (() => void) | null = null;
    let active = true;

    void subscribeToNeonRealtime(vendorId, () => {
      if (active) {
        onSyncRef.current?.();
      }
    })
      .then((unsub) => {
        if (active) {
          cleanup = unsub;
        } else {
          unsub();
        }
      })
      .catch(() => {
        // Fallback silently when Neon Realtime WebSocket is unreachable
      });

    return () => {
      active = false;
      if (cleanup) cleanup();
    };
  }, [enabled, vendorId]);

  const publish = useCallback((message: RealtimeSyncMessage) => {
    broadcastRealtimeEvent(message);
  }, []);

  return {
    connected,
    publish,
  };
}
