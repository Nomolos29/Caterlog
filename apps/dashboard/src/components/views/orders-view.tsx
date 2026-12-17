"use client";

import React, { useMemo } from "react";
import dynamic from "next/dynamic";
import { FilterIcon, ExportIcon, PlusIcon } from "@/components/icons";
import {
  Button,
  TabBar,
  ViewTitleHeading,
  type TabItem,
} from "@/components/utility";
import { EmptyState } from "@/components/utility/empty-state";
import { UniversalRecordFilter } from "@/components/utility/universal-record-filter";
import { OrdersTable } from "@/components/ui/orders/orders-table";
import { useOrdersState } from "@/hooks/use-orders-state";
import {
  ORDER_CHANNEL_OPTIONS,
  ORDER_GROUP_OPTIONS,
  type OrdersViewProps,
} from "@/lib/orders/orders-helpers";

const OrderDetailDrawer = dynamic(
  () => import("@/components/ui/orders/order-detail-drawer"),
  {
    ssr: false,
    loading: () => (
      <div className="p-8 text-center text-xs font-semibold text-gray-400">
        Loading order detail…
      </div>
    ),
  },
);

const PrintWaybillModal = dynamic(
  () => import("@/components/modals/orders/print-waybill-modal"),
  { ssr: false },
);

const OrderRefundModal = dynamic(
  () => import("@/components/modals/orders/order-refund-modal"),
  { ssr: false },
);

const OrderDispatchModal = dynamic(
  () => import("@/components/modals/orders/order-dispatch-modal"),
  { ssr: false },
);

const ShipbubbleCourierModal = dynamic(
  () => import("@/components/modals/orders/shipbubble-courier-modal"),
  { ssr: false },
);

const CourierReceiptModal = dynamic(
  () => import("@/components/modals/orders/courier-receipt-modal"),
  { ssr: false },
);

const OrderAdvancedFilterModal = dynamic(
  () => import("@/components/modals/orders/order-advanced-filter-modal"),
  { ssr: false },
);

const ManualOrderCreatorModal = dynamic(
  () =>
    import("@/components/modals/manual-order-creator-modal").then(
      (mod) => mod.ManualOrderCreatorModal,
    ),
  { ssr: false },
);

