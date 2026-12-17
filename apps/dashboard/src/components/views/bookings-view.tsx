"use client";

import dynamic from "next/dynamic";
import {
  Button,
  StatCard,
  StatusBadge,
  TabBar,
  ViewTitleHeading,
} from "@/components/utility";
import { useBookingsState } from "@/hooks/use-bookings-state";
import type {
  BookingsViewProps,
  BookingStatus,
  WholesaleBookingItem,
} from "@/lib/bookings/bookings-helpers";

export type { BookingStatus, WholesaleBookingItem };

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

const NewWholesaleBookingModal = dynamic(
  () =>
    import("@/components/modals/bookings/new-wholesale-booking-modal").then(
      (m) => m.NewWholesaleBookingModal,
    ),
  { ssr: false },
);

export function BookingsView({
  products,
  dbBookings,
  bookingCatalogRules,
  onStateChange,
  onNavigateToLegalSettings,
  onOpenTour,
}: BookingsViewProps) {
  const bk = useBookingsState({
    products,
    dbBookings,
    bookingCatalogRules,
    onStateChange,
  });

  return (
    <div className="space-y-6 max-w-7xl mx-auto w-full pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <ViewTitleHeading
          size="lg"
          titleHeading="Wholesale & Reseller Bookings"
          description="Track bulk bookings, verify Monnify advance escrow deposits, and coordinate wholesale fulfillment."
        />

        <div className="flex flex-wrap items-center gap-2">
          {onNavigateToLegalSettings && (
            <Button
              variant="default"
              size="sm"
              onClick={onNavigateToLegalSettings}
              title="Configure Wholesale Booking Policy & Legal Terms in Settings"
            >
              <span>⚖️</span>
              <span>Legal &amp; Booking Policies</span>
            </Button>
          )}
          {onOpenTour && (
            <Button
              variant="highlight"
              size="sm"
              onClick={onOpenTour}
              title="Learn how Wholesale Bookings & Monnify Escrow work"
            >
              <span>🧭</span>
              <span className="hidden sm:inline">Bookings Guide</span>
              <span className="sm:hidden">Guide</span>
            </Button>
          )}
          <Button
            variant="solid"
            size="sm"
            onClick={() => bk.setShowNewBookingModal(true)}
          >
            + New Wholesale Booking
          </Button>
        </div>
      </div>

      {/* 4 Financial & Inventory KPI Cards */}
      <div
        data-tour="bookings-kpi-cards"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <StatCard
          label="Total Bookings Value"
          value={`₦${bk.kpis.totalPipelineValue.toLocaleString()}`}
          icon={<span>💼</span>}
          subtext="Across wholesale & network orders"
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
          subtext="Locked for confirmed wholesale supply"
        />
        <StatCard
          label="Awaiting Approval"
          value={bk.kpis.pendingApprovalCount}
          icon={
            <StatusBadge
              label={`${bk.kpis.pendingApprovalCount} requests`}
              tone={bk.kpis.pendingApprovalCount > 0 ? "warning" : "neutral"}
              className={
                bk.kpis.pendingApprovalCount > 0 ? "animate-pulse" : undefined
              }
            />
          }
          subtext="Incoming wholesaler bookings"
        />
      </div>

      {/* Booking Status Tabs */}
      <div data-tour="bookings-tabs">
        <TabBar
          activeTab={bk.statusFilter}
          onChange={bk.setStatusFilter}
          tabs={bk.statusTabs}
        />
      </div>

      {/* Lazy-Loaded Bookings Table */}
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

      {/* Lazy-Loaded New Booking Modal */}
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
