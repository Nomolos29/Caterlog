"use client";

import { useRef } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation } from "@/hooks/use-async";
import type { VendorState } from "@/lib/types";

export interface UseSubscriptionBillingOptions {
  /** Called whenever a subscription mutation returns an updated VendorState. */
  onStateChange?: (state: VendorState) => void;
  /** Whether to show default error toasts on failure. Defaults to true. */
  notifyOnError?: boolean;
  /** Optional error callback. */
  onError?: (error: Error) => void;
}

/**
 * Shared hook centralizing subscription plan upgrades and auto-renew toggle mutations.
 */
export function useSubscriptionBilling(
  options: UseSubscriptionBillingOptions = {},
) {
  const { onStateChange, notifyOnError = true, onError } = options;

  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;
  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const upgradeSubscriptionMutation = useAsyncMutation(
    async (input: Parameters<typeof api.upgradeSubscription>[0]) => {
      const res = await api.upgradeSubscription(input);
      if (res?.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Could not upgrade subscription plan.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err),
    },
  );

  const toggleSubscriptionAutoRenewMutation = useAsyncMutation(
    async (autoRenew: boolean) => api.toggleSubscriptionAutoRenew(autoRenew),
    {
      fallbackErrorMessage: "Could not update auto-renew preference.",
      notifyOnError,
      onError: (err) => onErrorRef.current?.(err),
    },
  );

  return {
    upgradeSubscription: upgradeSubscriptionMutation.run,
    upgradingSubscription: upgradeSubscriptionMutation.loading,
    toggleSubscriptionAutoRenew: toggleSubscriptionAutoRenewMutation.run,
    togglingAutoRenew: toggleSubscriptionAutoRenewMutation.loading,
  };
}
