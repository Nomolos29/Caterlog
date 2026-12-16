"use client";

import React from "react";
import type {
  BookingPayMethod,
  BookingStep,
  BookingTarget,
} from "@/lib/network/network-helpers";
import { Button, ModalShell, StepWizard } from "../../utility";

export interface DirectSupplierBookingModalProps {
  bookingTarget: BookingTarget | null;
  bookingStep: BookingStep;
  onChangeStep: (step: BookingStep) => void;
  bookingPayMethod: BookingPayMethod;
  onChangePayMethod: (method: BookingPayMethod) => void;
  bookingCardNumber: string;
  onChangeCardNumber: (value: string) => void;
  bookingCardExpiry: string;
  onChangeCardExpiry: (value: string) => void;
  bookingCardCvv: string;
  onChangeCardCvv: (value: string) => void;
  bookingQty: number;
  onChangeQty: (value: number) => void;
  bookingDate: string;
  onChangeDate: (value: string) => void;
  bookingNotes: string;
  onChangeNotes: (value: string) => void;
  bookingPaymentRef: string;
  onChangePaymentRef: (value: string) => void;
  bookingInvoiceCode: string;
  bookingPaymentConfirmed: boolean;
  onChangePaymentConfirmed: (value: boolean) => void;
  availableBalanceNaira: number;
  submitting: boolean;
  onProceedToPayment: (e: React.FormEvent) => void;
  onSubmitBooking: (e: React.FormEvent) => void;
  onClose: () => void;
}

