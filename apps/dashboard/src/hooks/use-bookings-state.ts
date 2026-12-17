"use client";

import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useBookings } from "@/hooks/use-bookings";
import { notify } from "@/components/utility/feedback-provider";
import {
  createDefaultUniversalFilter,
  type UniversalRecordFilterState,
} from "@/components/utility/universal-record-filter";
import type {
  BookingCatalogRules,
  ProductItem,
  VendorState,
  WholesaleBookingItem,
} from "@/lib/types";
import {
  buildBookingStatusTabs,
  computeBookingsKpis,
  filterWholesaleBookings,
} from "@/lib/bookings/bookings-helpers";

interface UseBookingsStateParams {
  products: ProductItem[];
  dbBookings?: WholesaleBookingItem[];
  bookingCatalogRules?: BookingCatalogRules;
  onStateChange?: (state: VendorState) => void;
}

export function useBookingsState({
  products,
  dbBookings,
  bookingCatalogRules,
  onStateChange,
}: UseBookingsStateParams) {
  const [bookings, setBookings] = useState<WholesaleBookingItem[]>(
    dbBookings ?? [],
  );
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [universalFilter, setUniversalFilter] =
    useState<UniversalRecordFilterState>(() =>
      createDefaultUniversalFilter("ALL", "ALL"),
    );

  const defaultDepositPercent =
    bookingCatalogRules?.defaultDepositPercent ?? 30;

  useEffect(() => {
    setBookings(dbBookings ?? []);
  }, [dbBookings]);

  // New Booking Modal State
  const [showNewBookingModal, setShowNewBookingModal] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientOrg, setNewClientOrg] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("+234");
  const [newClientType] =
    useState<WholesaleBookingItem["clientType"]>("WHOLESALER");
  const [newChannel, setNewChannel] =
    useState<WholesaleBookingItem["channel"]>("WHATSAPP");
  const [newProductSku, setNewProductSku] = useState(
    products[0]?.skuCode || "SHOE-01",
  );
  const [newQuantity, setNewQuantity] = useState(10);
  const [newTargetDate, setNewTargetDate] = useState("2026-12-05");
  const [newNotes, setNewNotes] = useState("");

  const kpis = useMemo(() => computeBookingsKpis(bookings), [bookings]);

  const statusTabs = useMemo(
    () => buildBookingStatusTabs(bookings),
    [bookings],
  );

  const filteredBookings = useMemo(
    () =>
      filterWholesaleBookings(
        bookings,
        statusFilter,
        searchQuery,
        universalFilter,
      ),
    [bookings, statusFilter, searchQuery, universalFilter],
  );

  const handleUniversalFilterChange = useCallback(
    (next: UniversalRecordFilterState) => {
      setUniversalFilter(next);
      if (next.group !== universalFilter.group) {
        setStatusFilter(next.group);
      }
    },
    [universalFilter.group],
  );

  const {
    saveWholesaleBooking,
    savingWholesaleBooking,
    updateWholesaleBookingStatus,
  } = useBookings({
    onStateChange,
    notifyOnError: true,
  });

  const applyBookingStatusUpdate = useCallback(
    async (
      id: string,
      updates: Partial<WholesaleBookingItem>,
      toastMsg: string,
    ) => {
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, ...updates } : b)),
      );
      notify.success(toastMsg);
      await updateWholesaleBookingStatus(id, updates);
    },
    [updateWholesaleBookingStatus],
  );

  const handleApprove = useCallback(
    (id: string) => {
      void applyBookingStatusUpdate(
        id,
        { status: "CONFIRMED" },
        "Booking approved & saved to PostgreSQL! Client alerted to deposit Monnify escrow.",
      );
    },
    [applyBookingStatusUpdate],
  );

  const handleSimulateDeposit = useCallback(
    (id: string) => {
      const target = bookings.find((b) => b.id === id);
      void applyBookingStatusUpdate(
        id,
        {
          depositPaidNaira: target?.depositRequiredNaira ?? 0,
          depositStatus: "PAID",
          status: "DEPOSIT_PAID",
        },
        "Monnify 30% advance deposit confirmed & stock allocated in PostgreSQL!",
      );
    },
    [bookings, applyBookingStatusUpdate],
  );

  const handleMarkReady = useCallback(
    (id: string) => {
      void applyBookingStatusUpdate(
        id,
        { status: "READY_FOR_DISPATCH" },
        "Order marked Ready for Dispatch in PostgreSQL! Wholesaler notified.",
      );
    },
    [applyBookingStatusUpdate],
  );

  const handleFulfill = useCallback(
    (id: string) => {
      void applyBookingStatusUpdate(
        id,
        { status: "FULFILLED" },
        "Wholesale booking fulfilled and final balance settled in PostgreSQL!",
      );
    },
    [applyBookingStatusUpdate],
  );

  const handleCancel = useCallback(
    (id: string) => {
      void applyBookingStatusUpdate(
        id,
        { status: "CANCELLED" },
        "Booking cancelled and reserved inventory released in PostgreSQL.",
      );
    },
    [applyBookingStatusUpdate],
  );

  const handleCreateBooking = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const prod = products.find((p) => p.skuCode === newProductSku);
      const unitPrice = prod?.basePriceNaira || 25000;
      const totalAmount = unitPrice * newQuantity;
      const depositRequired = Math.round(
        (totalAmount * defaultDepositPercent) / 100,
      );

      const res = await saveWholesaleBooking({
        clientName: newClientName,
        clientOrganization: newClientOrg || undefined,
        clientPhone: newClientPhone,
        clientType: newClientType,
        channel: newChannel,
        productSku: newProductSku,
        productName: prod?.name || "Wholesale Merchandise",
        quantity: Number(newQuantity),
        unitPriceNaira: unitPrice,
        totalAmountNaira: totalAmount,
        depositRequiredNaira: depositRequired,
        targetDeliveryDate: newTargetDate,
        status: "CONFIRMED",
        notes: newNotes || undefined,
      });
      if (!res) return;

      if (res.state.wholesaleBookings) {
        setBookings(res.state.wholesaleBookings);
      }
      setShowNewBookingModal(false);
      setNewClientName("");
      setNewClientOrg("");
      setNewNotes("");
      notify.success(
        `Created wholesale booking ${res.booking.reference} for ${res.booking.clientName} in PostgreSQL!`,
      );
    },
    [
      products,
      newProductSku,
      newQuantity,
      defaultDepositPercent,
      newClientName,
      newClientOrg,
      newClientPhone,
      newClientType,
      newChannel,
      newTargetDate,
      newNotes,
      saveWholesaleBooking,
    ],
  );

  return {
    bookings,
    filteredBookings,
    kpis,
    statusTabs,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    universalFilter,
    handleUniversalFilterChange,
    showNewBookingModal,
    setShowNewBookingModal,
    newClientName,
    setNewClientName,
    newClientOrg,
    setNewClientOrg,
    newClientPhone,
    setNewClientPhone,
    newChannel,
    setNewChannel,
    newProductSku,
    setNewProductSku,
    newQuantity,
    setNewQuantity,
    newTargetDate,
    setNewTargetDate,
    newNotes,
    setNewNotes,
    creatingBooking: savingWholesaleBooking,
    handleApprove,
    handleSimulateDeposit,
    handleMarkReady,
    handleFulfill,
    handleCancel,
    handleCreateBooking,
  };
}
