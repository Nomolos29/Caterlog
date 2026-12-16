"use client";

import React from "react";
import dynamic from "next/dynamic";
import { useNetworkState } from "@/hooks/use-network-state";
import type {
  NetworkTabId,
  NetworkViewProps,
} from "@/lib/network/network-helpers";
import { Button, TabBar, ViewTitleHeading, type TabItem } from "../utility";

export type { NetworkTabId, NetworkViewProps } from "@/lib/network/network-helpers";

function TabSkeleton() {
  return (
    <div className="bg-white rounded-3xl border border-gray-100 p-10 text-xs text-gray-400 animate-pulse">
      Loading network module...
    </div>
  );
}

const MySuppliersTab = dynamic(
  () => import("../ui/network/my-suppliers-tab"),
  { ssr: false, loading: TabSkeleton },
);
const SupplierCatalogBrowserTab = dynamic(
  () => import("../ui/network/supplier-catalog-browser-tab"),
  { ssr: false, loading: TabSkeleton },
);
const FindSuppliersDirectoryTab = dynamic(
  () => import("../ui/network/find-suppliers-directory-tab"),
  { ssr: false, loading: TabSkeleton },
);
const MyResellersTab = dynamic(
  () => import("../ui/network/my-resellers-tab"),
  { ssr: false, loading: TabSkeleton },
);

const MirrorResultModal = dynamic(
  () => import("../modals/network/mirror-result-modal"),
  { ssr: false },
);
const ResellerProfileModal = dynamic(
  () => import("../modals/network/reseller-profile-modal"),
  { ssr: false },
);
const SupplierMessageModal = dynamic(
  () => import("../modals/network/supplier-message-modal"),
  { ssr: false },
);
const IncompatibleShippingModal = dynamic(
  () => import("../modals/network/incompatible-shipping-modal"),
  { ssr: false },
);
const DirectSupplierBookingModal = dynamic(
  () => import("../modals/network/direct-supplier-booking-modal"),
  { ssr: false },
);

