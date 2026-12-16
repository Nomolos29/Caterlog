"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { api } from "@/lib/api";
import type {
  ShippingZoneItem,
  VendorProfile,
  VendorState,
} from "@/lib/types";
import { Button, DataTable, StatusBadge, type DataTableColumn } from "../../../utility";
import { notify } from "../../../utility/feedback-provider";

const AddShippingZoneModal = dynamic(
  () => import("../../../modals/settings/add-shipping-zone-modal"),
  { ssr: false },
);

export interface SettingsShippingTabProps {
  vendor: VendorProfile;
  isHighestTier: boolean;
  shippingZones: ShippingZoneItem[];
  onStateChange?: (state: VendorState) => void;
  onAddShippingZone: (name: string, feeNaira: number) => Promise<boolean>;
  onDeleteShippingZone: (code: number) => Promise<boolean>;
}

const CARRIERS = [
  {
    code: "test_1_courier",
    name: "Bubble Express",
    tag: "Same-Day Express · On-Demand",
  },
  {
    code: "test_2_courier",
    name: "Richard Express (GIGL)",
    tag: "Nationwide & Waybill · 1-2 Days",
  },
  {
    code: "test_3_courier",
    name: "Millie Express (Fez Fast)",
    tag: "Economy Next-Day · 12-36 Hours",
  },
  {
    code: "kwik",
    name: "Kwik Delivery",
    tag: "Metro Bike Dispatch · 2-4 Hours",
  },
  {
    code: "dhl",
    name: "DHL Express",
    tag: "Priority & Interstate · Tracked",
  },
  {
    code: "red_star",
    name: "Red Star Express",
    tag: "Heavy Cargo & Waybill",
  },
];

