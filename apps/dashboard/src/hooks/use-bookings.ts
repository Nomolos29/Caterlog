"use client";

import { useCallback, useRef } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation, useAsyncQuery } from "@/hooks/use-async";
import type { VendorState, WholesaleBookingItem } from "@/lib/types";

export type SchedulerBundle = Awaited<ReturnType<typeof api.getVendorScheduler>>;
export type SchedulerServiceItem = SchedulerBundle["services"][number];
export type SchedulerAvailabilityItem = SchedulerBundle["availability"][number];
export type SchedulerDateOverrideItem = SchedulerBundle["dateOverrides"][number];
export type SchedulerAppointmentItem = SchedulerBundle["appointments"][number];

export interface UseBookingsOptions {
  /** Called whenever a booking mutation returns an updated VendorState. */
  onStateChange?: (state: VendorState) => void;
  /** Whether to show default error toasts on failure. Defaults to true. */
  notifyOnError?: boolean;
  /** Enable automatic loading of the vendor's service scheduler bundle. */
  enableScheduler?: boolean;
  /** Dependency key for the scheduler query (e.g. `[vendorId]`). */
  schedulerKey?: unknown[];
}

/**
 * Shared hook centralizing wholesale booking creation, status updates,
 * catalog rules, AND service appointment scheduler management (services,
 * weekly availability windows, holiday/date overrides, and appointments).
 */
export function useBookings(options: UseBookingsOptions = {}) {
  const {
    onStateChange,
    notifyOnError = true,
    enableScheduler = false,
    schedulerKey = ["vendor-scheduler"],
  } = options;

  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;

  // ── Wholesale & Pre-Order Deposit Bookings ─────────────────────────────────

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

  // ── Service & Appointment Scheduler ────────────────────────────────────────

  const schedulerQuery = useAsyncQuery<SchedulerBundle>(schedulerKey, {
    enabled: enableScheduler,
    fetcher: async (signal) =>
      api.getVendorScheduler({ limit: 500, offset: 0, signal }),
  });

  const loadMoreSchedulerAppointmentsMutation = useAsyncMutation(
    async (offset: number, limit?: number) =>
      api.getVendorScheduler({ limit: limit ?? 250, offset }),
    {
      fallbackErrorMessage: "Could not load older appointments.",
      notifyOnError,
    },
  );

  const saveSchedulerServiceMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveSchedulerService>[0]) =>
      api.saveSchedulerService(input),
    {
      fallbackErrorMessage: "Could not save service offering.",
      notifyOnError,
    },
  );

  const deleteSchedulerServiceMutation = useAsyncMutation(
    async (serviceId: string) => api.deleteSchedulerService(serviceId),
    {
      fallbackErrorMessage: "Could not delete service offering.",
      notifyOnError,
    },
  );

  const saveSchedulerAvailabilityMutation = useAsyncMutation(
    async (rules: Parameters<typeof api.saveSchedulerAvailability>[0]) =>
      api.saveSchedulerAvailability(rules),
    {
      fallbackErrorMessage: "Could not save weekly availability.",
      notifyOnError,
    },
  );

  const saveSchedulerDateOverrideMutation = useAsyncMutation(
    async (input: Parameters<typeof api.saveSchedulerDateOverride>[0]) =>
      api.saveSchedulerDateOverride(input),
    {
      fallbackErrorMessage: "Could not save date override.",
      notifyOnError,
    },
  );

  const deleteSchedulerDateOverrideMutation = useAsyncMutation(
    async (idOrDate: string) => api.deleteSchedulerDateOverride(idOrDate),
    {
      fallbackErrorMessage: "Could not delete date override.",
      notifyOnError,
    },
  );

  const createSchedulerAppointmentMutation = useAsyncMutation(
    async (input: Parameters<typeof api.createSchedulerAppointment>[0]) =>
      api.createSchedulerAppointment(input),
    {
      fallbackErrorMessage: "Could not create appointment.",
      notifyOnError,
    },
  );

  const updateSchedulerAppointmentMutation = useAsyncMutation(
    async (
      appointmentIdOrCode: string,
      updates: Parameters<typeof api.updateSchedulerAppointment>[1],
    ) => api.updateSchedulerAppointment(appointmentIdOrCode, updates),
    {
      preventConcurrent: false,
      fallbackErrorMessage: "Could not update appointment.",
      notifyOnError,
    },
  );

  const getAppointmentCalendarIcsUrl = useCallback(
    (bookingCode: string) => api.getAppointmentCalendarIcsUrl(bookingCode),
    [],
  );

  return {
    // Wholesale / Pre-order bookings
    saveWholesaleBooking: saveWholesaleBookingMutation.run,
    savingWholesaleBooking: saveWholesaleBookingMutation.loading,
    updateWholesaleBookingStatus: updateWholesaleBookingStatusMutation.run,
    updatingWholesaleBookingStatus:
      updateWholesaleBookingStatusMutation.loading,
    updateBookingCatalogRules: updateBookingCatalogRulesMutation.run,
    updatingBookingCatalogRules: updateBookingCatalogRulesMutation.loading,

    // Service & Appointment Scheduler
    scheduler: schedulerQuery.data ?? null,
    loadingScheduler: schedulerQuery.loading,
    schedulerError: schedulerQuery.error,
    refetchScheduler: schedulerQuery.refetch,
    loadMoreSchedulerAppointments: loadMoreSchedulerAppointmentsMutation.run,
    loadingMoreSchedulerAppointments:
      loadMoreSchedulerAppointmentsMutation.loading,
    saveSchedulerService: saveSchedulerServiceMutation.run,
    savingSchedulerService: saveSchedulerServiceMutation.loading,
    deleteSchedulerService: deleteSchedulerServiceMutation.run,
    deletingSchedulerService: deleteSchedulerServiceMutation.loading,
    saveSchedulerAvailability: saveSchedulerAvailabilityMutation.run,
    savingSchedulerAvailability: saveSchedulerAvailabilityMutation.loading,
    saveSchedulerDateOverride: saveSchedulerDateOverrideMutation.run,
    savingSchedulerDateOverride: saveSchedulerDateOverrideMutation.loading,
    deleteSchedulerDateOverride: deleteSchedulerDateOverrideMutation.run,
    deletingSchedulerDateOverride: deleteSchedulerDateOverrideMutation.loading,
    createSchedulerAppointment: createSchedulerAppointmentMutation.run,
    creatingSchedulerAppointment: createSchedulerAppointmentMutation.loading,
    updateSchedulerAppointment: updateSchedulerAppointmentMutation.run,
    updatingSchedulerAppointment: updateSchedulerAppointmentMutation.loading,
    getAppointmentCalendarIcsUrl,
  };
}