export function NetworkView(props: NetworkViewProps) {
  const {
    workspaceRole = "growth",
    resellerMirrors = [],
    availableBalanceNaira = 0,
    onOpenTour,
  } = props;

  const net = useNetworkState(props);

  const tabs: TabItem<NetworkTabId>[] = [
    ...(net.showResellersTab
      ? [
          {
            id: "my-resellers" as const,
            label: "My Resellers",
            badge: resellerMirrors.length,
          },
        ]
      : []),
    {
      id: "my-suppliers",
      label: "My Suppliers",
      badge: net.connectedSuppliers.length,
    },
    {
      id: "find-suppliers",
      label: "Find Suppliers (Directory)",
    },
    ...(net.activeTab === "supplier-catalog" && net.selectedSupplier
      ? [
          {
            id: "supplier-catalog" as const,
            label: `${net.selectedSupplier.name} · All Products`,
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-6 sm:space-y-8 max-w-7xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <ViewTitleHeading
          size="lg"
          titleHeading={
            net.isPro
              ? "My Resellers & Distribution Network"
              : net.isGrowth
                ? "Wholesale Network (Resellers & Suppliers)"
                : "Supplier Network & Wholesale Directory"
          }
          description={
            net.isPro
              ? "Manage your network of independent retailers, mirror your catalog with custom split rules, and track subaccount settlements."
              : net.isGrowth
                ? "Manage both your downstream dropshipper network and upstream wholesale suppliers with dynamic Monnify split settlements."
                : "Partner with verified Nigerian wholesale importers, mirror live product stock, and split payments via Monnify."
          }
        />

        <div className="flex items-center gap-2 shrink-0">
          {onOpenTour && (
            <Button
              variant="highlight"
              size="md"
              onClick={onOpenTour}
              leftIcon={<span>🧭</span>}
              title="Learn how Reseller Networks &amp; Supplier Sourcing work"
            >
              <span className="hidden sm:inline">Network Guide</span>
              <span className="sm:hidden">Guide</span>
            </Button>
          )}
          {net.activeTab === "supplier-catalog" && (
            <Button
              variant="solid"
              size="md"
              loading={net.mirroring}
              loadingText="Mirroring..."
              onClick={() => void net.handleMirrorSelected()}
            >
              Publish ({net.selectedProductSkus.length}) to My Store
            </Button>
          )}
        </div>
      </div>

      {/* Main Tab Strip */}
      <div data-tour="network-tabs">
        <TabBar
          tabs={tabs}
          activeTab={net.activeTab}
          onChange={net.setActiveTab}
          variant="underline"
        />
      </div>

      {/* Active Tab View */}
      {net.activeTab === "my-suppliers" && (
        <MySuppliersTab
          connectedSuppliers={net.connectedSuppliers}
          onFindSuppliers={() => net.setActiveTab("find-suppliers")}
          onViewSupplierCatalog={net.handleViewSupplierCatalog}
        />
      )}

      {net.activeTab === "supplier-catalog" && (
        <SupplierCatalogBrowserTab
          selectedSupplier={net.selectedSupplier}
          workspaceRole={workspaceRole}
          resellerState={net.resellerState}
          deliverable={
            net.selectedSupplier
              ? net.isSupplierDeliverable(net.selectedSupplier)
              : true
          }
          catalogProducts={net.catalogProducts}
          uniqueCategories={net.uniqueCategories}
          selectedProductSkus={net.selectedProductSkus}
          catalogSearch={net.catalogSearch}
          onChangeCatalogSearch={net.setCatalogSearch}
          catalogCategory={net.catalogCategory}
          onChangeCatalogCategory={net.setCatalogCategory}
          mirroring={net.mirroring}
          onBackToSuppliers={() => net.setActiveTab("my-suppliers")}
          onFindSuppliers={() => net.setActiveTab("find-suppliers")}
          onOpenMessageModal={() => net.setSupplierMsgModal(true)}
          onOpenIncompatibleModal={net.setIncompatibleModalSup}
          onMirrorSelected={() => void net.handleMirrorSelected()}
          onToggleSelectSku={net.toggleSelectSku}
          onSelectAllInCatalog={net.handleSelectAllInCatalog}
          onOpenBookingModal={net.openSupplierBookingModal}
        />
      )}

      {net.activeTab === "find-suppliers" && (
        <FindSuppliersDirectoryTab
          filteredSuppliers={net.filteredDirectorySuppliers}
          directorySearch={net.directorySearch}
          onChangeSearch={net.setDirectorySearch}
          directoryShippingFilter={net.directoryShippingFilter}
          onChangeShippingFilter={net.setDirectoryShippingFilter}
          resellerState={net.resellerState}
          onChangeResellerState={net.setResellerState}
          resellerLga={net.resellerLga}
          onChangeResellerLga={net.setResellerLga}
          isSupplierDeliverable={net.isSupplierDeliverable}
          onViewSupplierCatalog={net.handleViewSupplierCatalog}
        />
      )}

      {net.activeTab === "my-resellers" && (
        <MyResellersTab
          resellerMirrors={resellerMirrors}
          inviteEmail={net.inviteEmail}
          onChangeInviteEmail={net.setInviteEmail}
          inviteSent={net.inviteSent}
          onSendInvite={net.handleSendResellerInvite}
          pendingInvites={net.pendingInvites}
          onSelectReseller={net.setSelectedReseller}
        />
      )}

      {/* Lazy-Loaded Modals */}
      {net.mirrorModal && (
        <MirrorResultModal
          modal={net.mirrorModal}
          onClose={() => net.setMirrorModal(null)}
          onConfirm={net.handleConfirmMirrorModal}
        />
      )}

      {net.selectedReseller && (
        <ResellerProfileModal
          reseller={net.selectedReseller}
          onClose={() => net.setSelectedReseller(null)}
        />
      )}

      {net.supplierMsgModal && net.selectedSupplier && (
        <SupplierMessageModal
          open={net.supplierMsgModal}
          supplier={net.selectedSupplier}
          messageText={net.supplierMsgText}
          onChangeMessage={net.setSupplierMsgText}
          onClose={() => net.setSupplierMsgModal(false)}
        />
      )}

      {net.incompatibleModalSup && (
        <IncompatibleShippingModal
          supplier={net.incompatibleModalSup}
          resellerState={net.resellerState}
          onClose={() => net.setIncompatibleModalSup(null)}
        />
      )}

      {net.bookingTarget && (
        <DirectSupplierBookingModal
          bookingTarget={net.bookingTarget}
          bookingStep={net.bookingStep}
          onChangeStep={net.setBookingStep}
          bookingPayMethod={net.bookingPayMethod}
          onChangePayMethod={net.setBookingPayMethod}
          bookingCardNumber={net.bookingCardNumber}
          onChangeCardNumber={net.setBookingCardNumber}
          bookingCardExpiry={net.bookingCardExpiry}
          onChangeCardExpiry={net.setBookingCardExpiry}
          bookingCardCvv={net.bookingCardCvv}
          onChangeCardCvv={net.setBookingCardCvv}
          bookingQty={net.bookingQty}
          onChangeQty={net.setBookingQty}
          bookingDate={net.bookingDate}
          onChangeDate={net.setBookingDate}
          bookingNotes={net.bookingNotes}
          onChangeNotes={net.setBookingNotes}
          bookingPaymentRef={net.bookingPaymentRef}
          onChangePaymentRef={net.setBookingPaymentRef}
          bookingInvoiceCode={net.bookingInvoiceCode}
          bookingPaymentConfirmed={net.bookingPaymentConfirmed}
          onChangePaymentConfirmed={net.setBookingPaymentConfirmed}
          availableBalanceNaira={availableBalanceNaira}
          submitting={net.submittingBooking}
          onProceedToPayment={net.handleProceedToBookingPayment}
          onSubmitBooking={net.handleSubmitSupplierBooking}
          onClose={() => net.setBookingTarget(null)}
        />
      )}
    </div>
  );
}
