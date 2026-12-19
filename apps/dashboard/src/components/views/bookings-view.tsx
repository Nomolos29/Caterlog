"use client";

import dynamic from "next/dynamic";
import {
  Button,
  CopyButton,
  StatCard,
  StatusBadge,
  TabBar,
  ViewTitleHeading,
} from "@/components/utility";
import { ExportIcon, PlusIcon } from "@/components/icons";
import { useBookingsState } from "@/hooks/use-bookings-state";
import type {
  BookingsMainTab,
  BookingsViewProps,
  BookingStatus,
  WholesaleBookingItem,
} from "@/lib/bookings/bookings-helpers";

export type { BookingStatus, WholesaleBookingItem };

const ServiceAppointmentsTab = dynamic(
  () =>
    import("@/components/ui/bookings/service-appointments-tab").then(
      (m) => m.ServiceAppointmentsTab,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 rounded-2xl border border-gray-100 bg-white animate-pulse" />
    ),
  },
);

const BookableServicesTab = dynamic(
  () =>
    import("@/components/ui/bookings/bookable-services-tab").then(
      (m) => m.BookableServicesTab,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 rounded-2xl border border-gray-100 bg-white animate-pulse" />
    ),
  },
);

const AvailabilityWindowsTab = dynamic(
  () =>
    import("@/components/ui/bookings/availability-windows-tab").then(
      (m) => m.AvailabilityWindowsTab,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 rounded-2xl border border-gray-100 bg-white animate-pulse" />
    ),
  },
);

const BookingsTable = dynamic(
  () =>
    import("@/components/ui/bookings/bookings-table").then(
      (m) => m.BookingsTable,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 rounded-2xl border border-gray-100 bg-white animate-pulse" />
    ),
  },
);

const ServiceOfferingModal = dynamic(
  () =>
    import("@/components/modals/bookings/service-offering-modal").then(
      (m) => m.ServiceOfferingModal,
    ),
  { ssr: false },
);

const NewServiceAppointmentModal = dynamic(
  () =>
    import("@/components/modals/bookings/new-service-appointment-modal").then(
      (m) => m.NewServiceAppointmentModal,
    ),
  { ssr: false },
);

const RescheduleAppointmentModal = dynamic(
  () =>
    import("@/components/modals/bookings/reschedule-appointment-modal").then(
      (m) => m.RescheduleAppointmentModal,
    ),
  { ssr: false },
);

const NewWholesaleBookingModal = dynamic(
  () =>
    import("@/components/modals/bookings/new-wholesale-booking-modal").then(
      (m) => m.NewWholesaleBookingModal,
    ),
  { ssr: false },
);

