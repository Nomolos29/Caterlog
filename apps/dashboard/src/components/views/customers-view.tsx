"use client";

import dynamic from "next/dynamic";
import { Button, StatCard, ViewTitleHeading } from "@/components/utility";
import { EmptyState } from "@/components/utility/empty-state";
import { useCustomersState } from "@/hooks/use-customers-state";
import type { CustomersViewProps } from "@/lib/customers/customers-helpers";

const CustomersDirectoryTable = dynamic(
  () =>
    import("@/components/ui/customers/customers-directory-table").then(
      (m) => m.CustomersDirectoryTable,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 rounded-2xl border border-gray-100 bg-white animate-pulse" />
    ),
  },
);

const CustomerDetailPanel = dynamic(
  () =>
    import("@/components/modals/customers/customer-detail-panel").then(
      (m) => m.CustomerDetailPanel,
    ),
  { ssr: false },
);

const AddCustomerModal = dynamic(
  () =>
    import("@/components/modals/customers/add-customer-modal").then(
      (m) => m.AddCustomerModal,
    ),
  { ssr: false },
);

const CustomerBroadcastModal = dynamic(
  () =>
    import("@/components/modals/customers/customer-broadcast-modal").then(
      (m) => m.CustomerBroadcastModal,
    ),
  { ssr: false },
);

export function CustomersView({
  orders,
  dbCustomers = [],
  discounts = [],
  onStateChange,
  onSelectOrder,
  onNavigateToPaymentLinks,
}: CustomersViewProps) {
  const crm = useCustomersState({
    orders,
    dbCustomers,
    onStateChange,
  });

  const { summaryStats } = crm;

  return (
    <div className="space-y-6 sm:space-y-8 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <ViewTitleHeading
          size="lg"
          titleHeading="Customers"
          description="Directory of buyers, purchase history, persistent CRM notes, and direct WhatsApp broadcast campaigns."
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="highlight"
            size="sm"
            onClick={crm.openBroadcastModal}
          >
            📢 Send Broadcast / Recovery Blast
          </Button>
          <Button
            variant="solid"
            size="sm"
            onClick={() => crm.setShowAddCustomerModal(true)}
          >
            + Add Customer
          </Button>
          <Button variant="default" size="sm" onClick={crm.handleExportCSV}>
            ↓ Export CSV
          </Button>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Customers"
          value={summaryStats.totalCustomers}
          subtext={
            summaryStats.totalCustomers === 0
              ? "Awaiting first customer"
              : "Active verified buyers"
          }
        />
        <StatCard
          label="Repeat Buyers"
          value={
            <span className="text-emerald-700">
              {summaryStats.repeatBuyers}
            </span>
          }
          subtext={
            summaryStats.totalCustomers === 0
              ? "0% repeat rate"
              : `${summaryStats.repeatRatePercent}% retention rate`
          }
        />
        <StatCard
          label="Average Lifetime Value"
          value={`₦${summaryStats.averageLtvNaira.toLocaleString()}`}
          subtext={
            summaryStats.totalCustomers === 0
              ? "Awaiting first sale"
              : "Across all order channels"
          }
        />
      </div>

      {/* Customers Content */}
      {crm.customers.length === 0 ? (
        <EmptyState
          badge="Customer Directory"
          icon="👥"
          title="Customer Directory is Empty"
          description="When customers message your connected WhatsApp Business account or purchase through your store link, their profile, phone number, order history, and delivery addresses will automatically populate here."
        />
      ) : (
        <CustomersDirectoryTable
          filteredCustomers={crm.filteredCustomers}
          searchQuery={crm.searchQuery}
          onSearchQueryChange={crm.setSearchQuery}
          selectedTag={crm.selectedTag}
          onSelectedTagChange={crm.setSelectedTag}
          universalFilter={crm.universalFilter}
          onUniversalFilterChange={crm.handleUniversalFilterChange}
          onSelectCustomer={crm.setSelectedCustomerPhone}
          onNavigateToPaymentLinks={onNavigateToPaymentLinks}
        />
      )}

      {/* Lazy-Loaded Modals */}
      {crm.selectedCustomer && (
        <CustomerDetailPanel
          customer={crm.selectedCustomer}
          onClose={() => crm.setSelectedCustomerPhone(null)}
          activeTab={crm.activeTab}
          onTabChange={crm.setActiveTab}
          customerNotes={crm.customerNotes}
          newNoteInput={crm.newNoteInput}
          onNewNoteInputChange={crm.setNewNoteInput}
          savingNote={crm.savingNote}
          onAddNote={crm.handleAddNote}
          onSelectOrder={onSelectOrder}
          onNavigateToPaymentLinks={onNavigateToPaymentLinks}
        />
      )}

      {crm.showAddCustomerModal && (
        <AddCustomerModal
          open={crm.showAddCustomerModal}
          onClose={() => crm.setShowAddCustomerModal(false)}
          name={crm.newCustName}
          onNameChange={crm.setNewCustName}
          phone={crm.newCustPhone}
          onPhoneChange={crm.setNewCustPhone}
          email={crm.newCustEmail}
          onEmailChange={crm.setNewCustEmail}
          address={crm.newCustAddress}
          onAddressChange={crm.setNewCustAddress}
          segment={crm.newCustSegment}
          onSegmentChange={crm.setNewCustSegment}
          note={crm.newCustNote}
          onNoteChange={crm.setNewCustNote}
          saving={crm.savingCustomer}
          onSubmit={crm.handleCreateCustomerSubmit}
        />
      )}

      {crm.showBroadcastModal && (
        <CustomerBroadcastModal
          open={crm.showBroadcastModal}
          onClose={() => crm.setShowBroadcastModal(false)}
          summaryStats={summaryStats}
          discounts={discounts}
          segment={crm.bcastSegment}
          onSegmentChange={crm.setBcastSegment}
          channel={crm.bcastChannel}
          onChannelChange={crm.setBcastChannel}
          message={crm.bcastMessage}
          onMessageChange={crm.setBcastMessage}
          promoCode={crm.bcastPromoCode}
          onPromoCodeChange={crm.setBcastPromoCode}
          includeLink={crm.bcastIncludeLink}
          onIncludeLinkChange={crm.setBcastIncludeLink}
          sending={crm.sendingBroadcast}
          receipt={crm.broadcastReceipt}
          onSubmit={crm.handleSendBroadcastSubmit}
        />
      )}
    </div>
  );
}
