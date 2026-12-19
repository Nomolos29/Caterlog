"use client";

import React from "react";
import type { NetworkSupplierProfile } from "@/lib/network/network-helpers";
import { Button, ModalShell } from "../../utility";

export interface IncompatibleShippingModalProps {
  supplier: NetworkSupplierProfile | null;
  resellerState: string;
  onClose: () => void;
}

export function IncompatibleShippingModal({
  supplier,
  resellerState,
  onClose,
}: IncompatibleShippingModalProps) {
  if (!supplier) return null;

  const waHref = `https://wa.me/${supplier.whatsapp}?text=${encodeURIComponent(
    `Hello ${supplier.name}, reaching out from a store in ${resellerState}. We are interested in your catalog on Caterlog and would like to ask if you can fulfill interstate orders to our state via custom courier.`,
  )}`;

  return (
    <ModalShell
      open={Boolean(supplier)}
      onClose={onClose}
      size="md"
      icon="🔒"
      badge="Geographic Mirroring Guardrail"
      title="Geographic Fulfillment Restriction"
      footer={
        <>
          <Button variant="default" size="md" onClick={onClose}>
            Dismiss
          </Button>
          <Button
            variant="solid"
            size="md"
            url={waHref}
            external
            TriggerFunc={onClose}
          >
            Inquire on WhatsApp Desk →
          </Button>
        </>
      }
    >
      <div className="text-xs text-gray-700 space-y-3">
        <p>
          <strong>{supplier.name}</strong> operates out of{" "}
          <strong>{supplier.warehouseAddress}</strong> and only fulfills orders
          within:
        </p>

        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl font-medium text-amber-950">
          {supplier.shippingScope === "LOCAL_STATE" ? (
            <span>
              📍 <strong>{supplier.state} State Only</strong> (Interstate
              shipping disabled)
            </span>
          ) : (
            <span>
              🗺️ <strong>{supplier.coveredStates.join(", ")}</strong>
            </span>
          )}
        </div>

        <p className="text-[11px] text-gray-500 leading-relaxed">
          Because your reseller business is based in{" "}
          <strong>{resellerState}</strong>, mirroring these products to your
          catalog would result in failed customer orders and escrow refund
          deductions when buyers order items that cannot be delivered.
        </p>

        <p className="text-[11px] text-gray-600">
          If you have independent haulage arrangements (e.g., GIG Logistics, ABC
          Cargo, interstate bus parcel), you can request custom dispatch
          directly from their wholesale desk.
        </p>
      </div>
    </ModalShell>
  );
}

export default IncompatibleShippingModal;