export function OrdersView({
  orders,
  products = [],
  shippingZones = [],
  discounts = [],
  selectedOrder,
  vendor,
  workspaceRole = "growth",
  onStateChange,
  initialStatusFilter = "ALL",
  onSelectOrder,
  onSimulateTransfer,
  onMarkDispatched,
  onRefundOrder,
  onNavigateToPayments,
  onNavigateToSettings,
  onOpenTour,
}: OrdersViewProps) {
  const ordersState = useOrdersState({
    orders,
    selectedOrder,
    vendor,
    workspaceRole,
    onStateChange,
    initialStatusFilter,
    onMarkDispatched,
    onRefundOrder,
  });

  const {
    orders: safeOrders,
    filteredOrders,
    counts,
    uniqueOrderZones,
    activeAdvancedFilterCount,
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
    selectedOrderIds,
    toggleSelectOrder,
    toggleSelectAllFiltered,
    clearSelection,
    exportFilteredCsv,
    exportSelectedCsv,
    showManualOrderModal,
    setShowManualOrderModal,
    showPrintModal,
    setShowPrintModal,
    waybillData,
    showFilterModal,
    setShowFilterModal,
    showDispatchModal,
    setShowDispatchModal,
    riderPhoneInput,
    setRiderPhoneInput,
    isDispatching,
    submitDispatch,
    showRefundModal,
    setShowRefundModal,
    refundReasonInput,
    setRefundReasonInput,
    isRefunding,
    submitRefund,
    showShipbubbleModal,
    setShowShipbubbleModal,
    showCourierReceiptModal,
    setShowCourierReceiptModal,
    activeCourierReceipt,
  } = ordersState;

  const statusTabs = useMemo<TabItem<string>[]>(
    () => [
      { id: "ALL", label: "All", badge: counts.ALL },
      {
        id: "PENDING_PAYMENT",
        label: "Pending",
        badge: counts.PENDING_PAYMENT,
      },
      { id: "PAID", label: "Paid", badge: counts.PAID },
      { id: "PROCESSING", label: "Processing", badge: counts.PROCESSING },
      {
        id: "OUT_FOR_DELIVERY",
        label: "Fulfilled / Shipped",
        badge: counts.OUT_FOR_DELIVERY,
      },
      { id: "EXPIRED", label: "Expired", badge: counts.EXPIRED },
    ],
    [counts],
  );

  /* -------------------------------------------------------------------------- */
  /* Screen: Order Detail                                                       */
  /* -------------------------------------------------------------------------- */
  if (selectedOrder) {
    return (
      <>
        <OrderDetailDrawer
          selectedOrder={selectedOrder}
          vendor={vendor}
          ordersState={ordersState}
          onBack={() => onSelectOrder(null)}
          onSimulateTransfer={onSimulateTransfer}
          onNavigateToPayments={onNavigateToPayments}
          onNavigateToSettings={onNavigateToSettings}
        />

        {showPrintModal && (
          <PrintWaybillModal
            isOpen={showPrintModal}
            onClose={() => setShowPrintModal(false)}
            order={selectedOrder}
            waybillData={waybillData}
            vendorBusinessName={vendor?.businessName}
          />
        )}

        {showRefundModal && (
          <OrderRefundModal
            isOpen={showRefundModal}
            onClose={() => setShowRefundModal(false)}
            order={selectedOrder}
            refundReasonInput={refundReasonInput}
            onRefundReasonChange={setRefundReasonInput}
            isRefunding={isRefunding}
            onSubmit={() => void submitRefund()}
          />
        )}

        {showDispatchModal && (
          <OrderDispatchModal
            isOpen={showDispatchModal}
            onClose={() => setShowDispatchModal(false)}
            order={selectedOrder}
            riderPhoneInput={riderPhoneInput}
            onRiderPhoneChange={setRiderPhoneInput}
            isDispatching={isDispatching}
            onSubmit={() => void submitDispatch()}
          />
        )}

        {showShipbubbleModal && (
          <ShipbubbleCourierModal
            isOpen={showShipbubbleModal}
            onClose={() => setShowShipbubbleModal(false)}
            order={selectedOrder}
            vendor={vendor}
            ordersState={ordersState}
          />
        )}

        {showCourierReceiptModal && activeCourierReceipt && (
          <CourierReceiptModal
            isOpen={showCourierReceiptModal}
            onClose={() => setShowCourierReceiptModal(false)}
            order={selectedOrder}
            receipt={activeCourierReceipt}
          />
        )}
      </>
    );
  }

  /* -------------------------------------------------------------------------- */
  /* Screen: Orders List Table                                                  */
  /* -------------------------------------------------------------------------- */
  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <ViewTitleHeading
          size="lg"
          titleHeading="Orders"
          description="Manage and track your business sales and fulfillment."
        />
        <div
          data-tour="orders-header-actions"
          className="flex flex-wrap items-center gap-2 self-start sm:self-center"
        >
          <Button
            variant="solid"
            size="sm"
            leftIcon={<PlusIcon className="w-3.5 h-3.5" />}
            onClick={() => setShowManualOrderModal(true)}
          >
            Record Sale / Create Invoice
          </Button>
          {onOpenTour && (
            <Button
              variant="highlight"
              size="sm"
              onClick={onOpenTour}
              title="Learn how Orders, Waybills & Monnify Escrow work"
            >
              <span>🧭</span>
              <span className="hidden sm:inline">Orders Guide</span>
              <span className="sm:hidden">Guide</span>
            </Button>
          )}
          <Button
            variant="default"
            size="sm"
            leftIcon={<FilterIcon className="w-3.5 h-3.5 text-gray-500" />}
            onClick={() => setShowFilterModal(true)}
          >
            Filter
            {activeAdvancedFilterCount > 0
              ? ` (${activeAdvancedFilterCount})`
              : ""}
          </Button>
          <Button
            variant="default"
            size="sm"
            leftIcon={<ExportIcon className="w-3.5 h-3.5 text-gray-500" />}
            onClick={exportFilteredCsv}
          >
            Export
          </Button>
        </div>
      </div>

      {/* Status Tabs */}
      <div data-tour="orders-status-tabs">
        <TabBar
          tabs={statusTabs}
          activeTab={statusFilter}
          onChange={setStatusFilter}
          variant="underline"
        />
      </div>

      {/* Search & Universal Date/Channel/Group Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[220px] max-w-sm">
          <input
            type="text"
            placeholder="Search by order code, customer name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-3.5 py-2 text-xs border border-gray-200 rounded-xl focus:outline-none focus:border-emerald-600 bg-white"
          />
          {search && (
            <Button variant="ghost" size="xs" onClick={() => setSearch("")}>
              Clear
            </Button>
          )}
        </div>
        <UniversalRecordFilter
          value={universalFilter}
          onChange={(next) => {
            setUniversalFilter(next);
            if (next.group !== universalFilter.group) {
              setStatusFilter(next.group);
            }
          }}
          groupLabel="Order Status"
          channelOptions={ORDER_CHANNEL_OPTIONS}
          groupOptions={ORDER_GROUP_OPTIONS}
        />
      </div>

      {/* Orders Content */}
      {safeOrders.length === 0 ? (
        <EmptyState
          badge="Orders & Settlements"
          icon="🛍️"
          title="No Orders Placed Yet"
          description="When customers send inquiries to your WhatsApp Business number or checkout with your store link, Caterlog will handle stock reservations, invoice delivery, and bank transfer reconciliation automatically."
        >
          <div className="max-w-2xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-left pt-2">
            <div className="p-4 rounded-2xl bg-gray-50/80 border border-gray-100 space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                1. Inbound Chat
              </span>
              <p className="text-xs font-semibold text-gray-900">
                Buyer chats WhatsApp
              </p>
              <p className="text-[11px] text-gray-400 leading-normal">
                Buyer inquires about product stock or replies to your WhatsApp
                status.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-gray-50/80 border border-gray-100 space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                2. Instant NUBAN
              </span>
              <p className="text-xs font-semibold text-gray-900">
                Co-Pilot sends invoice
              </p>
              <p className="text-[11px] text-gray-400 leading-normal">
                AI locks stock for 15 mins and sends dedicated Monnify NUBAN
                transfer account.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-gray-50/80 border border-gray-100 space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full">
                3. Auto Verified
              </span>
              <p className="text-xs font-semibold text-gray-900">
                Order appears here
              </p>
              <p className="text-[11px] text-gray-400 leading-normal">
                Payment reconciles via server webhook; live order streams to
                this table.
              </p>
            </div>
          </div>
        </EmptyState>
      ) : (
        <OrdersTable
          filteredOrders={filteredOrders}
          selectedOrderIds={selectedOrderIds}
          onToggleSelectOrder={toggleSelectOrder}
          onToggleSelectAll={toggleSelectAllFiltered}
          onClearSelection={clearSelection}
          onExportSelected={exportSelectedCsv}
          onSelectOrder={onSelectOrder}
          onSimulateTransfer={onSimulateTransfer}
        />
      )}

      {/* Lazy-loaded Modals */}
      {showFilterModal && (
        <OrderAdvancedFilterModal
          isOpen={showFilterModal}
          onClose={() => setShowFilterModal(false)}
          channelFilter={channelFilter}
          onChannelFilterChange={setChannelFilter}
          dateFilter={dateFilter}
          onDateFilterChange={setDateFilter}
          zoneFilter={zoneFilter}
          onZoneFilterChange={setZoneFilter}
          uniqueOrderZones={uniqueOrderZones}
          onReset={resetAllFilters}
        />
      )}

      {showManualOrderModal && (
        <ManualOrderCreatorModal
          isOpen={showManualOrderModal}
          onClose={() => setShowManualOrderModal(false)}
          products={products}
          shippingZones={shippingZones}
          discounts={discounts}
          vendorName={vendor?.businessName || "Caterlog Store"}
          onOrderCreated={(_order, nextState) => {
            onStateChange?.(nextState);
          }}
        />
      )}
    </div>
  );
}
