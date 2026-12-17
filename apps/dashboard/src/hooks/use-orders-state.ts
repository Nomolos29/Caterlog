"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { sanitizeOrders } from "@/lib/api-guards";
import { useAsyncMutation, useAsyncQuery } from "@/hooks/use-async";
import { useOrders } from "@/hooks/use-orders";
import {
  createDefaultUniversalFilter,
  type UniversalRecordFilterState,
} from "@/components/utility/universal-record-filter";
import {
  computeOrderStatusCounts,
  exportOrdersCsv,
  filterOrders,
  type OrderDateFilter,
  type OrdersViewProps,
  type ShipbubbleWebhookStatus,
  type ShipbubbleWeightPreset,
} from "@/lib/orders/orders-helpers";
import type {
  CourierShipmentReceipt,
  OrderItem,
  OrderWaybill,
  ShipbubbleCourierQuoteItem,
} from "@/lib/types";

export function useOrdersState({
  orders: rawOrders,
  selectedOrder,
  vendor,
  workspaceRole = "growth",
  onStateChange,
  initialStatusFilter = "ALL",
  onMarkDispatched,
  onRefundOrder,
}: Pick<
  OrdersViewProps,
  | "orders"
  | "selectedOrder"
  | "vendor"
  | "workspaceRole"
  | "onStateChange"
  | "initialStatusFilter"
  | "onMarkDispatched"
  | "onRefundOrder"
>) {
  const orders = useMemo(() => sanitizeOrders(rawOrders), [rawOrders]);

  // Filters & search
  const [statusFilter, setStatusFilter] = useState<string>(initialStatusFilter);
  const [channelFilter, setChannelFilter] = useState<string>("ALL");
  const [dateFilter, setDateFilter] = useState<OrderDateFilter>("ALL");
  const [zoneFilter, setZoneFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [universalFilter, setUniversalFilter] =
    useState<UniversalRecordFilterState>(() =>
      createDefaultUniversalFilter("ALL", "ALL"),
    );

  useEffect(() => {
    if (initialStatusFilter) {
      setStatusFilter(initialStatusFilter);
    }
  }, [initialStatusFilter]);

  // Bulk selection
  const [selectedOrderIds, setSelectedOrderIds] = useState<Set<string>>(
    () => new Set(),
  );

  // Modals
  const [showManualOrderModal, setShowManualOrderModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [showShipbubbleModal, setShowShipbubbleModal] = useState(false);
  const [showCourierReceiptModal, setShowCourierReceiptModal] = useState(false);
  const [activeCourierReceipt, setActiveCourierReceipt] =
    useState<CourierShipmentReceipt | null>(null);

  // Dispatch & Refund drafts
  const [riderPhoneInput, setRiderPhoneInput] = useState("");
  const [refundReasonInput, setRefundReasonInput] = useState("");

  // Shipbubble quote & booking state
  const isPremiumTier =
    workspaceRole === "pro" ||
    vendor?.role === "pro" ||
    vendor?.subscription?.planId === "PRO";
  const isLocalDevHost =
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  const [sbDeliveryAddress, setSbDeliveryAddress] = useState("");
  const [sbWeightPreset, setSbWeightPreset] = useState<ShipbubbleWeightPreset>(
    vendor?.shipbubbleConfig?.defaultWeightPreset ?? "SHOEBOX",
  );
  const [sbCustomWeightKg, setSbCustomWeightKg] = useState<string>(
    String(vendor?.shipbubbleConfig?.customWeightKg ?? 1.5),
  );
  const [sbRatesError, setSbRatesError] = useState<string | null>(null);
  const [sbRequestToken, setSbRequestToken] = useState<string>("");
  const [sbCouriers, setSbCouriers] = useState<ShipbubbleCourierQuoteItem[]>(
    [],
  );
  const [sbCheapestId, setSbCheapestId] = useState<string | null>(null);
  const [sbFastestId, setSbFastestId] = useState<string | null>(null);
  const [sbSelectedCourier, setSbSelectedCourier] =
    useState<ShipbubbleCourierQuoteItem | null>(null);

  const {
    fetchOrderWaybill,
    fetchShipbubbleRatesMutation,
    bookShipbubbleCourierMutation,
    simulateShipbubbleStatusMutation,
  } = useOrders({
    onStateChange,
    notifyOnError: false,
  });

  // Waybill query (AbortController-safe)
  const waybillQuery = useAsyncQuery<OrderWaybill | null>(
    [showPrintModal, selectedOrder?.shortCode],
    {
      enabled: Boolean(showPrintModal && selectedOrder?.shortCode),
      fetcher: async (signal) => {
        if (!selectedOrder?.shortCode) return null;
        const res = await fetchOrderWaybill(selectedOrder.shortCode, signal);
        return res.waybill ?? null;
      },
      onError: () => {
        // Waybill falls back cleanly to local order fields
      },
    },
  );

  // Shipbubble rates mutation
  const fetchRatesMutation = useAsyncMutation(
    async (
      shortCode: string,
      addressOverride?: string,
      presetOverride?: ShipbubbleWeightPreset,
      customKgOverride?: number,
    ) => {
      setSbRatesError(null);
      const res = await fetchShipbubbleRatesMutation.run(shortCode, {
        deliveryAddress: addressOverride ?? sbDeliveryAddress,
        weightPreset: presetOverride ?? sbWeightPreset,
        customWeightKg: customKgOverride ?? (Number(sbCustomWeightKg) || 1.5),
      });
      if (!res) {
        throw new Error(
          fetchShipbubbleRatesMutation.error?.message ||
            "Failed to fetch live courier quotes from Shipbubble.",
        );
      }
      setSbRequestToken(res.requestToken);
      setSbCouriers(res.couriers);
      setSbCheapestId(res.cheapestCourier?.courier_id ?? null);
      setSbFastestId(res.fastestCourier?.courier_id ?? null);
      const preferredList = vendor?.shipbubbleConfig?.selectedCarriers ?? [];
      const defaultPick =
        res.couriers.find(
          (c) =>
            preferredList.includes(c.courier_id) ||
            preferredList.includes(c.service_code),
        ) ??
        res.cheapestCourier ??
        res.couriers[0] ??
        null;
      setSbSelectedCourier(defaultPick);
      return res;
    },
    {
      notifyOnError: false,
      onError: (err) => {
        setSbRatesError(
          err.message ||
            "Failed to fetch live courier quotes from Shipbubble.",
        );
      },
    },
  );

  // Shipbubble book mutation
  const bookCourierMutation = useAsyncMutation(
    async () => {
      if (!selectedOrder || !sbSelectedCourier) return null;
      setSbRatesError(null);
      const res = await bookShipbubbleCourierMutation.run(
        selectedOrder.shortCode,
        {
          requestToken: sbRequestToken,
          courierId: sbSelectedCourier.courier_id,
          serviceCode: sbSelectedCourier.service_code,
          deliveryAddress: sbDeliveryAddress,
          weightPreset: sbWeightPreset,
          customWeightKg: Number(sbCustomWeightKg) || 1.5,
        },
      );
      if (!res) {
        throw new Error(
          bookShipbubbleCourierMutation.error?.message ||
            "Failed to book courier on Shipbubble.",
        );
      }
      setActiveCourierReceipt(res.receipt);
      setShowShipbubbleModal(false);
      setShowCourierReceiptModal(true);
      return res;
    },
    {
      notifyOnError: false,
      onError: (err) => {
        setSbRatesError(
          err.message || "Failed to book courier on Shipbubble.",
        );
      },
    },
  );

  // Shipbubble webhook simulator mutation (local dev)
  const simulateCourierStatusMutation = useAsyncMutation(
    async (shortCode: string, nextStatus: ShipbubbleWebhookStatus) => {
      const res = await simulateShipbubbleStatusMutation.run(
        shortCode,
        nextStatus,
      );
      if (!res) {
        throw new Error(
          simulateShipbubbleStatusMutation.error?.message ||
            "Failed to update courier status.",
        );
      }
      setActiveCourierReceipt(res.receipt);
      return res;
    },
    { fallbackErrorMessage: "Failed to update courier status." },
  );

  // Manual dispatch mutation
  const dispatchMutation = useAsyncMutation(
    async () => {
      if (!selectedOrder || !onMarkDispatched) return;
      await onMarkDispatched(
        selectedOrder.shortCode,
        riderPhoneInput.trim() || undefined,
      );
      setShowDispatchModal(false);
    },
    { fallbackErrorMessage: "Failed to dispatch order." },
  );

  // Instant refund mutation
  const refundMutation = useAsyncMutation(
    async () => {
      if (!selectedOrder || !onRefundOrder) return;
      await onRefundOrder(
        selectedOrder.shortCode,
        refundReasonInput.trim() || undefined,
      );
      setShowRefundModal(false);
      setRefundReasonInput("");
    },
    { notifyOnError: false },
  );

  const openShipbubbleModal = useCallback(
    async (ord: OrderItem) => {
      const initialAddr =
        ord.deliveryAddress ||
        (ord.shippingZoneName
          ? `${ord.shippingZoneName}, Lagos, Nigeria`
          : "25 Allen Avenue, Ikeja, Lagos, Nigeria");
      setSbDeliveryAddress(initialAddr);
      const defaultPreset =
        vendor?.shipbubbleConfig?.defaultWeightPreset ?? "SHOEBOX";
      const effectivePreset =
        defaultPreset === "CUSTOM" && !isPremiumTier
          ? "SHOEBOX"
          : defaultPreset;
      setSbWeightPreset(effectivePreset);
      setSbCustomWeightKg(
        String(vendor?.shipbubbleConfig?.customWeightKg ?? 1.5),
      );
      setShowShipbubbleModal(true);
      await fetchRatesMutation.run(
        ord.shortCode,
        initialAddr,
        effectivePreset,
        Number(vendor?.shipbubbleConfig?.customWeightKg ?? 1.5),
      );
    },
    [vendor?.shipbubbleConfig, isPremiumTier, fetchRatesMutation],
  );

  const openDispatchModal = useCallback((ord: OrderItem) => {
    setRiderPhoneInput(ord.riderPhone || "");
    setShowDispatchModal(true);
  }, []);

  const openCourierReceipt = useCallback((receipt: CourierShipmentReceipt) => {
    setActiveCourierReceipt(receipt);
    setShowCourierReceiptModal(true);
  }, []);

  // Derived collections
  const uniqueOrderZones = useMemo(
    () =>
      Array.from(
        new Set(
          orders
            .map((o) => o.shippingZoneName)
            .filter((z): z is string => Boolean(z)),
        ),
      ),
    [orders],
  );

  const activeAdvancedFilterCount =
    (channelFilter !== "ALL" ? 1 : 0) +
    (dateFilter !== "ALL" ? 1 : 0) +
    (zoneFilter !== "ALL" ? 1 : 0);

  const filteredOrders = useMemo(
    () =>
      filterOrders(orders, {
        statusFilter,
        channelFilter,
        dateFilter,
        zoneFilter,
        search,
        universalFilter,
      }),
    [
      orders,
      statusFilter,
      channelFilter,
      dateFilter,
      zoneFilter,
      search,
      universalFilter,
    ],
  );

  const counts = useMemo(() => computeOrderStatusCounts(orders), [orders]);

  // Selection helpers
  const toggleSelectOrder = useCallback((orderId: string) => {
    setSelectedOrderIds((prev) => {
      const next = new Set(prev);
      if (next.has(orderId)) next.delete(orderId);
      else next.add(orderId);
      return next;
    });
  }, []);

  const toggleSelectAllFiltered = useCallback(() => {
    setSelectedOrderIds((prev) => {
      if (
        filteredOrders.length > 0 &&
        filteredOrders.every((o) => prev.has(o.id))
      ) {
        return new Set();
      }
      return new Set(filteredOrders.map((o) => o.id));
    });
  }, [filteredOrders]);

  const clearSelection = useCallback(() => {
    setSelectedOrderIds(new Set());
  }, []);

  const resetAllFilters = useCallback(() => {
    setStatusFilter("ALL");
    setChannelFilter("ALL");
    setDateFilter("ALL");
    setZoneFilter("ALL");
    setSearch("");
    setShowFilterModal(false);
  }, []);

  const exportFilteredCsv = useCallback(() => {
    exportOrdersCsv(filteredOrders, "caterlog-orders");
  }, [filteredOrders]);

  const exportSelectedCsv = useCallback(() => {
    const chosen = filteredOrders.filter((o) => selectedOrderIds.has(o.id));
    exportOrdersCsv(chosen, "caterlog-orders-selected");
  }, [filteredOrders, selectedOrderIds]);

  return {
    orders,
    filteredOrders,
    counts,
    uniqueOrderZones,
    activeAdvancedFilterCount,
    isPremiumTier,
    isLocalDevHost,

    // Filters
    statusFilter,
    setStatusFilter,
    channelFilter,
    setChannelFilter,
    dateFilter,
    setDateFilter,
    zoneFilter,
    setZoneFilter,
    search,
    setSearch,
    universalFilter,
    setUniversalFilter,
    resetAllFilters,

    // Selection & CSV
    selectedOrderIds,
    toggleSelectOrder,
    toggleSelectAllFiltered,
    clearSelection,
    exportFilteredCsv,
    exportSelectedCsv,

    // Modals & drafts
    showManualOrderModal,
    setShowManualOrderModal,
    showPrintModal,
    setShowPrintModal,
    waybillData: showPrintModal ? (waybillQuery.data ?? null) : null,
    showFilterModal,
    setShowFilterModal,
    showDispatchModal,
    setShowDispatchModal,
    openDispatchModal,
    riderPhoneInput,
    setRiderPhoneInput,
    isDispatching: dispatchMutation.loading,
    submitDispatch: dispatchMutation.run,
    showRefundModal,
    setShowRefundModal,
    refundReasonInput,
    setRefundReasonInput,
    isRefunding: refundMutation.loading,
    submitRefund: refundMutation.run,

    // Shipbubble
    showShipbubbleModal,
    setShowShipbubbleModal,
    openShipbubbleModal,
    showCourierReceiptModal,
    setShowCourierReceiptModal,
    activeCourierReceipt,
    openCourierReceipt,
    sbDeliveryAddress,
    setSbDeliveryAddress,
    sbWeightPreset,
    setSbWeightPreset,
    sbCustomWeightKg,
    setSbCustomWeightKg,
    sbFetchingRates: fetchRatesMutation.loading,
    sbRatesError,
    sbCouriers,
    sbCheapestId,
    sbFastestId,
    sbSelectedCourier,
    setSbSelectedCourier,
    sbBooking: bookCourierMutation.loading,
    sbUpdatingStatus: simulateCourierStatusMutation.loading,
    fetchShipbubbleQuotes: fetchRatesMutation.run,
    bookShipbubbleCourier: bookCourierMutation.run,
    simulateCourierStatus: simulateCourierStatusMutation.run,
  };
}

export type OrdersState = ReturnType<typeof useOrdersState>;
