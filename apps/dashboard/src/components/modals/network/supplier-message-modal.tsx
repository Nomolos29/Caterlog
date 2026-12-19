"use client";

import React from "react";
import type { NetworkSupplierProfile } from "@/lib/network/network-helpers";
import { Button, ModalShell } from "../../utility";

export interface SupplierMessageModalProps {
  open: boolean;
  supplier: NetworkSupplierProfile | null;
  messageText: string;
  onChangeMessage: (value: string) => void;
  onClose: () => void;
}

export function SupplierMessageModal({
  open,
  supplier,
  messageText,
  onChangeMessage,
  onClose,
}: SupplierMessageModalProps) {
  if (!open || !supplier) return null;

  const waHref = `https://wa.me/${supplier.whatsapp}?text=${encodeURIComponent(
    messageText,
  )}`;

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="md"
      icon="💬"
      badge="Direct WhatsApp Wholesale Desk"
      title={`Message ${supplier.name}`}
      footer={
        <>
          <Button variant="default" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="solid"
            size="md"
            url={waHref}
            external
            TriggerFunc={onClose}
          >
            Send via WhatsApp →
          </Button>
        </>
      }
    >
      <textarea
        rows={4}
        value={messageText}
        onChange={(e) => onChangeMessage(e.target.value)}
        className="w-full text-xs p-3 border border-gray-200 rounded-xl focus:outline-none focus:border-emerald-600"
      />
    </ModalShell>
  );
}

export default SupplierMessageModal;
