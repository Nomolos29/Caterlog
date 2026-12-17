"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation, useAsyncQuery } from "@/hooks/use-async";
import type { StorefrontConfig } from "@/lib/storefront-presets";
import type { PlatformRole, VendorState } from "@/lib/types";
import type { SyncState } from "@/lib/storefront/storefront-helpers";

export interface UseStorefrontConfigOptions {
  /** Optional public storefront slug to fetch via `api.getPublicStorefront`. */
  publicSlug?: string;
  /** Optional tier override for public storefront preview. */
  tierOverride?: string;
  /** Called whenever `saveStorefrontConfig` returns an updated `VendorState`. */
  onStateChange?: (nextState: VendorState) => void;
  /** Default error toast behavior for mutations (default: false). */
  notifyOnError?: boolean;
  /** Optional error callback. */
  onError?: (error: Error) => void;
}

/**
 * Centralized storefront configuration & public storefront hook wrapping:
 * - `api.saveStorefrontConfig` (both manual publish and sequence-guarded debounced auto-save)
 * - `api.getPublicStorefront`
 * - `api.createPublicStorefrontOrder`
 */
export function useStorefrontConfig(options: UseStorefrontConfigOptions = {}) {
  const {
    publicSlug,
    tierOverride,
    onStateChange,
    notifyOnError = false,
    onError,
  } = options;

  const [syncState, setSyncState] = useState<SyncState>("synced");

  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveSeqRef = useRef(0);
  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, []);

  const publicStorefrontQuery = useAsyncQuery([publicSlug, tierOverride], {
    enabled: Boolean(publicSlug),
    fetcher: async () => api.getPublicStorefront(publicSlug, tierOverride),
    onError,
  });

  const saveStorefrontConfigMutation = useAsyncMutation(
    async (config: StorefrontConfig, activeWorkspace?: PlatformRole) => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
      setSyncState("syncing");
      const seq = ++saveSeqRef.current;
      const res = await api.saveStorefrontConfig(config, activeWorkspace);
      if (seq === saveSeqRef.current) {
        if (res.state) onStateChangeRef.current?.(res.state);
        setSyncState("saved");
      }
      return res;
    },
    {
      notifyOnError,
      onError: (err) => {
        setSyncState("synced");
        onError?.(err);
      },
      fallbackErrorMessage: "Could not save storefront configuration.",
    },
  );

  const scheduleAutoSave = useCallback(
    (
      config: StorefrontConfig,
      activeWorkspace?: PlatformRole,
      delayMs = 550,
    ) => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      setSyncState("syncing");
      const seq = ++saveSeqRef.current;
      autoSaveTimerRef.current = setTimeout(async () => {
        try {
          const res = await api.saveStorefrontConfig(config, activeWorkspace);
          if (seq !== saveSeqRef.current) return;
          if (res.state) onStateChangeRef.current?.(res.state);
          setSyncState("saved");
        } catch {
          if (seq !== saveSeqRef.current) return;
          setSyncState("synced");
        }
      }, delayMs);
    },
    [],
  );

  const cancelAutoSave = useCallback(() => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
  }, []);

  const fetchPublicStorefront = useCallback(
    async (slug?: string, tier?: string) => {
      return api.getPublicStorefront(slug, tier);
    },
    [],
  );

  const createPublicOrderMutation = useAsyncMutation(
    async (input: Parameters<typeof api.createPublicStorefrontOrder>[0]) =>
      api.createPublicStorefrontOrder(input),
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not create storefront order.",
    },
  );

  return {
    syncState,
    saveStorefrontConfigMutation,
    scheduleAutoSave,
    cancelAutoSave,
    publicStorefront: publicStorefrontQuery.data,
    publicStorefrontLoading: publicStorefrontQuery.loading,
    refetchPublicStorefront: publicStorefrontQuery.refetch,
    fetchPublicStorefront,
    createPublicOrderMutation,
  };
}