export function DirectSupplierBookingModal({
  bookingTarget,
  bookingStep,
  onChangeStep,
  bookingPayMethod,
  onChangePayMethod,
  bookingCardNumber,
  onChangeCardNumber,
  bookingCardExpiry,
  onChangeCardExpiry,
  bookingCardCvv,
  onChangeCardCvv,
  bookingQty,
  onChangeQty,
  bookingDate,
  onChangeDate,
  bookingNotes,
  onChangeNotes,
  bookingPaymentRef,
  onChangePaymentRef,
  bookingInvoiceCode,
  bookingPaymentConfirmed,
  onChangePaymentConfirmed,
  availableBalanceNaira,
  submitting,
  onProceedToPayment,
  onSubmitBooking,
  onClose,
}: DirectSupplierBookingModalProps) {
  if (!bookingTarget) return null;

  const { supplier, product } = bookingTarget;
  const minMoq = Math.max(
    1,
    product.moq || supplier.wholesaleTerms.moqWholesale || 1,
  );
  const depositPct = product.bookingDepositPercent ?? 30;
  const leadDays = Math.max(1, product.bookingLeadTimeDays ?? 7);
  const minDateStr = new Date(Date.now() + leadDays * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const totalValue = product.wholesaleCost * bookingQty;
  const depositDue = Math.round((totalValue * depositPct) / 100);
  const hasEnoughWallet = availableBalanceNaira >= depositDue;

  const canSubmitPayment =
    !submitting &&
    !(bookingPayMethod === "WALLET_BALANCE" && !hasEnoughWallet) &&
    !(
      bookingPayMethod === "BANK_TRANSFER" &&
      (!bookingPaymentConfirmed || bookingPaymentRef.trim().length < 5)
    );

  return (
    <ModalShell
      open={Boolean(bookingTarget)}
      onClose={onClose}
      size="lg"
      badge="Supplier Advance Booking"
      title={product.name}
      subtitle={`Supplier: ${supplier.name} · Wholesale Unit Cost: ₦${product.wholesaleCost.toLocaleString()}`}
      footer={
        bookingStep === "DETAILS" ? (
          <>
            <Button variant="default" size="md" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="supplier-booking-details-form"
              variant="solid"
              size="md"
            >
              Proceed to Escrow Payment →
            </Button>
          </>
        ) : (
          <div className="flex items-center justify-between w-full gap-2">
            <Button
              variant="default"
              size="md"
              onClick={() => onChangeStep("DETAILS")}
              disabled={submitting}
            >
              ← Back
            </Button>
            <Button
              type="submit"
              form="supplier-booking-payment-form"
              variant="solid"
              size="md"
              loading={submitting}
              loadingText="Processing Payment..."
              disabled={!canSubmitPayment}
            >
              Pay ₦{depositDue.toLocaleString()} &amp; Confirm Booking ✓
            </Button>
          </div>
        )
      }
    >
      <div className="space-y-5 text-xs">
        <StepWizard
          steps={[
            { id: "DETAILS", label: "Booking Details" },
            { id: "PAYMENT", label: "Escrow Deposit Payment" },
          ]}
          currentStep={bookingStep}
          onStepClick={(stepId) => {
            if (stepId === "DETAILS") onChangeStep("DETAILS");
          }}
        />

        {/* Supplier Enforced Rules Summary */}
        <div className="grid grid-cols-3 gap-2.5 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 text-center">
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-500">
              Min. Order (MOQ)
            </div>
            <div className="text-sm font-black text-slate-900 mt-0.5">
              {minMoq} units
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-500">
              Escrow Deposit
            </div>
            <div className="text-sm font-black text-emerald-700 mt-0.5">
              {depositPct}%
            </div>
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase text-slate-500">
              Lead Time
            </div>
            <div className="text-sm font-black text-slate-900 mt-0.5">
              {leadDays} days
            </div>
          </div>
        </div>

        {bookingStep === "DETAILS" ? (
          <form
            id="supplier-booking-details-form"
            onSubmit={onProceedToPayment}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  Quantity to Book *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={bookingQty === 0 ? "" : String(bookingQty)}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/\D/g, "");
                    onChangeQty(raw === "" ? 0 : Number(raw));
                  }}
                  placeholder={`Min ${minMoq}`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 font-bold text-gray-900"
                />
                {bookingQty > 0 && bookingQty < minMoq && (
                  <p className="text-[10px] font-bold text-rose-600 mt-1">
                    Minimum order quantity is {minMoq} units.
                  </p>
                )}
              </div>
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  Target Delivery Date *
                </label>
                <input
                  type="date"
                  required
                  min={minDateStr}
                  value={bookingDate}
                  onChange={(e) => onChangeDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 font-bold text-gray-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-gray-700 mb-1">
                Customization / Delivery Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={bookingNotes}
                onChange={(e) => onChangeNotes(e.target.value)}
                placeholder="Specify preferred colors, sizes, packaging, or delivery instructions..."
                className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-gray-900"
              />
            </div>

            <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1">
              <div className="text-[11px] font-semibold text-emerald-900">
                Total Value: ₦{totalValue.toLocaleString()}
              </div>
              <div className="text-xs font-black text-emerald-800">
                {depositPct >= 100
                  ? "Required Full Payment (100%)"
                  : `Required Upfront Escrow Deposit (${depositPct}%)`}
                : ₦{depositDue.toLocaleString()}
              </div>
              <p className="text-[10px] text-emerald-700">
                🔒 Booking cannot be confirmed until the specified upfront
                payment is completed.
              </p>
            </div>
          </form>
        ) : (
          <form
            id="supplier-booking-payment-form"
            onSubmit={onSubmitBooking}
            className="space-y-4"
          >
            <div className="p-4 rounded-2xl bg-slate-900 text-white flex items-center justify-between gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">
                  Step 2 of 2 ·{" "}
                  {depositPct >= 100
                    ? "Full Payment"
                    : `${depositPct}% Upfront Deposit`}
                </div>
                <div className="text-2xl font-black text-white mt-0.5">
                  ₦{depositDue.toLocaleString()}
                </div>
              </div>
              <div className="text-right text-[11px] text-slate-300">
                <div className="font-mono text-emerald-300">
                  {bookingInvoiceCode}
                </div>
                <div>{supplier.name}</div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    id: "WALLET_BALANCE",
                    icon: "💰",
                    label: "Business Balance",
                  },
                  {
                    id: "CARD",
                    icon: "💳",
                    label: "Debit / Credit Card",
                  },
                  {
                    id: "BANK_TRANSFER",
                    icon: "🏦",
                    label: "Bank Transfer",
                  },
                ] as const
              ).map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => onChangePayMethod(pm.id)}
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                    bookingPayMethod === pm.id
                      ? "border-emerald-600 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-600 font-extrabold"
                      : "border-gray-200 bg-white text-gray-600 hover:border-gray-300 font-semibold"
                  }`}
                >
                  <div className="text-base">{pm.icon}</div>
                  <div className="text-[10px] mt-0.5 leading-tight">
                    {pm.label}
                  </div>
                </button>
              ))}
            </div>

            {bookingPayMethod === "WALLET_BALANCE" && (
              <div
                className={`p-3.5 rounded-2xl border space-y-1.5 ${
                  hasEnoughWallet
                    ? "bg-emerald-50/70 border-emerald-200 text-emerald-950"
                    : "bg-rose-50 border-rose-200 text-rose-900"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>Available Business Balance:</span>
                  <span className="font-black">
                    ₦{availableBalanceNaira.toLocaleString()}
                  </span>
                </div>
                <p className="text-[11px]">
                  {hasEnoughWallet
                    ? `✓ Instant 1-click deduction of ₦${depositDue.toLocaleString()} from your Caterlog revenue wallet into supplier escrow.`
                    : `Insufficient balance for ₦${depositDue.toLocaleString()}. Switch to Debit/Credit Card or Bank Transfer above.`}
                </p>
              </div>
            )}

            {bookingPayMethod === "CARD" && (
              <div className="space-y-3 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80">
                <div>
                  <label className="block text-[11px] font-bold text-gray-700 mb-1">
                    Card Number *
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={bookingCardNumber}
                    onChange={(e) =>
                      onChangeCardNumber(
                        e.target.value
                          .replace(/\D/g, "")
                          .slice(0, 16)
                          .replace(/(\d{4})(?=\d)/g, "$1 "),
                      )
                    }
                    placeholder="5399 4100 0000 0000"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white font-mono text-xs text-gray-900"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      Expiry (MM/YY) *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={5}
                      value={bookingCardExpiry}
                      onChange={(e) => onChangeCardExpiry(e.target.value)}
                      placeholder="08/28"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white font-mono text-xs text-gray-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-gray-700 mb-1">
                      CVV *
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      required
                      maxLength={4}
                      value={bookingCardCvv}
                      onChange={(e) =>
                        onChangeCardCvv(
                          e.target.value.replace(/\D/g, "").slice(0, 4),
                        )
                      }
                      placeholder="•••"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white font-mono text-xs text-gray-900"
                    />
                  </div>
                </div>
              </div>
            )}

            {bookingPayMethod === "BANK_TRANSFER" && (
              <div className="space-y-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] space-y-0.5 text-slate-700">
                  <div>
                    Account: <strong>{supplier.name} (Caterlog Escrow)</strong>
                  </div>
                  <div>
                    Subaccount:{" "}
                    <strong className="font-mono">
                      {supplier.subAccountCode || "Monnify Escrow Desk"}
                    </strong>{" "}
                    · Ref:{" "}
                    <strong className="font-mono text-emerald-700">
                      {bookingInvoiceCode}
                    </strong>
                  </div>
                </div>
                <input
                  type="text"
                  required
                  minLength={5}
                  value={bookingPaymentRef}
                  onChange={(e) => onChangePaymentRef(e.target.value)}
                  placeholder="Enter bank transfer reference..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 font-mono text-xs text-gray-900"
                />
                <label className="flex items-start gap-2 text-[11px] text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bookingPaymentConfirmed}
                    onChange={(e) => onChangePaymentConfirmed(e.target.checked)}
                    className="mt-0.5 rounded text-emerald-600 cursor-pointer"
                  />
                  <span>
                    I confirm I transferred{" "}
                    <strong>₦{depositDue.toLocaleString()}</strong>.
                  </span>
                </label>
              </div>
            )}
          </form>
        )}
      </div>
    </ModalShell>
  );
}

export default DirectSupplierBookingModal;
