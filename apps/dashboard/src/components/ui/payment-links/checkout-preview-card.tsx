"use client";

import type { CheckoutPreviewStep } from "@/lib/payment-links/payment-links-helpers";

export interface CheckoutPreviewCardProps {
  vendorName: string;
  customerName: string;
  selectedProduct: string;
  description: string;
  previewFormatted: string;
  checkoutStep: CheckoutPreviewStep;
  onCheckoutStepChange: (step: CheckoutPreviewStep) => void;
}

export function CheckoutPreviewCard({
  vendorName,
  customerName,
  selectedProduct,
  description,
  previewFormatted,
  checkoutStep,
  onCheckoutStepChange,
}: CheckoutPreviewCardProps) {
  return (
    <div className="lg:col-span-5 flex flex-col items-center w-full">
      <div className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span>Real-Time Mobile Checkout Preview</span>
      </div>

      {/* Smartphone Frame */}
      <div className="w-[310px] bg-gray-900 rounded-[40px] p-3 shadow-2xl border-4 border-gray-800">
        {/* Speaker & Camera Notch */}
        <div className="w-24 h-4 bg-gray-800 rounded-full mx-auto mb-2" />

        {/* Screen Inner */}
        <div className="bg-white rounded-[32px] p-5 text-center min-h-[440px] flex flex-col justify-between relative overflow-hidden">
          {checkoutStep === "details" && (
            <>
              <div>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center font-bold text-lg mb-2">
                  🛍️
                </div>
                <div className="font-bold text-sm text-gray-900">
                  {vendorName}
                </div>
                <div className="text-[11px] text-gray-400">
                  Requesting Payment
                </div>

                <div className="my-6">
                  <div className="text-[10px] uppercase font-bold text-gray-400">
                    Total Amount
                  </div>
                  <div className="text-2xl font-black text-gray-900 mt-0.5">
                    {previewFormatted}
                  </div>
                </div>

                <div className="border-t border-dashed border-gray-200 pt-3 space-y-1.5 text-xs text-left">
                  <div className="flex justify-between text-gray-500">
                    <span>Customer:</span>
                    <span className="font-medium text-gray-900">
                      {customerName || "Shopper"}
                    </span>
                  </div>
                  <div className="flex justify-between text-gray-500">
                    <span>Item:</span>
                    <span className="font-medium text-gray-900">
                      {selectedProduct || "Custom Payment"}
                    </span>
                  </div>
                  <div className="text-gray-400 text-[11px] italic mt-2 truncate">
                    {description || "No description provided"}
                  </div>
                </div>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => onCheckoutStepChange("transfer")}
                  className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs py-3 rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  Pay with Bank Transfer
                </button>
                <div className="text-[10px] text-gray-400 mt-2 font-semibold">
                  🔒 SECURED BY MONNIFY · NUBAN
                </div>
              </div>
            </>
          )}

          {checkoutStep === "transfer" && (
            <div className="flex flex-col justify-between h-full py-2 text-left">
              <div>
                <div className="text-xs font-bold text-gray-900 text-center mb-1">
                  Transfer to Virtual Account
                </div>
                <div className="text-[11px] text-gray-500 text-center mb-4">
                  Expires in 29:54
                </div>

                <div className="bg-gray-50 rounded-xl p-3 space-y-2 border border-gray-100 text-xs">
                  <div>
                    <div className="text-[10px] text-gray-400 uppercase font-bold">
                      Bank Name
                    </div>
                    <div className="font-bold text-gray-900">Wema Bank</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-gray-400 uppercase font-bold">
                      Account Number
                    </div>
                    <div className="font-mono text-base font-black text-emerald-700 tracking-wider">
                      7821948301
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-gray-400 uppercase font-bold">
                      Account Name
                    </div>
                    <div className="font-semibold text-gray-900">
                      CATERLOG / {vendorName.toUpperCase()}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2 mt-4">
                <button
                  type="button"
                  onClick={() => onCheckoutStepChange("success")}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 rounded-xl shadow-xs transition-colors text-center cursor-pointer"
                >
                  Simulate Transfer Done
                </button>
                <button
                  type="button"
                  onClick={() => onCheckoutStepChange("details")}
                  className="w-full bg-gray-100 text-gray-600 font-semibold text-xs py-2 rounded-xl text-center cursor-pointer"
                >
                  Back
                </button>
              </div>
            </div>
          )}

          {checkoutStep === "success" && (
            <div className="flex flex-col items-center justify-center h-full py-6 text-center">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-black text-2xl mb-3">
                ✓
              </div>
              <div className="font-extrabold text-sm text-gray-900">
                Payment Received!
              </div>
              <div className="text-xs text-gray-500 mt-1">
                {previewFormatted} confirmed via Monnify signed webhook.
              </div>
              <div className="mt-6 w-full">
                <button
                  type="button"
                  onClick={() => onCheckoutStepChange("details")}
                  className="w-full bg-gray-900 text-white font-bold text-xs py-2.5 rounded-xl cursor-pointer"
                >
                  Reset Preview
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      <p className="text-[11px] text-gray-400 mt-3 text-center">
        Interactive preview: Click buttons inside the phone to test.
      </p>
    </div>
  );
}
