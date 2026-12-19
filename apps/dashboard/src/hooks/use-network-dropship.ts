"use client";

import { useRef } from "react";
import { api } from "@/lib/api";
import { sanitizeVendorState } from "@/lib/api-guards";
import { useAsyncMutation, useAsyncQuery } from "@/hooks/use-async";
import type { VendorState } from "@/lib/types";

export interface UseNetworkDropshipOptions {
  /** Called whenever a network/dropship mutation returns an updated VendorState. */
  onStateChange?: (state: VendorState) => void;
  /** Enable automatic fetching of wholesale suppliers via `getWholesaleSuppliers`. Defaults to false. */
  enableSuppliersQuery?: boolean;
  /** Filter params for the automatic `getWholesaleSuppliers` query. */
  suppliersParams?: Parameters<typeof api.getWholesaleSuppliers>[0];
  /** Called when the wholesale suppliers query fails. */
  onSuppliersError?: (error: Error) => void;
  /** When true, mutations suppress default error toasts. */
  silentError?: boolean;
}

/**
 * Shared hook centralizing supplier network, catalog mirroring, Market Boost
 * listing, and direct wholesale booking payment API operations.
 */
export function useNetworkDropship(options: UseNetworkDropshipOptions = {}) {
  const {
    onStateChange,
    enableSuppliersQuery = false,
    suppliersParams,
    onSuppliersError,
    silentError = false,
  } = options;

  const notifyOnError = !silentError;
  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  const wholesaleSuppliersQuery = useAsyncQuery(
    [
      "wholesale-suppliers",
      suppliersParams?.state ?? "",
      suppliersParams?.lga ?? "",
      suppliersParams?.category ?? "",
      suppliersParams?.deliverableOnly ?? false,
    ],
    {
      enabled: enableSuppliersQuery,
      fetcher: async () => api.getWholesaleSuppliers(suppliersParams),
      onError: onSuppliersError,
    },
  );

  const fetchWholesaleSuppliersMutation = useAsyncMutation(
    async (params?: Parameters<typeof api.getWholesaleSuppliers>[0]) =>
      api.getWholesaleSuppliers(params),
    {
      fallbackErrorMessage: "Could not load wholesale suppliers.",
      notifyOnError,
    },
  );

  const mirrorSupplierCatalogMutation = useAsyncMutation(
    async (input: Parameters<typeof api.mirrorSupplierCatalog>[0]) => {
      const res = await api.mirrorSupplierCatalog(input);
      if (res?.state) onStateChangeRef.current?.(sanitizeVendorState(res.state));
      return res;
    },
    {
      fallbackErrorMessage: "Could not mirror supplier catalog.",
      notifyOnError,
    },
  );

  const saveMarketBoostMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveMarketBoost>[0]) => {
      const res = await api.saveMarketBoost(input);
      if (res?.state) onStateChangeRef.current?.(sanitizeVendorState(res.state));
      return res;
    },
    {
      fallbackErrorMessage: "Could not save Market Boost listing.",
      notifyOnError,
    },
  );

  const payAndConfirmBookingMutation = useAsyncMutation(
    async (payload: Parameters<typeof api.payAndConfirmBooking>[0]) => {
      const res = await api.payAndConfirmBooking(payload);
      if (res?.state) onStateChangeRef.current?.(sanitizeVendorState(res.state));
      return res;
    },
    {
      fallbackErrorMessage: "Could not complete booking payment.",
      notifyOnError,
    },
  );

  return {
    // Wholesale suppliers directory query + imperative fetch
    wholesaleSuppliers: wholesaleSuppliersQuery.data ?? null,
    loadingWholesaleSuppliers: wholesaleSuppliersQuery.loading,
    wholesaleSuppliersError: wholesaleSuppliersQuery.error,
    refetchWholesaleSuppliers: wholesaleSuppliersQuery.refetch,
    fetchWholesaleSuppliers: fetchWholesaleSuppliersMutation.run,

    // Mutations
    mirrorSupplierCatalog: mirrorSupplierCatalogMutation.run,
    mirroringSupplier: mirrorSupplierCatalogMutation.loading,
    saveMarketBoost: saveMarketBoostMutation.run,
    savingMarketBoost: saveMarketBoostMutation.loading,
    payAndConfirmBooking: payAndConfirmBookingMutation.run,
    payingBooking: payAndConfirmBookingMutation.loading,
  };
}
