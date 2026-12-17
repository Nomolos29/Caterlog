"use client";

import { useRef } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation } from "@/hooks/use-async";
import type { VendorState, WholesaleBookingItem } from "@/lib/types";

export interface UseBookingsOptions {
  /** Called whenever a booking mutation returns an updated VendorState. */
  onStateChange?: (state: VendorState) => void;
  /** Whether to show default error toasts on failure. Defaults to true. */
  notifyOnError?: boolean;
}

/**
 * Shared hook centralizing wholesale booking creation, status updates,
 * and wholesale catalog rule mutations across `useBookingsState`,
 * `useProductsState`, and `SettingsLegalTab`.
 */
export function useBookings(options: UseBookingsOptions = {}) {
  const { onStateChange, notifyOnError = true } = options;

  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  const saveWholesaleBookingMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveWholesaleBooking>[0]) => {
      const res = await api.saveWholesaleBooking(input);
      if (res?.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Failed to save booking.",
      notifyOnError,
    },
  );

  const updateWholesaleBookingStatusMutation = useAsyncMutation(
    async (id: string, updates: Partial<WholesaleBookingItem>) => {
      const res = await api.updateWholesaleBookingStatus(id, updates);
      if (res?.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      preventConcurrent: false,
      fallbackErrorMessage: "Could not update booking status.",
      notifyOnError,
    },
  );

  const updateBookingCatalogRulesMutation = useAsyncMutation(
    async (input: Parameters<typeof api.updateBookingCatalogRules>[0]) => {
      const res = await api.updateBookingCatalogRules(input);
      if (res?.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      fallbackErrorMessage: "Could not update wholesale booking rules.",
      notifyOnError,
    },
  );

  return {
    saveWholesaleBooking: saveWholesaleBookingMutation.run,
    savingWholesaleBooking: saveWholesaleBookingMutation.loading,
    updateWholesaleBookingStatus: updateWholesaleBookingStatusMutation.run,
    updatingWholesaleBookingStatus:
      updateWholesaleBookingStatusMutation.loading,
    updateBookingCatalogRules: updateBookingCatalogRulesMutation.run,
    updatingBookingCatalogRules: updateBookingCatalogRulesMutation.loading,
  };
}
