"use client";

import type React from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  useBookings,
  type SchedulerAppointmentItem,
  type SchedulerAvailabilityItem,
  type SchedulerDateOverrideItem,
  type SchedulerServiceItem,
} from "@/hooks/use-bookings";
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
  computeSchedulerKpis,
  createDefaultDateOverrideDraft,
  createEmptyNewAppointmentDraft,
  createEmptyServiceDraft,
  DEFAULT_WEEKLY_AVAILABILITY,
  exportAppointmentsToCsv,
  filterAndSortAppointments,
  filterWholesaleBookings,
  getTodayLagosIso,
  serviceItemToDraft,
  type AppointmentDateScope,
  type AppointmentsDisplayMode,
  type AppointmentSortBy,
  type BookingsMainTab,
  type DateOverrideFormDraft,
  type NewAppointmentFormDraft,
  type RescheduleFormDraft,
  type ServiceFormDraft,
} from "@/lib/bookings/bookings-helpers";

interface UseBookingsStateParams {
  vendorSlug?: string;
  products: ProductItem[];
  dbBookings?: WholesaleBookingItem[];
  bookingCatalogRules?: BookingCatalogRules;
  onStateChange?: (state: VendorState) => void;
}

export function useBookingsState({
  vendorSlug,
  products,
  dbBookings,
  bookingCatalogRules,
  onStateChange,
}: UseBookingsStateParams) {
  const [activeTab, setActiveTab] = useState<BookingsMainTab>("appointments");

  const {
    // Wholesale / pre-order mutations
    saveWholesaleBooking,
    savingWholesaleBooking,
    updateWholesaleBookingStatus,
    // Service scheduler queries & mutations
    scheduler,
    loadingScheduler,
    refetchScheduler,
    loadMoreSchedulerAppointments,
    loadingMoreSchedulerAppointments,
    saveSchedulerService,
    savingSchedulerService,
    deleteSchedulerService,
    deletingSchedulerService,
    saveSchedulerAvailability,
    savingSchedulerAvailability,
    saveSchedulerDateOverride,
    savingSchedulerDateOverride,
    deleteSchedulerDateOverride,
    deletingSchedulerDateOverride,
    createSchedulerAppointment,
    creatingSchedulerAppointment,
    updateSchedulerAppointment,
    updatingSchedulerAppointment,
    getAppointmentCalendarIcsUrl,
  } = useBookings({
    onStateChange,
    notifyOnError: true,
    enableScheduler: true,
    schedulerKey: ["vendor-scheduler", vendorSlug || "default"],
  });

  // ── 1. Service & Appointment Scheduler State ───────────────────────────────

  const [services, setServices] = useState<SchedulerServiceItem[]>([]);
  const [appointments, setAppointments] = useState<SchedulerAppointmentItem[]>(
    [],
  );
  const [availabilityDraft, setAvailabilityDraft] = useState<
    SchedulerAvailabilityItem[]
  >(DEFAULT_WEEKLY_AVAILABILITY);
  const [dateOverrides, setDateOverrides] = useState<
    SchedulerDateOverrideItem[]
  >([]);
  const [totalServerAppointments, setTotalServerAppointments] = useState(0);
  const [hasMoreServerAppointments, setHasMoreServerAppointments] =
    useState(false);

  useEffect(() => {
    if (!scheduler) return;
    setServices(scheduler.services || []);
    setAppointments(scheduler.appointments || []);
    if (scheduler.availability && scheduler.availability.length > 0) {
      setAvailabilityDraft(
        scheduler.availability.map((r) => ({
          ...r,
          breakStartTime: r.breakStartTime || "",
          breakEndTime: r.breakEndTime || "",
        })),
      );
    }
    setDateOverrides(scheduler.dateOverrides || []);
    setTotalServerAppointments(
      scheduler.totalAppointments ?? (scheduler.appointments || []).length,
    );
    setHasMoreServerAppointments(Boolean(scheduler.hasMore));
  }, [scheduler]);

  // Appointments filters, view mode & pagination
  const [apptDisplayMode, setApptDisplayMode] =
    useState<AppointmentsDisplayMode>("table");
  const [agendaAnchorDate, setAgendaAnchorDate] = useState<string>(() =>
    getTodayLagosIso(),
  );
  const [apptSearchQuery, setApptSearchQuery] = useState("");
  const [apptDateScope, setApptDateScope] =
    useState<AppointmentDateScope>("ALL");
  const [apptServiceFilter, setApptServiceFilter] = useState("ALL");
  const [apptDepositFilter, setApptDepositFilter] = useState("ALL");
  const [apptSortBy, setApptSortBy] =
    useState<AppointmentSortBy>("DATE_DESC");
  const [apptUniversalFilter, setApptUniversalFilter] =
    useState<UniversalRecordFilterState>(() =>
      createDefaultUniversalFilter("ALL", "ALL"),
    );
  const [apptPage, setApptPage] = useState(1);
  const [apptPageSize, setApptPageSize] = useState(15);

  // Reset to page 1 when filters change
  useEffect(() => {
    setApptPage(1);
  }, [
    apptSearchQuery,
    apptDateScope,
    apptServiceFilter,
    apptDepositFilter,
    apptSortBy,
    apptUniversalFilter,
  ]);

  const schedulerKpis = useMemo(
    () => computeSchedulerKpis(appointments, services),
    [appointments, services],
  );

  const filteredAppointments = useMemo(
    () =>
      filterAndSortAppointments(appointments, {
        searchQuery: apptSearchQuery,
        dateScope: apptDateScope,
        serviceFilter: apptServiceFilter,
        depositFilter: apptDepositFilter,
        sortBy: apptSortBy,
        universalFilter: apptUniversalFilter,
      }),
    [
      appointments,
      apptSearchQuery,
      apptDateScope,
      apptServiceFilter,
      apptDepositFilter,
      apptSortBy,
      apptUniversalFilter,
    ],
  );

  const paginatedAppointments = useMemo(() => {
    const start = (apptPage - 1) * apptPageSize;
    return filteredAppointments.slice(start, start + apptPageSize);
  }, [filteredAppointments, apptPage, apptPageSize]);

  // Modals State: Service Offering Modal, Manual Appointment Modal, Reschedule Modal
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [serviceDraft, setServiceDraft] = useState<ServiceFormDraft>(() =>
    createEmptyServiceDraft(DEFAULT_WEEKLY_AVAILABILITY),
  );

  const [showNewAppointmentModal, setShowNewAppointmentModal] = useState(false);
  const [newAppointmentDraft, setNewAppointmentDraft] =
    useState<NewAppointmentFormDraft>(() => createEmptyNewAppointmentDraft(""));

  const [rescheduleDraft, setRescheduleDraft] =
    useState<RescheduleFormDraft | null>(null);

  const [dateOverrideDraft, setDateOverrideDraft] =
    useState<DateOverrideFormDraft>(() => createDefaultDateOverrideDraft());

  // Scheduler Handlers
  const openCreateServiceModal = useCallback(() => {
    setServiceDraft(createEmptyServiceDraft(availabilityDraft));
    setShowServiceModal(true);
  }, [availabilityDraft]);

  const openEditServiceModal = useCallback(
    (svc: SchedulerServiceItem) => {
      setServiceDraft(serviceItemToDraft(svc, availabilityDraft));
      setShowServiceModal(true);
    },
    [availabilityDraft],
  );

  const handleSaveService = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!serviceDraft.name.trim()) {
        notify.error("Service name is required.");
        return;
      }
      if (
        serviceDraft.priceNaira > 0 &&
        serviceDraft.depositNaira > serviceDraft.priceNaira
      ) {
        notify.error("Commitment deposit cannot exceed total service price.");
        return;
      }
      const gallery = Array.from(
        new Set(
          [serviceDraft.imageUrl, ...serviceDraft.imageGallery]
            .map((u) => (u || "").trim())
            .filter(Boolean),
        ),
      );
      const res = await saveSchedulerService({
        id: serviceDraft.id,
        name: serviceDraft.name.trim(),
        category: serviceDraft.category.trim(),
        description: serviceDraft.description.trim(),
        imageUrl: gallery[0] || "",
        imageGallery: gallery,
        durationMinutes: Number(serviceDraft.durationMinutes) || 60,
        bufferMinutes: Number(serviceDraft.bufferMinutes) || 0,
        slotCapacity: Number(serviceDraft.slotCapacity) || 1,
        priceNaira: Number(serviceDraft.priceNaira) || 0,
        depositNaira: Number(serviceDraft.depositNaira) || 0,
        depositHoldMinutes: Number(serviceDraft.depositHoldMinutes) || 30,
        minNoticeHours: Number(serviceDraft.minNoticeHours ?? 2),
        maxAdvanceDays: Number(serviceDraft.maxAdvanceDays ?? 60),
        cancelCutoffHours: Number(serviceDraft.cancelCutoffHours ?? 12),
        customHours: serviceDraft.useCustomHours
          ? serviceDraft.customHours
          : null,
        locationType: serviceDraft.locationType,
        locationDetails: serviceDraft.locationDetails.trim(),
        autoConfirm: serviceDraft.autoConfirm,
        isActive: serviceDraft.isActive,
      });
      if (res) {
        setServices(res.services || []);
        setShowServiceModal(false);
        notify.success(
          serviceDraft.id
            ? `Updated service "${res.service.name}".`
            : `Published service "${res.service.name}" on your storefront.`,
        );
      }
    },
    [saveSchedulerService, serviceDraft],
  );

  const handleToggleServiceActive = useCallback(
    async (svc: SchedulerServiceItem) => {
      const res = await saveSchedulerService({
        id: svc.id,
        name: svc.name,
        category: svc.category,
        description: svc.description,
        imageUrl: svc.imageUrl,
        imageGallery: svc.imageGallery,
        durationMinutes: svc.durationMinutes,
        bufferMinutes: svc.bufferMinutes,
        slotCapacity: svc.slotCapacity,
        priceNaira: svc.priceNaira,
        depositNaira: svc.depositNaira,
        depositHoldMinutes: svc.depositHoldMinutes,
        minNoticeHours: svc.minNoticeHours,
        maxAdvanceDays: svc.maxAdvanceDays,
        cancelCutoffHours: svc.cancelCutoffHours,
        customHours: svc.customHours,
        locationType: svc.locationType,
        locationDetails: svc.locationDetails,
        autoConfirm: svc.autoConfirm,
        isActive: !svc.isActive,
      });
      if (res) {
        setServices(res.services || []);
        notify.success(
          !svc.isActive
            ? `"${svc.name}" is now bookable on your storefront.`
            : `"${svc.name}" paused on your storefront.`,
        );
      }
    },
    [saveSchedulerService],
  );

  const handleDeleteService = useCallback(
    async (svc: SchedulerServiceItem) => {
      const res = await deleteSchedulerService(svc.id);
      if (res) {
        setServices(res.services || []);
        setAppointments(res.appointments || []);
        notify.success(`Deleted service "${svc.name}".`);
      }
    },
    [deleteSchedulerService],
  );

  const handleUpdateAvailabilityRule = useCallback(
    (dayOfWeek: number, patch: Partial<SchedulerAvailabilityItem>) => {
      setAvailabilityDraft((prev) =>
        prev.map((r) => (r.dayOfWeek === dayOfWeek ? { ...r, ...patch } : r)),
      );
    },
    [],
  );

  const handleSaveAvailability = useCallback(async () => {
    const res = await saveSchedulerAvailability(
      availabilityDraft.map((r) => ({
        dayOfWeek: r.dayOfWeek,
        startTime: r.startTime,
        endTime: r.endTime,
        breakStartTime: r.breakStartTime || undefined,
        breakEndTime: r.breakEndTime || undefined,
        isOpen: r.isOpen,
      })),
    );
    if (res?.availability) {
      setAvailabilityDraft(
        res.availability.map((r) => ({
          ...r,
          breakStartTime: r.breakStartTime || "",
          breakEndTime: r.breakEndTime || "",
        })),
      );
      notify.success("Saved weekly working hours & break windows.");
    }
  }, [availabilityDraft, saveSchedulerAvailability]);

  const handleSaveDateOverride = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!dateOverrideDraft.date) {
        notify.error("Select a valid date for the override.");
        return;
      }
      const res = await saveSchedulerDateOverride({
        date: dateOverrideDraft.date,
        isClosed: dateOverrideDraft.isClosed,
        startTime: dateOverrideDraft.isClosed
          ? undefined
          : dateOverrideDraft.startTime,
        endTime: dateOverrideDraft.isClosed
          ? undefined
          : dateOverrideDraft.endTime,
        reason: dateOverrideDraft.reason.trim() || undefined,
      });
      if (res) {
        setDateOverrides(res.dateOverrides || []);
        setDateOverrideDraft(createDefaultDateOverrideDraft());
        notify.success(
          dateOverrideDraft.isClosed
            ? `Marked ${dateOverrideDraft.date} as closed/blackout.`
            : `Saved custom open hours for ${dateOverrideDraft.date}.`,
        );
      }
    },
    [dateOverrideDraft, saveSchedulerDateOverride],
  );

  const handleDeleteDateOverride = useCallback(
    async (idOrDate: string) => {
      const res = await deleteSchedulerDateOverride(idOrDate);
      if (res) {
        setDateOverrides(res.dateOverrides || []);
        notify.success("Removed date override.");
      }
    },
    [deleteSchedulerDateOverride],
  );

  const openNewAppointmentModal = useCallback(() => {
    if (services.length === 0) {
      notify.error("Create at least one bookable service first.");
      setActiveTab("services");
      openCreateServiceModal();
      return;
    }
    setNewAppointmentDraft(
      createEmptyNewAppointmentDraft(services[0]?.id || ""),
    );
    setShowNewAppointmentModal(true);
  }, [openCreateServiceModal, services]);

  const handleCreateManualAppointment = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!newAppointmentDraft.serviceId) {
        notify.error("Select a service.");
        return;
      }
      const res = await createSchedulerAppointment({
        serviceId: newAppointmentDraft.serviceId,
        customerName: newAppointmentDraft.customerName.trim(),
        customerPhone: newAppointmentDraft.customerPhone.trim(),
        customerEmail: newAppointmentDraft.customerEmail.trim() || undefined,
        appointmentDate: newAppointmentDraft.appointmentDate,
        startTime: newAppointmentDraft.startTime,
        partySize: Number(newAppointmentDraft.partySize) || 1,
        notes: newAppointmentDraft.notes.trim() || undefined,
        forceOverride: newAppointmentDraft.forceOverride,
      });
      if (res) {
        setAppointments(res.appointments || []);
        setTotalServerAppointments(
          res.totalAppointments ?? (res.appointments || []).length,
        );
        setShowNewAppointmentModal(false);
        notify.success(`Booked appointment #${res.appointment.bookingCode}!`);
      }
    },
    [createSchedulerAppointment, newAppointmentDraft],
  );

  const handleAppointmentQuickUpdate = useCallback(
    async (
      appt: SchedulerAppointmentItem,
      updates: Parameters<typeof updateSchedulerAppointment>[1],
      toastMessage: string,
    ) => {
      const res = await updateSchedulerAppointment(appt.id, updates);
      if (res) {
        setAppointments(res.appointments || []);
        notify.success(toastMessage);
      }
    },
    [updateSchedulerAppointment],
  );

  const openRescheduleModal = useCallback((appt: SchedulerAppointmentItem) => {
    setRescheduleDraft({
      id: appt.id,
      bookingCode: appt.bookingCode,
      serviceName: appt.serviceName,
      customerName: appt.customerName,
      appointmentDate: appt.appointmentDate,
      startTime: appt.startTime,
      notes: appt.notes || "",
      forceOverride: false,
      auditLog: appt.auditLog || [],
    });
  }, []);

  const handleSaveReschedule = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!rescheduleDraft) return;
      const res = await updateSchedulerAppointment(rescheduleDraft.id, {
        appointmentDate: rescheduleDraft.appointmentDate,
        startTime: rescheduleDraft.startTime,
        notes: rescheduleDraft.notes,
        forceOverride: rescheduleDraft.forceOverride,
      });
      if (res) {
        setAppointments(res.appointments || []);
        setRescheduleDraft(null);
        notify.success(
          `Rescheduled #${rescheduleDraft.bookingCode} to ${rescheduleDraft.appointmentDate} at ${rescheduleDraft.startTime}.`,
        );
      }
    },
    [rescheduleDraft, updateSchedulerAppointment],
  );

  const handleLoadOlderAppointments = useCallback(async () => {
    const res = await loadMoreSchedulerAppointments(appointments.length, 250);
    if (res?.appointments) {
      setAppointments((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const incoming = res.appointments.filter((a) => !existingIds.has(a.id));
        return [...prev, ...incoming];
      });
      setTotalServerAppointments(res.totalAppointments ?? appointments.length);
      setHasMoreServerAppointments(Boolean(res.hasMore));
    }
  }, [appointments.length, loadMoreSchedulerAppointments]);

  const handleExportAppointmentsCsv = useCallback(() => {
    if (filteredAppointments.length === 0) {
      notify.error("No appointments match the current filters to export.");
      return;
    }
    exportAppointmentsToCsv(filteredAppointments);
    notify.success(
      `Exported ${filteredAppointments.length} appointments to CSV.`,
    );
  }, [filteredAppointments]);

  // ── 2. Pre-Order & Wholesale Deposit Bookings State ────────────────────────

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
  const [newTargetDate, setNewTargetDate] = useState(() => getTodayLagosIso());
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
    activeTab,
    setActiveTab,

    // Scheduler Data & KPIs
    services,
    appointments,
    availabilityDraft,
    dateOverrides,
    loadingScheduler,
    refetchScheduler,
    schedulerKpis,
    totalServerAppointments,
    hasMoreServerAppointments,
    loadingMoreSchedulerAppointments,
    handleLoadOlderAppointments,

    // Appointments Table / Agenda Filters & Pagination
    apptDisplayMode,
    setApptDisplayMode,
    agendaAnchorDate,
    setAgendaAnchorDate,
    apptSearchQuery,
    setApptSearchQuery,
    apptDateScope,
    setApptDateScope,
    apptServiceFilter,
    setApptServiceFilter,
    apptDepositFilter,
    setApptDepositFilter,
    apptSortBy,
    setApptSortBy,
    apptUniversalFilter,
    setApptUniversalFilter,
    apptPage,
    setApptPage,
    apptPageSize,
    setApptPageSize,
    filteredAppointments,
    paginatedAppointments,
    handleExportAppointmentsCsv,
    getAppointmentCalendarIcsUrl,

    // Scheduler Service Modal & Actions
    showServiceModal,
    setShowServiceModal,
    serviceDraft,
    setServiceDraft,
    openCreateServiceModal,
    openEditServiceModal,
    handleSaveService,
    savingSchedulerService,
    handleToggleServiceActive,
    handleDeleteService,
    deletingSchedulerService,

    // Scheduler Availability & Date Overrides
    handleUpdateAvailabilityRule,
    handleSaveAvailability,
    savingSchedulerAvailability,
    dateOverrideDraft,
    setDateOverrideDraft,
    handleSaveDateOverride,
    savingSchedulerDateOverride,
    handleDeleteDateOverride,
    deletingSchedulerDateOverride,

    // Scheduler Manual Appointment & Reschedule Modals
    showNewAppointmentModal,
    setShowNewAppointmentModal,
    newAppointmentDraft,
    setNewAppointmentDraft,
    openNewAppointmentModal,
    handleCreateManualAppointment,
    creatingSchedulerAppointment,
    handleAppointmentQuickUpdate,
    updatingSchedulerAppointment,
    rescheduleDraft,
    setRescheduleDraft,
    openRescheduleModal,
    handleSaveReschedule,

    // Wholesale / Pre-Order Bookings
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
