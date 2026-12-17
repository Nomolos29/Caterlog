"use client";

import React from "react";
import type { OrderItem, VendorProfile } from "@/lib/types";
import type { OrdersState } from "@/hooks/use-orders-state";
import { Button, ModalShell } from "@/components/utility";

interface ShipbubbleCourierModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: OrderItem;
  vendor?: VendorProfile;
  ordersState: OrdersState;
}

export function ShipbubbleCourierModal({
  isOpen,
  onClose,
  order,
  vendor,
  ordersState,
}: ShipbubbleCourierModalProps) {
  const {
    isPremiumTier,
    sbDeliveryAddress,
    setSbDeliveryAddress,
    sbWeightPreset,
    setSbWeightPreset,
    sbCustomWeightKg,
    setSbCustomWeightKg,
    sbFetchingRates,
    sbRatesError,
    sbCouriers,
    sbCheapestId,
    sbFastestId,
    sbSelectedCourier,
    setSbSelectedCourier,
    sbBooking,
    fetchShipbubbleQuotes,
    bookShipbubbleCourier,
  } = ordersState;

  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      badge={
        isPremiumTier
          ? "Pro Multi-Carrier & Manual Weight"
          : "Standard Preset"
      }
      title={`🚚 Ship with Courier (Shipbubble) · Order #${order.shortCode}`}
      subtitle="Compare live Shipbubble courier rates, book official pickup, and generate the courier shipping receipt."
      size="lg"
      footer={
        <div className="flex flex-wrap items-center justify-between gap-3 w-full">
          <div className="text-[11px] text-gray-500">
            {sbSelectedCourier ? (
              <>
                Selected:{" "}
                <span className="font-bold text-gray-900">
                  {sbSelectedCourier.courier_name} (₦
                  {Math.round(sbSelectedCourier.total).toLocaleString()})
                </span>
              </>
            ) : (
              "Select a courier above to generate shipment label & receipt"
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button variant="default" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="solid"
              size="sm"
              loading={sbBooking}
              disabled={sbBooking || !sbSelectedCourier}
              onClick={() => void bookShipbubbleCourier()}
            >
              🧾 Book Courier &amp; Get Official Receipt
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Delivery Address & Package Weight Controls */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl border border-gray-200 text-xs">
          <div className="space-y-1.5">
            <label className="block font-bold text-gray-700">
              Customer Delivery Address
            </label>
            <input
              type="text"
              value={sbDeliveryAddress}
              onChange={(e) => setSbDeliveryAddress(e.target.value)}
              placeholder="e.g. 25 Allen Avenue, Ikeja, Lagos"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg bg-white text-xs text-gray-900 focus:outline-none focus:border-emerald-600"
            />
            <p className="text-[11px] text-gray-500">
              Pickup:{" "}
              <span className="font-semibold text-gray-700">
                {vendor?.shipbubbleConfig?.pickupAddress ||
                  "14 Admiralty Way, Lekki Phase 1, Lagos"}
              </span>
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="block font-bold text-gray-700">
                Package Weight &amp; Box
              </label>
              {!isPremiumTier && (
                <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                  Manual kg: Premium Only
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: "SMALL_BAG" as const, label: "Small Bag", sub: "0.5 kg" },
                { id: "SHOEBOX" as const, label: "Shoebox", sub: "1.5 kg" },
                { id: "CARTON" as const, label: "Carton", sub: "5.0 kg" },
              ].map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setSbWeightPreset(preset.id);
                    void fetchShipbubbleQuotes(
                      order.shortCode,
                      sbDeliveryAddress,
                      preset.id,
                    );
                  }}
                  className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                    sbWeightPreset === preset.id
                      ? "border-emerald-600 bg-emerald-50/70 text-emerald-950 font-bold"
                      : "border-gray-200 bg-white text-gray-700 hover:border-gray-300"
                  }`}
                >
                  <div className="text-[11px] font-bold">{preset.label}</div>
                  <div className="text-[10px] text-gray-500">{preset.sub}</div>
                </button>
              ))}
            </div>

            {isPremiumTier ? (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSbWeightPreset("CUSTOM")}
                  className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${
                    sbWeightPreset === "CUSTOM"
                      ? "border-indigo-600 bg-indigo-50 text-indigo-900"
                      : "border-gray-200 bg-white text-gray-700"
                  }`}
                >
                  Manual Weight (kg):
                </button>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="100"
                  value={sbCustomWeightKg}
                  onChange={(e) => {
                    setSbCustomWeightKg(e.target.value);
                    setSbWeightPreset("CUSTOM");
                  }}
                  className="w-24 px-2.5 py-1.5 border border-gray-200 rounded-lg bg-white text-xs font-mono font-bold text-gray-900"
                />
                <Button
                  variant="dark"
                  size="xs"
                  onClick={() =>
                    void fetchShipbubbleQuotes(
                      order.shortCode,
                      sbDeliveryAddress,
                      sbWeightPreset,
                      Number(sbCustomWeightKg) || 1.5,
                    )
                  }
                >
                  Refresh Quotes
                </Button>
              </div>
            ) : (
              <div className="pt-1 flex justify-end">
                <Button
                  variant="dark"
                  size="xs"
                  onClick={() =>
                    void fetchShipbubbleQuotes(
                      order.shortCode,
                      sbDeliveryAddress,
                      sbWeightPreset,
                    )
                  }
                >
                  Refresh Quotes
                </Button>
              </div>
            )}
          </div>
        </div>

        {sbRatesError && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {sbRatesError}
          </div>
        )}

        {/* Courier Rate Cards */}
        <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
          {sbFetchingRates ? (
            <div className="py-10 text-center space-y-2">
              <div className="w-6 h-6 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <div className="text-xs font-semibold text-gray-700">
                Fetching live multi-courier quotes from Shipbubble...
              </div>
            </div>
          ) : sbCouriers.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-500">
              No courier quotes loaded yet. Click Refresh Quotes above.
            </div>
          ) : (
            sbCouriers.map((c) => {
              const isSelected =
                sbSelectedCourier?.courier_id === c.courier_id &&
                sbSelectedCourier?.service_code === c.service_code;
              const isCheapest = sbCheapestId === c.courier_id;
              const isFastest = sbFastestId === c.courier_id;
              return (
                <div
                  key={`${c.courier_id}-${c.service_code}`}
                  onClick={() => setSbSelectedCourier(c)}
                  className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    isSelected
                      ? "border-2 border-emerald-600 bg-emerald-50/40 shadow-2xs"
                      : "border-gray-200 hover:border-gray-300 bg-white"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center text-base font-bold text-gray-700">
                      🚚
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-gray-900">
                          {c.courier_name}
                        </span>
                        {isCheapest && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-900">
                            Cheapest
                          </span>
                        )}
                        {isFastest && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-900">
                            Fastest
                          </span>
                        )}
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-gray-100 text-gray-600 uppercase">
                          {c.service_type}
                        </span>
                      </div>
                      <div className="text-[11px] text-gray-500 mt-0.5">
                        Pickup: {c.pickup_eta} · Delivery:{" "}
                        <span className="font-semibold text-gray-700">
                          {c.delivery_eta}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="text-sm font-black text-gray-900">
                      ₦{Math.round(c.total).toLocaleString()}
                    </div>
                    <div className="text-[10px] text-gray-400">
                      incl. ₦{Math.round(c.vat || 0)} VAT
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </ModalShell>
  );
}

export default ShipbubbleCourierModal;