export function SettingsShippingTab({
  vendor,
  isHighestTier,
  shippingZones,
  onStateChange,
  onAddShippingZone,
  onDeleteShippingZone,
}: SettingsShippingTabProps) {
  const sbCfg = vendor.shipbubbleConfig ?? {
    pickupAddress: "14 Admiralty Way, Lekki Phase 1, Lagos, Nigeria",
    pickupAddressCode: 871341691,
    pickupFormattedAddress:
      "Road 14 Admiralty Wy, Lekki Phase I, Lagos 106104, Lagos, Nigeria",
    defaultCategoryId: 74794423,
    defaultWeightPreset: "SHOEBOX" as const,
    customWeightKg: 1.5,
    selectedCarriers: ["test_1_courier"],
    autoBookOnPaid: false,
    liveCheckoutRatesEnabled: true,
  };

  const [sbPickupAddress, setSbPickupAddress] = useState(sbCfg.pickupAddress);
  const [sbAddressCode, setSbAddressCode] = useState<number | undefined>(
    sbCfg.pickupAddressCode,
  );
  const [sbFormattedAddress, setSbFormattedAddress] = useState(
    sbCfg.pickupFormattedAddress || "",
  );
  const [sbValidatingAddr, setSbValidatingAddr] = useState(false);
  const [sbSelectedCarriers, setSbSelectedCarriers] = useState<string[]>(
    sbCfg.selectedCarriers?.length ? sbCfg.selectedCarriers : ["test_1_courier"],
  );
  const [sbWeightPreset, setSbWeightPreset] = useState<
    "SMALL_BAG" | "SHOEBOX" | "CARTON" | "CUSTOM"
  >(sbCfg.defaultWeightPreset);
  const [sbCustomWeightKg, setSbCustomWeightKg] = useState<string>(
    String(sbCfg.customWeightKg ?? 1.5),
  );
  const [sbAutoBookOnPaid, setSbAutoBookOnPaid] = useState<boolean>(
    isHighestTier ? Boolean(sbCfg.autoBookOnPaid) : false,
  );
  const [sbLiveCheckoutRates, setSbLiveCheckoutRates] = useState<boolean>(
    sbCfg.liveCheckoutRatesEnabled ?? true,
  );
  const [sbSavingConfig, setSbSavingConfig] = useState(false);

  const [addZoneModalOpen, setAddZoneModalOpen] = useState(false);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState("40000");
  const [freeShippingActive, setFreeShippingActive] = useState(true);
  const [pickupEnabled, setPickupEnabled] = useState(true);
  const [pickupHubAddress, setPickupHubAddress] = useState(
    "Ikeja Fulfillment Hub, 14 Allen Avenue, Ikeja, Lagos",
  );
  const [defaultCourier, setDefaultCourier] = useState(
    "In-house Dispatch & Gokada",
  );
  const [courierPhone, setCourierPhone] = useState("+234 803 999 1234");
  const [shippingSavedToast, setShippingSavedToast] = useState<string | null>(
    null,
  );

  const showToast = (msg: string) => {
    setShippingSavedToast(msg);
    setTimeout(() => setShippingSavedToast(null), 4000);
  };

  const handleValidatePickupAddress = async () => {
    setSbValidatingAddr(true);
    try {
      const res = await api.validateShipbubblePickupAddress(sbPickupAddress);
      setSbAddressCode(res.validated.address_code);
      setSbFormattedAddress(res.validated.formatted_address);
      if (onStateChange && res.state) {
        onStateChange(res.state);
      }
      showToast(
        `✓ Shipbubble Pickup Address Validated (Code: #${res.validated.address_code})`,
      );
    } catch (err) {
      notify.error(
        err instanceof Error
          ? err.message
          : "Failed to validate pickup address with Shipbubble.",
      );
    } finally {
      setSbValidatingAddr(false);
    }
  };

  const handleToggleShipbubbleCarrier = (serviceCode: string) => {
    if (!isHighestTier) {
      setSbSelectedCarriers([serviceCode]);
      return;
    }
    setSbSelectedCarriers((prev) => {
      if (prev.includes(serviceCode)) {
        return prev.length > 1 ? prev.filter((c) => c !== serviceCode) : prev;
      }
      return [...prev, serviceCode];
    });
  };

  const handleSaveShipbubbleConfig = async () => {
    setSbSavingConfig(true);
    try {
      const res = await api.updateShipbubbleConfig({
        pickupAddress: sbPickupAddress,
        pickupAddressCode: sbAddressCode,
        pickupFormattedAddress: sbFormattedAddress,
        selectedCarriers: isHighestTier
          ? sbSelectedCarriers
          : sbSelectedCarriers.slice(0, 1),
        defaultWeightPreset:
          !isHighestTier && sbWeightPreset === "CUSTOM"
            ? "SHOEBOX"
            : sbWeightPreset,
        customWeightKg: Number(sbCustomWeightKg) || 1.5,
        autoBookOnPaid: isHighestTier ? sbAutoBookOnPaid : false,
        liveCheckoutRatesEnabled: sbLiveCheckoutRates,
      });
      if (onStateChange && res.state) {
        onStateChange(res.state);
      }
      showToast("✓ Shipbubble Courier & Receipt Settings Saved.");
    } catch (err) {
      notify.error(
        err instanceof Error
          ? err.message
          : "Failed to save Shipbubble configuration.",
      );
    } finally {
      setSbSavingConfig(false);
    }
  };

  const handleDeleteZone = async (code: number) => {
    const ok = await onDeleteShippingZone(code);
    if (ok) showToast("✓ Shipping zone removed.");
  };

  const zoneColumns: DataTableColumn<ShippingZoneItem>[] = [
    {
      key: "code",
      header: "Code",
      cellClassName: "font-mono text-gray-500 font-semibold",
      render: (z) => `#${z.code}`,
    },
    {
      key: "name",
      header: "Zone Coverage",
      cellClassName: "font-bold text-gray-900",
      render: (z) => z.name,
    },
    {
      key: "fee",
      header: "Delivery Fee",
      cellClassName: "font-bold text-emerald-700",
      render: (z) => z.feeFormatted,
    },
    {
      key: "speed",
      header: "Estimated Speed",
      cellClassName: "text-gray-600",
      render: (z) =>
        z.code === 1
          ? "Same Day / 24h"
          : z.code === 2
            ? "24 - 48 Hours"
            : "2 - 4 Business Days",
    },
    {
      key: "status",
      header: "Status",
      render: () => <StatusBadge label="Active" tone="success" dot />,
    },
    {
      key: "action",
      header: "Action",
      align: "right",
      render: (z) => (
        <Button
          variant="danger-outline"
          size="xs"
          onClick={() => void handleDeleteZone(z.code)}
        >
          Delete
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button
          variant="solid"
          size="md"
          onClick={() => setAddZoneModalOpen(true)}
        >
          + Add Shipping Zone
        </Button>
      </div>

      {shippingSavedToast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold rounded-xl flex items-center gap-2">
          <span>✓</span>
          <span>{shippingSavedToast}</span>
        </div>
      )}

      {/* Section 0: Shipbubble Multi-Courier & Official Courier Receipt Integration */}
      <div className="bg-white rounded-2xl border-2 border-emerald-200 p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-lg">🚚</span>
              <h3 className="text-base font-bold text-gray-900">
                Shipbubble Multi-Courier &amp; Official Receipt Integration
              </h3>
              <StatusBadge
                label="CONNECTED · SANDBOX API"
                tone="success"
                dot
                pulse
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Book official couriers, issue carrier shipping receipts, and
              automatically release Monnify escrow funds on verified courier
              delivery.
            </p>
          </div>
          <Button
            variant="solid"
            size="md"
            loading={sbSavingConfig}
            loadingText="Saving..."
            onClick={() => void handleSaveShipbubbleConfig()}
            className="self-start sm:self-center shrink-0"
          >
            Save Shipbubble Config
          </Button>
        </div>

        {/* 1. Pickup Address Validation */}
        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="font-bold text-gray-800">
              1. Store Pickup Location (Validated via Shipbubble Address API)
            </label>
            {sbAddressCode && (
              <StatusBadge
                label={`✓ Verified Address Code: #${sbAddressCode}`}
                tone="success"
              />
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={sbPickupAddress}
              onChange={(e) => setSbPickupAddress(e.target.value)}
              placeholder="e.g. 14 Admiralty Way, Lekki Phase 1, Lagos, Nigeria"
              className="flex-1 px-3.5 py-2 border border-gray-200 rounded-lg bg-white text-xs text-gray-900 focus:outline-none focus:border-emerald-600"
            />
            <Button
              variant="dark"
              size="md"
              loading={sbValidatingAddr}
              loadingText="Validating with Shipbubble..."
              onClick={() => void handleValidatePickupAddress()}
              className="shrink-0"
            >
              Validate Pickup Address
            </Button>
          </div>
          {sbFormattedAddress && (
            <div className="text-[11px] text-gray-500">
              Geocoded Pickup:{" "}
              <span className="font-semibold text-gray-800">
                {sbFormattedAddress}
              </span>
            </div>
          )}
        </div>

        {/* 2. Carrier Selection */}
        <div className="space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-gray-800">
                2. Preferred Courier Partners (
                {isHighestTier
                  ? "Multi-Carrier Enabled"
                  : "Single Carrier Selection"}
                )
              </div>
              <p className="text-[11px] text-gray-500">
                {isHighestTier
                  ? "Your highest subscription unlocks simultaneous multi-carrier selection for dynamic rate comparison and auto-dispatch."
                  : "Starter and standard vendor tiers can select 1 active carrier at a time. Upgrade to the highest subscription to select multiple carriers."}
              </p>
            </div>
            <StatusBadge
              label={
                isHighestTier
                  ? `✓ ${sbSelectedCarriers.length} Carrier(s) Selected`
                  : "1 Carrier Limit (Standard Tier)"
              }
              tone={isHighestTier ? "info" : "warning"}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {CARRIERS.map((carrier) => {
              const isSelected = sbSelectedCarriers.includes(carrier.code);
              return (
                <button
                  key={carrier.code}
                  type="button"
                  onClick={() => handleToggleShipbubbleCarrier(carrier.code)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-2 ${
                    isSelected
                      ? "border-2 border-emerald-600 bg-emerald-50/50 shadow-2xs"
                      : "border-gray-200 hover:border-gray-300 bg-white"
                  }`}
                >
                  <div>
                    <div className="font-bold text-gray-900 text-xs">
                      {carrier.name}
                    </div>
                    <div className="text-[10px] text-gray-500 mt-0.5">
                      {carrier.tag}
                    </div>
                  </div>
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center text-[10px] font-bold shrink-0 ${
                      isSelected
                        ? "bg-emerald-600 text-white"
                        : "border border-gray-300 bg-white text-transparent"
                    }`}
                  >
                    ✓
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Package Weight & 4. Auto-Booking */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-gray-100 text-xs">
          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="font-bold text-gray-800">
                3. Default Package Weight
              </div>
              <StatusBadge
                label={isHighestTier ? "Manual kg Unlocked" : "Presets Only"}
                tone="neutral"
              />
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: "SMALL_BAG" as const, label: "Small Bag", kg: "0.5 kg" },
                { id: "SHOEBOX" as const, label: "Shoebox", kg: "1.5 kg" },
                { id: "CARTON" as const, label: "Carton", kg: "5.0 kg" },
              ].map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSbWeightPreset(p.id)}
                  className={`p-2 rounded-lg border text-left cursor-pointer ${
                    sbWeightPreset === p.id
                      ? "border-emerald-600 bg-emerald-50 text-emerald-950 font-bold"
                      : "border-gray-200 bg-white text-gray-700"
                  }`}
                >
                  <div className="text-[11px] font-bold">{p.label}</div>
                  <div className="text-[10px] text-gray-500">{p.kg}</div>
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-gray-600">
                Manual Custom Weight (kg):
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  disabled={!isHighestTier}
                  value={sbCustomWeightKg}
                  onChange={(e) => {
                    setSbCustomWeightKg(e.target.value);
                    setSbWeightPreset("CUSTOM");
                  }}
                  className="w-20 px-2.5 py-1 border border-gray-200 rounded-lg bg-white text-xs font-mono font-bold text-gray-900 disabled:bg-gray-100 disabled:text-gray-400"
                />
                {!isHighestTier && (
                  <span className="text-[10px] font-semibold text-amber-800">
                    🔒 Premium Only
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 border border-gray-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="font-bold text-gray-800">
                  4. Auto-Book Courier on PAID
                </div>
                <p className="text-[11px] text-gray-500">
                  {isHighestTier
                    ? "Automatically book your preferred courier and send the official courier receipt on WhatsApp as soon as an order is PAID."
                    : "Manual confirmation required on your tier. Premium vendors receive automatic courier booking on PAID."}
                </p>
              </div>
              <button
                type="button"
                disabled={!isHighestTier}
                onClick={() =>
                  isHighestTier && setSbAutoBookOnPaid(!sbAutoBookOnPaid)
                }
                className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors shrink-0 ${
                  !isHighestTier
                    ? "bg-gray-200 opacity-50 cursor-not-allowed"
                    : sbAutoBookOnPaid
                      ? "bg-emerald-600 cursor-pointer"
                      : "bg-gray-300 cursor-pointer"
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    isHighestTier && sbAutoBookOnPaid
                      ? "translate-x-5"
                      : "translate-x-0"
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-gray-200">
              <div>
                <div className="font-bold text-gray-800">
                  5. Live Storefront Rate Shopping
                </div>
                <p className="text-[11px] text-gray-500">
                  Let buyers select their preferred courier on the checkout link
                  and pay that exact rate.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSbLiveCheckoutRates(!sbLiveCheckoutRates)}
                className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                  sbLiveCheckoutRates ? "bg-emerald-600" : "bg-gray-300"
                }`}
              >
                <div
                  className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                    sbLiveCheckoutRates ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Section 1: Active Delivery Zones */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-900">
              Active Delivery Zones
            </h3>
            <p className="text-xs text-gray-500">
              Customers selecting these zones during WhatsApp chat or link
              checkout will be charged these exact rates.
            </p>
          </div>
          <StatusBadge
            label={`${shippingZones.length} ${shippingZones.length === 1 ? "zone" : "zones"} active`}
            tone="neutral"
          />
        </div>

        <DataTable
          columns={zoneColumns}
          data={shippingZones}
          rowKey={(z) => String(z.id)}
          emptyState={
            <div className="py-8 text-center text-gray-400 text-xs border border-gray-100 rounded-xl">
              No shipping zones configured yet. Add your first zone above.
            </div>
          }
        />
      </div>

      {/* Section 2: Free Shipping Threshold & Rules */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-900">
              Free Shipping Incentive
            </h3>
            <p className="text-xs text-gray-500">
              Automatically waive delivery fee when order cart value meets or
              exceeds your threshold.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFreeShippingActive(!freeShippingActive)}
            className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
              freeShippingActive ? "bg-[#0d5c3a]" : "bg-gray-200"
            }`}
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                freeShippingActive ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {freeShippingActive && (
          <div className="pt-2 border-t border-gray-100 grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Minimum Order Value for Free Delivery (₦)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-gray-400 text-xs font-bold">
                  ₦
                </span>
                <input
                  type="number"
                  value={freeShippingThreshold}
                  onChange={(e) => setFreeShippingThreshold(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600 font-semibold"
                />
              </div>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed bg-emerald-50/50 p-3 rounded-xl border border-emerald-100">
              Co-Pilot will proactively notify buyers: &quot;Add ₦X more to
              qualify for Free Delivery across Lagos!&quot;
            </p>
          </div>
        )}
      </div>

      {/* Section 3: Customer Self-Pickup Hub */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-900">
              Store / Warehouse Pickup Hub
            </h3>
            <p className="text-xs text-gray-500">
              Allow customers to choose ₦0 self-collection from your store or
              pickup location.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPickupEnabled(!pickupEnabled)}
            className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
              pickupEnabled ? "bg-[#0d5c3a]" : "bg-gray-200"
            }`}
          >
            <div
              className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                pickupEnabled ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {pickupEnabled && (
          <div className="pt-2 border-t border-gray-100 space-y-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Pickup Hub Address &amp; Landmarks
              </label>
              <input
                type="text"
                value={pickupHubAddress}
                onChange={(e) => setPickupHubAddress(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600 font-medium"
              />
            </div>
            <div className="text-[11px] text-gray-500 flex items-center gap-1.5">
              <span>📍</span>
              <span>
                Operating hours: Monday – Saturday, 9:00 AM – 6:00 PM WAT
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Section 4: Courier & Logistics Partner Integration */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4">
        <div>
          <h3 className="text-sm font-bold text-gray-900">
            Courier Dispatch Partners
          </h3>
          <p className="text-xs text-gray-500">
            Default courier service assigned to orders when you click
            &quot;Dispatch Order&quot;.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Primary Delivery Courier
            </label>
            <select
              value={defaultCourier}
              onChange={(e) => setDefaultCourier(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600 font-semibold bg-white cursor-pointer"
            >
              <option value="In-house Dispatch & Gokada">
                In-house Dispatch &amp; Gokada
              </option>
              <option value="GIG Logistics (Nationwide)">
                GIG Logistics (Nationwide)
              </option>
              <option value="Kwik Delivery Express">Kwik Delivery Express</option>
              <option value="DHL Express Nigeria">DHL Express Nigeria</option>
              <option value="Max.ng On-demand">Max.ng On-demand</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Dispatch Coordinator / Rider Hotline
            </label>
            <input
              type="text"
              value={courierPhone}
              onChange={(e) => setCourierPhone(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600 font-medium font-mono"
            />
          </div>
        </div>
      </div>

      {addZoneModalOpen && (
        <AddShippingZoneModal
          open={addZoneModalOpen}
          onClose={() => setAddZoneModalOpen(false)}
          onAddZone={async (name, fee) => {
            const ok = await onAddShippingZone(name, fee);
            if (ok) showToast("✓ Shipping zone added successfully!");
            return ok;
          }}
        />
      )}

      {/* Sticky Bottom Save Bar */}
      <div className="fixed bottom-0 left-0 lg:left-64 right-0 bg-white border-t border-gray-200 py-3 px-6 sm:px-8 flex items-center justify-end gap-3 z-30 shadow-lg">
        <Button
          variant="solid"
          size="md"
          onClick={() => showToast("✓ Delivery & shipping settings saved.")}
        >
          Save Delivery Settings
        </Button>
      </div>
    </div>
  );
}

export default SettingsShippingTab;
