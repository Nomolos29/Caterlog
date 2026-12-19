"use client";

import dynamic from "next/dynamic";
import { Button, ViewTitleHeading } from "@/components/utility";
import { CheckoutPreviewCard } from "@/components/ui/payment-links/checkout-preview-card";
import { usePaymentLinksState } from "@/hooks/use-payment-links-state";
import type { PaymentLinksViewProps } from "@/lib/payment-links/payment-links-helpers";

const PaymentLinksTable = dynamic(
  () =>
    import("@/components/ui/payment-links/payment-links-table").then(
      (m) => m.PaymentLinksTable,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-56 rounded-2xl border border-gray-100 bg-white animate-pulse" />
    ),
  },
);

const MultiItemInvoiceModal = dynamic(
  () =>
    import("@/components/modals/manual-order-creator-modal").then(
      (m) => m.ManualOrderCreatorModal,
    ),
  { ssr: false },
);

export function PaymentLinksView({
  products,
  orders,
  shippingZones = [],
  discounts = [],
  paymentLinks = [],
  vendorName,
  initialCustomerName = "",
  onStateChange,
  onCreatePaymentLink,
  onDeletePaymentLink,
}: PaymentLinksViewProps) {
  const pl = usePaymentLinksState({
    products,
    vendorName,
    initialCustomerName,
    onCreatePaymentLink,
    onDeletePaymentLink,
  });

  return (
    <div className="space-y-6 sm:space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <ViewTitleHeading
          size="lg"
          titleHeading="Create Payment Link"
          description="Generate a secure checkout link with dynamic Monnify virtual account for your customers."
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={() => pl.setShowMultiItemInvoiceModal(true)}
            className="!border-emerald-300 !text-emerald-900 hover:!bg-emerald-50"
          >
            🧾 Multi-Item POS / DM Invoice
          </Button>
          <Button
            variant="highlight"
            size="sm"
            onClick={pl.handleShareWhatsApp}
          >
            Share via WhatsApp
          </Button>
          <Button
            variant="solid"
            size="sm"
            loading={pl.creating}
            loadingText="Generating..."
            onClick={() => void pl.handleCopyLink()}
          >
            {pl.copied ? "✓ Copied to Clipboard!" : "Generate & Copy Link"}
          </Button>
        </div>
      </div>

      {/* Main Grid: Form on Left, Mobile Preview on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 Cols: Form */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-100 p-5 sm:p-8 shadow-2xs space-y-6">
          <h2 className="text-base font-bold text-gray-900">Payment Details</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                Customer Name (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Adewale John"
                value={pl.customerName}
                onChange={(e) => pl.setCustomerName(e.target.value)}
                className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
                Amount (NGN) *
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 text-xs font-bold">
                  ₦
                </span>
                <input
                  type="number"
                  placeholder="0.00"
                  value={pl.amount}
                  onChange={(e) => pl.setAmount(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-xl pl-8 pr-3.5 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500 font-semibold"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
              Select Product (Optional)
            </label>
            <select
              value={pl.selectedProduct}
              onChange={(e) => pl.handleSelectProduct(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
            >
              <option value="">Manual Entry (Custom Amount)</option>
              {products.map((p) => (
                <option key={p.id} value={p.skuCode}>
                  {p.skuCode} — {p.name} ({p.basePriceFormatted})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">
              Description / Notes
            </label>
            <textarea
              rows={3}
              placeholder="Brief description of the payment purpose..."
              value={pl.description}
              onChange={(e) => pl.setDescription(e.target.value)}
              className="w-full bg-white border border-gray-200 rounded-xl p-3 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Generated Link Display */}
          <div className="bg-gray-50 rounded-xl p-3.5 border border-gray-200/80 flex items-center justify-between gap-2">
            <span className="font-mono text-xs text-gray-600 truncate">
              {pl.checkoutUrl}
            </span>
            <button
              type="button"
              onClick={() => void pl.handleCopyLink()}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 whitespace-nowrap px-2 py-1 cursor-pointer"
            >
              {pl.copied ? "✓ Copied" : "Copy"}
            </button>
          </div>
        </div>

        {/* Right 5 Cols: Real-Time Mobile Checkout Preview */}
        <CheckoutPreviewCard
          vendorName={vendorName}
          customerName={pl.customerName}
          selectedProduct={pl.selectedProduct}
          description={pl.description}
          previewFormatted={pl.previewFormatted}
          checkoutStep={pl.checkoutStep}
          onCheckoutStepChange={pl.setCheckoutStep}
        />
      </div>

      {/* Lazy-Loaded Active Payment Links & Recent Invoices Tables */}
      <PaymentLinksTable
        paymentLinks={paymentLinks}
        orders={orders}
        canDelete={Boolean(onDeletePaymentLink)}
        onDeletePaymentLink={pl.handleDeleteLink}
      />

      {/* Lazy-Loaded Multi-Item Invoice Modal */}
      {pl.showMultiItemInvoiceModal && (
        <MultiItemInvoiceModal
          isOpen={pl.showMultiItemInvoiceModal}
          onClose={() => pl.setShowMultiItemInvoiceModal(false)}
          products={products}
          shippingZones={shippingZones}
          discounts={discounts}
          vendorName={vendorName}
          initialCustomerName={pl.customerName}
          onOrderCreated={(_order, nextState) => {
            onStateChange?.(nextState);
          }}
        />
      )}
    </div>
  );
}
