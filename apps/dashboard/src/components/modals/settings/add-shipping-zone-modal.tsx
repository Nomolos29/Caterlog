"use client";

import React, { useState } from "react";
import { Button, ModalShell } from "../../utility";

export interface AddShippingZoneModalProps {
  open: boolean;
  onClose: () => void;
  onAddZone: (name: string, feeNaira: number) => Promise<boolean>;
}

export function AddShippingZoneModal({
  open,
  onClose,
  onAddZone,
}: AddShippingZoneModalProps) {
  const [zoneName, setZoneName] = useState("");
  const [zoneFee, setZoneFee] = useState("");
  const [zoneSpeed, setZoneSpeed] = useState("24-48 Hours");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!zoneName.trim() || !zoneFee) return;
    setSubmitting(true);
    try {
      const ok = await onAddZone(zoneName.trim(), Number(zoneFee));
      if (ok) {
        setZoneName("");
        setZoneFee("");
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="md"
      badge="Delivery & Shipping"
      title="Add Delivery Zone"
      subtitle="Customers selecting this zone at checkout are charged this flat rate."
      footer={
        <>
          <Button variant="default" size="md" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="add-shipping-zone-form"
            variant="solid"
            size="md"
            loading={submitting}
          >
            Save Zone
          </Button>
        </>
      }
    >
      <form id="add-shipping-zone-form" onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Zone Name
          </label>
          <input
            type="text"
            required
            placeholder="e.g. Lekki Phase 1 & Ikoyi"
            value={zoneName}
            onChange={(e) => setZoneName(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Flat Rate Fee (₦)
          </label>
          <input
            type="number"
            required
            placeholder="e.g. 3500"
            value={zoneFee}
            onChange={(e) => setZoneFee(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600 font-semibold"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            Estimated Speed
          </label>
          <select
            value={zoneSpeed}
            onChange={(e) => setZoneSpeed(e.target.value)}
            className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600 cursor-pointer"
          >
            <option value="Same Day Express">Same Day Express</option>
            <option value="24-48 Hours">24-48 Hours (Standard)</option>
            <option value="2-4 Business Days">2-4 Business Days (Nationwide)</option>
          </select>
        </div>
      </form>
    </ModalShell>
  );
}

export default AddShippingZoneModal;
