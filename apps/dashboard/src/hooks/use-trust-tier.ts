"use client";

import { useRef } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation } from "@/hooks/use-async";
import type { VendorState } from "@/lib/types";

export interface UseTrustTierOptions {
  /** Called whenever a trust-tier mutation returns an updated VendorState. */
  onStateChange?: (state: VendorState) => void;
  /** Whether to show default error toasts on failure. Defaults to true. */
  notifyOnError?: boolean;
  /** Optional error callback. */
  onError?: (error: Error) => void;
}

/**
 * Shared hook centralizing Trust Tier fast-track upgrades.
 */
export function useTrustTier(options: UseTrustTierOptions = {}) {
  const { onStateChange, notifyOnError = true, onError } = options;

  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const fastTrackTrustTierMutation = useAsyncMutation(
    async (input?: Parameters<typeof api.fastTrackTrustTier>[0]) => {
      const res = await api.fastTrackTrustTier(input);
      if (res?.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Could not fast-track Trust Tier.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err),
    },
  );

  return {
    fastTrackTrustTier: fastTrackTrustTierMutation.run,
    fastTrackingTrustTier: fastTrackTrustTierMutation.loading,
    fastTrackTrustTierError: fastTrackTrustTierMutation.error,
  };
}