export function BookingsView({
  vendorSlug,
  products,
  dbBookings,
  bookingCatalogRules,
  onStateChange,
  onNavigateToLegalSettings,
  onOpenTour,
}: BookingsViewProps) {
  const bk = useBookingsState({
    vendorSlug,
    products,
    dbBookings,
    bookingCatalogRules,
    onStateChange,
  });

  const storefrontBookingUrl =
    vendorSlug && typeof window !== "undefined"
      ? `${window.location.origin.replace(":3000", ":3001")}/${encodeURIComponent(vendorSlug)}/book`
      : vendorSlug
        ? `/${encodeURIComponent(vendorSlug)}/book`
        : "";

  const isWholesaleTab = bk.activeTab === "wholesale";

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full pb-16">
      {/* Top View Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <ViewTitleHeading
          size="lg"
          titleHeading="Bookings & Service Scheduler"
          description="Manage bookable storefront services, weekly availability & holiday overrides, customer appointments, and advance deposit pre-orders."
        />

        <div className="flex flex-wrap items-center gap-2">
          {storefrontBookingUrl && !isWholesaleTab && (
            <CopyButton
              value={storefrontBookingUrl}
              label="Copy Booking Link"
              copiedLabel="Link Copied!"
              size="sm"
              variant="default"
            />
          )}

          {bk.activeTab === "appointments" && bk.appointments.length > 0 && (
            <Button
              variant="default"
              size="sm"
              leftIcon={<ExportIcon className="w-3.5 h-3.5 text-gray-500" />}
              onClick={bk.handleExportAppointmentsCsv}
            >
              Export CSV
            </Button>
          )}

          {onNavigateToLegalSettings && (
            <Button
              variant="default"
              size="sm"
              onClick={onNavigateToLegalSettings}
            >
              Policies
            </Button>
          )}

          {onOpenTour && (
            <Button variant="highlight" size="sm" onClick={onOpenTour}>
              Guide
            </Button>
          )}

          {bk.activeTab === "appointments" && (
            <Button
              variant="solid"
              size="sm"
              leftIcon={<PlusIcon className="w-3.5 h-3.5" />}
              onClick={bk.openNewAppointmentModal}
            >
              New Appointment
            </Button>
          )}

          {bk.activeTab === "services" && (
            <Button
              variant="solid"
              size="sm"
              leftIcon={<PlusIcon className="w-3.5 h-3.5" />}
              onClick={bk.openCreateServiceModal}
            >
              Add Service
            </Button>
          )}

          {bk.activeTab === "wholesale" && (
            <Button
              variant="solid"
              size="sm"
              leftIcon={<PlusIcon className="w-3.5 h-3.5" />}
              onClick={() => bk.setShowNewBookingModal(true)}
            >
              New Pre-Order Booking
            </Button>
          )}
        </div>
      </div>

      {/* Contextual 4-Card KPI Strip */}
      {!isWholesaleTab ? (
        <div
          data-tour="bookings-kpi-cards"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <StatCard
            label="Upcoming Appointments"
            value={bk.schedulerKpis.upcomingCount}
            icon={<span>🗓️</span>}
            subtext={`${bk.schedulerKpis.todayCount} scheduled for today`}
          />
          <StatCard
            label="Commitment Fees Paid"
            value={
              <span className="text-emerald-700">
                ₦{bk.schedulerKpis.depositsCollectedNaira.toLocaleString()}
              </span>
            }
            icon={<StatusBadge label="Escrow" tone="emerald" />}
            subtext="Verified appointment deposits"
          />
          <StatCard
            label="Awaiting Action"
            value={bk.schedulerKpis.pendingActionCount}
            icon={
              <StatusBadge
                label={`${bk.schedulerKpis.pendingActionCount} pending`}
                tone={
                  bk.schedulerKpis.pendingActionCount > 0
                    ? "warning"
                    : "neutral"
                }
              />
            }
            subtext="Pending confirmation or deposit"
          />
          <StatCard
            label="Bookable Services"
            value={`${bk.schedulerKpis.activeServicesCount} / ${bk.schedulerKpis.totalServicesCount}`}
            icon={<span>✨</span>}
            subtext="Active on storefront /book"
            onClick={() => bk.setActiveTab("services")}
          />
        </div>
      ) : (
        <div
          data-tour="bookings-kpi-cards"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <StatCard
            label="Total Bookings Value"
            value={`₦${bk.kpis.totalPipelineValue.toLocaleString()}`}
            icon={<span>💼</span>}
            subtext="Across pre-order & wholesale orders"
          />
          <StatCard
            label="Deposits in Escrow"
            value={
              <span className="text-emerald-700">
                ₦{bk.kpis.depositsCollected.toLocaleString()}
              </span>
            }
            icon={<StatusBadge label="Monnify" tone="emerald" />}
            subtext="Advance security deposits held"
          />
          <StatCard
            label="Reserved Units"
            value={`${bk.kpis.totalUnitsReserved} units`}
            icon={<span>📦</span>}
            subtext="Locked for confirmed supply"
          />
          <StatCard
            label="Awaiting Approval"
            value={bk.kpis.pendingApprovalCount}
            icon={
              <StatusBadge
                label={`${bk.kpis.pendingApprovalCount} requests`}
                tone={bk.kpis.pendingApprovalCount > 0 ? "warning" : "neutral"}
              />
            }
            subtext="Incoming pre-order / wholesale requests"
          />
        </div>
      )}

      {/* Single Top-Level TabBar */}
      <div data-tour="bookings-tabs">
        <TabBar<BookingsMainTab>
          activeTab={bk.activeTab}
          onChange={bk.setActiveTab}
          tabs={[
            {
              id: "appointments",
              label: "Service Appointments",
              badge: bk.appointments.length,
            },
            {
              id: "services",
              label: "Bookable Services",
              badge: bk.services.length,
            },
            {
              id: "availability",
              label: "Availability & Holidays",
              badge:
                bk.dateOverrides.length > 0
                  ? bk.dateOverrides.length
                  : undefined,
            },
            {
              id: "wholesale",
              label: "Pre-Order & Wholesale",
              badge: bk.bookings.length,
            },
          ]}
        />
      </div>

      {/* Active Tab Content */}
      {bk.activeTab === "appointments" && (
        <ServiceAppointmentsTab
          appointments={bk.appointments}
          filteredAppointments={bk.filteredAppointments}
          paginatedAppointments={bk.paginatedAppointments}
          services={bk.services}
          loading={bk.loadingScheduler}
          updating={bk.updatingSchedulerAppointment}
          totalServerAppointments={bk.totalServerAppointments}
          hasMoreServerAppointments={bk.hasMoreServerAppointments}
          loadingMoreServerAppointments={bk.loadingMoreSchedulerAppointments}
          onLoadOlderAppointments={bk.handleLoadOlderAppointments}
          displayMode={bk.apptDisplayMode}
          onDisplayModeChange={bk.setApptDisplayMode}
          agendaAnchorDate={bk.agendaAnchorDate}
          onAgendaAnchorDateChange={bk.setAgendaAnchorDate}
          searchQuery={bk.apptSearchQuery}
          onSearchQueryChange={bk.setApptSearchQuery}
          dateScope={bk.apptDateScope}
          onDateScopeChange={bk.setApptDateScope}
          serviceFilter={bk.apptServiceFilter}
          onServiceFilterChange={bk.setApptServiceFilter}
          depositFilter={bk.apptDepositFilter}
          onDepositFilterChange={bk.setApptDepositFilter}
          sortBy={bk.apptSortBy}
          onSortByChange={bk.setApptSortBy}
          universalFilter={bk.apptUniversalFilter}
          onUniversalFilterChange={bk.setApptUniversalFilter}
          page={bk.apptPage}
          pageSize={bk.apptPageSize}
          onPageChange={bk.setApptPage}
          onPageSizeChange={bk.setApptPageSize}
          onOpenNewAppointment={bk.openNewAppointmentModal}
          onOpenCreateService={bk.openCreateServiceModal}
          onOpenReschedule={bk.openRescheduleModal}
          getCalendarIcsUrl={bk.getAppointmentCalendarIcsUrl}
          onQuickUpdate={bk.handleAppointmentQuickUpdate}
        />
      )}

      {bk.activeTab === "services" && (
        <BookableServicesTab
          services={bk.services}
          loading={bk.loadingScheduler}
          mutating={bk.savingSchedulerService || bk.deletingSchedulerService}
          onCreateService={bk.openCreateServiceModal}
          onEditService={bk.openEditServiceModal}
          onToggleActive={bk.handleToggleServiceActive}
          onDeleteService={bk.handleDeleteService}
        />
      )}

      {bk.activeTab === "availability" && (
        <AvailabilityWindowsTab
          availability={bk.availabilityDraft}
          onUpdateRule={bk.handleUpdateAvailabilityRule}
          onSaveAvailability={bk.handleSaveAvailability}
          savingAvailability={bk.savingSchedulerAvailability}
          dateOverrides={bk.dateOverrides}
          overrideDraft={bk.dateOverrideDraft}
          onOverrideDraftChange={bk.setDateOverrideDraft}
          onSaveDateOverride={bk.handleSaveDateOverride}
          savingDateOverride={bk.savingSchedulerDateOverride}
          onDeleteDateOverride={bk.handleDeleteDateOverride}
          deletingDateOverride={bk.deletingSchedulerDateOverride}
        />
      )}

      {bk.activeTab === "wholesale" && (
        <BookingsTable
          totalCount={bk.bookings.length}
          filteredBookings={bk.filteredBookings}
          searchQuery={bk.searchQuery}
          onSearchQueryChange={bk.setSearchQuery}
          universalFilter={bk.universalFilter}
          onUniversalFilterChange={bk.handleUniversalFilterChange}
          onApprove={bk.handleApprove}
          onSimulateDeposit={bk.handleSimulateDeposit}
          onMarkReady={bk.handleMarkReady}
          onFulfill={bk.handleFulfill}
          onCancel={bk.handleCancel}
        />
      )}

      {/* Dedicated Lazy-Loaded Modals */}
      {bk.showServiceModal && (
        <ServiceOfferingModal
          open={bk.showServiceModal}
          onClose={() => bk.setShowServiceModal(false)}
          draft={bk.serviceDraft}
          onDraftChange={bk.setServiceDraft}
          submitting={bk.savingSchedulerService}
          onSubmit={bk.handleSaveService}
        />
      )}

      {bk.showNewAppointmentModal && (
        <NewServiceAppointmentModal
          open={bk.showNewAppointmentModal}
          onClose={() => bk.setShowNewAppointmentModal(false)}
          services={bk.services}
          draft={bk.newAppointmentDraft}
          onDraftChange={bk.setNewAppointmentDraft}
          submitting={bk.creatingSchedulerAppointment}
          onSubmit={bk.handleCreateManualAppointment}
        />
      )}

      {bk.rescheduleDraft && (
        <RescheduleAppointmentModal
          open={Boolean(bk.rescheduleDraft)}
          onClose={() => bk.setRescheduleDraft(null)}
          draft={bk.rescheduleDraft}
          onDraftChange={bk.setRescheduleDraft}
          submitting={bk.updatingSchedulerAppointment}
          onSubmit={bk.handleSaveReschedule}
        />
      )}

      {bk.showNewBookingModal && (
        <NewWholesaleBookingModal
          open={bk.showNewBookingModal}
          onClose={() => bk.setShowNewBookingModal(false)}
          products={products}
          clientName={bk.newClientName}
          onClientNameChange={bk.setNewClientName}
          clientOrg={bk.newClientOrg}
          onClientOrgChange={bk.setNewClientOrg}
          clientPhone={bk.newClientPhone}
          onClientPhoneChange={bk.setNewClientPhone}
          channel={bk.newChannel}
          onChannelChange={bk.setNewChannel}
          productSku={bk.newProductSku}
          onProductSkuChange={bk.setNewProductSku}
          quantity={bk.newQuantity}
          onQuantityChange={bk.setNewQuantity}
          targetDate={bk.newTargetDate}
          onTargetDateChange={bk.setNewTargetDate}
          notes={bk.newNotes}
          onNotesChange={bk.setNewNotes}
          submitting={bk.creatingBooking}
          onSubmit={bk.handleCreateBooking}
        />
      )}
    </div>
  );
}
