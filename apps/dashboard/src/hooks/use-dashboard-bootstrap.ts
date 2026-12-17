"use client";

import { useCallback, useRef } from "react";
import { api, ApiError } from "@/lib/api";
import { useAsyncMutation, useAsyncQuery } from "@/hooks/use-async";
import type { VendorState } from "@/lib/types";

export interface UseDashboardBootstrapOptions {
  /** Automatically fetch Neon status diagnostics on mount (default: false). */
  fetchNeonStatusOnMount?: boolean;
  /** Called whenever a fresh `VendorState` is fetched by `refreshState`. */
  onStateLoaded?: (state: VendorState) => void;
  /** Called when `api.getState()` fails with HTTP 401 Unauthorized. */
  onUnauthorized?: (error: ApiError) => void;
  /** Called when `api.getState()` fails with a non-401 error. */
  onError?: (error: Error) => void;
  /** Show error toast automatically on failure (default: false). */
  notifyOnError?: boolean;
}

/**
 * Centralized dashboard bootstrap hook wrapping `api.getState` and `api.getNeonStatus`.
 * Protects against out-of-order state responses using a monotonic request sequence counter.
 */
export function useDashboardBootstrap(
  options: UseDashboardBootstrapOptions = {},
) {
  const {
    fetchNeonStatusOnMount = false,
    onStateLoaded,
    onUnauthorized,
    onError,
    notifyOnError = false,
  } = options;

  const seqRef = useRef(0);
  const onStateLoadedRef = useRef(onStateLoaded);
  onStateLoadedRef.current = onStateLoaded;
  const onUnauthorizedRef = useRef(onUnauthorized);
  onUnauthorizedRef.current = onUnauthorized;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const neonStatusQuery = useAsyncQuery([], {
    fetcher: async () => api.getNeonStatus(),
    enabled: fetchNeonStatusOnMount,
  });

  const refreshStateMutation = useAsyncMutation(
    async (): Promise<VendorState | undefined> => {
      const seq = ++seqRef.current;
      const data = await api.getState();
      if (seq !== seqRef.current) return undefined;
      onStateLoadedRef.current?.(data);
      return data;
    },
    {
      preventConcurrent: false,
      notifyOnError,
      fallbackErrorMessage: "Could not refresh dashboard state.",
      onError: (err) => {
        if (err instanceof ApiError && err.status === 401) {
          onUnauthorizedRef.current?.(err);
          return;
        }
        onErrorRef.current?.(err);
      },
    },
  );

  const fetchNeonStatus = useCallback(async () => {
    return api.getNeonStatus();
  }, []);

  return {
    refreshState: refreshStateMutation.run,
    refreshingState: refreshStateMutation.loading,
    stateError: refreshStateMutation.error,
    neonStatus: neonStatusQuery.data,
    neonStatusLoading: neonStatusQuery.loading,
    refetchNeonStatus: neonStatusQuery.refetch,
    fetchNeonStatus,
  };
}
