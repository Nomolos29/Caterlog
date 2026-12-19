"use client";

import { useCallback, useRef } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation, useAsyncQuery } from "@/hooks/use-async";
import type { PublicOrderReceipt, VendorState } from "@/lib/types";

export interface UseOrdersOptions {
  /** Called whenever a mutation returns a fresh `VendorState`. */
  onStateChange?: (nextState: VendorState) => void;
  /** Default error toast behavior for mutations (default: true). */
  notifyOnError?: boolean;
  /** Optional error callback. */
  onError?: (error: Error) => void;
}

/**
 * Centralized merchant order operations hook wrapping:
 * - `createManualOrder`, `dispatchOrder`, `refundOrder`, `expireOrder`
 * - `getOrderWaybill`, `fetchOrderShipbubbleRates`, `bookOrderShipbubbleCourier`, `simulateOrderShipbubbleStatus`
 */
export function useOrders(options: UseOrdersOptions = {}) {
  const { onStateChange, notifyOnError = true, onError } = options;

  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  const createManualOrderMutation = useAsyncMutation(
    async (input: Parameters<typeof api.createManualOrder>[0]) => {
      const res = await api.createManualOrder(input);
      if (res.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not record manual order.",
    },
  );

  const dispatchOrderMutation = useAsyncMutation(
    async (orderCode: string, riderPhone?: string) => {
      const next = await api.dispatchOrder(orderCode, riderPhone);
      onStateChangeRef.current?.(next);
      return next;
    },
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not mark order as dispatched.",
    },
  );

  const refundOrderMutation = useAsyncMutation(
    async (
      orderCode: string,
      input: Parameters<typeof api.refundOrder>[1],
    ) => {
      const res = await api.refundOrder(orderCode, input);
      if (res.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not process order refund.",
    },
  );

  const expireOrderMutation = useAsyncMutation(
    async (orderCode: string) => {
      const next = await api.expireOrder(orderCode);
      onStateChangeRef.current?.(next);
      return next;
    },
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Could not expire order.",
    },
  );

  const fetchOrderWaybill = useCallback(
    async (shortCode: string, signal?: AbortSignal) => {
      return api.getOrderWaybill(shortCode, signal);
    },
    [],
  );

  const fetchShipbubbleRatesMutation = useAsyncMutation(
    async (
      shortCode: string,
      input: Parameters<typeof api.fetchOrderShipbubbleRates>[1],
    ) => api.fetchOrderShipbubbleRates(shortCode, input),
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Failed to fetch live courier quotes.",
    },
  );

  const bookShipbubbleCourierMutation = useAsyncMutation(
    async (
      shortCode: string,
      input: Parameters<typeof api.bookOrderShipbubbleCourier>[1],
    ) => {
      const res = await api.bookOrderShipbubbleCourier(shortCode, input);
      if (res.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Failed to book courier shipment.",
    },
  );

  const simulateShipbubbleStatusMutation = useAsyncMutation(
    async (
      shortCode: string,
      status: Parameters<typeof api.simulateOrderShipbubbleStatus>[1],
    ) => {
      const res = await api.simulateOrderShipbubbleStatus(shortCode, status);
      if (res.state) onStateChangeRef.current?.(res.state);
      return res;
    },
    {
      notifyOnError,
      onError,
      fallbackErrorMessage: "Failed to simulate courier status.",
    },
  );

  return {
    createManualOrderMutation,
    dispatchOrderMutation,
    refundOrderMutation,
    expireOrderMutation,
    fetchOrderWaybill,
    fetchShipbubbleRatesMutation,
    bookShipbubbleCourierMutation,
    simulateShipbubbleStatusMutation,
  };
}

export interface UsePublicOrderTrackerOptions {
  /** Polling interval in ms (default: 10_000). */
  pollIntervalMs?: number;
  /** Called whenever a fresh public receipt is fetched. */
  onReceiptLoaded?: (receipt: PublicOrderReceipt) => void;
}

/**
 * Public order receipt tracker hook wrapping:
 * - `getPublicOrderReceipt` (10s visibility-aware poll)
 * - `updatePublicOrderDelivery`
 * - `fetchPublicOrderShipbubbleRates`
 * - `selectPublicOrderShipbubbleRate`
 */
export function usePublicOrderTracker(
  rawCode: string,
  options: UsePublicOrderTrackerOptions = {},
) {
  const { pollIntervalMs = 10_000, onReceiptLoaded } = options;

  const onReceiptLoadedRef = useRef(onReceiptLoaded);
  onReceiptLoadedRef.current = onReceiptLoaded;

  const receiptQuery = useAsyncQuery<PublicOrderReceipt>([rawCode], {
    enabled: Boolean(rawCode),
    pollIntervalMs,
    pauseWhenHidden: true,
    fetcher: async () => {
      const { receipt } = await api.getPublicOrderReceipt(rawCode);
      return receipt;
    },
    onSuccess: (receipt) => {
      onReceiptLoadedRef.current?.(receipt);
    },
  });

  const updateDeliveryMutation = useAsyncMutation(
    async (
      shortCode: string,
      input: Parameters<typeof api.updatePublicOrderDelivery>[1],
    ) => api.updatePublicOrderDelivery(shortCode, input),
    {
      notifyOnError: true,
      fallbackErrorMessage: "Could not save delivery details.",
    },
  );

  const fetchRatesMutation = useAsyncMutation(
    async (shortCode: string, address: string) =>
      api.fetchPublicOrderShipbubbleRates(shortCode, address),
    {
      notifyOnError: true,
      fallbackErrorMessage: "Failed to fetch live courier quotes.",
    },
  );

  const selectRateMutation = useAsyncMutation(
    async (
      shortCode: string,
      input: Parameters<typeof api.selectPublicOrderShipbubbleRate>[1],
    ) => api.selectPublicOrderShipbubbleRate(shortCode, input),
    {
      notifyOnError: true,
      fallbackErrorMessage: "Failed to apply courier rate.",
    },
  );

  return {
    receipt: receiptQuery.data ?? null,
    loading: receiptQuery.loading,
    error: receiptQuery.error?.message ?? null,
    refetchReceipt: receiptQuery.refetch,
    updateDeliveryMutation,
    fetchRatesMutation,
    selectRateMutation,
  };
}
