"use client";

import type React from "react";
import { Button, ModalShell } from "@/components/utility";
import type { CustomerSegment } from "@/lib/customers/customers-helpers";

export interface AddCustomerModalProps {
  open: boolean;
  onClose: () => void;
  name: string;
  onNameChange: (value: string) => void;
  phone: string;
  onPhoneChange: (value: string) => void;
  email: string;
  onEmailChange: (value: string) => void;
  address: string;
  onAddressChange: (value: string) => void;
  segment: CustomerSegment;
  onSegmentChange: (value: CustomerSegment) => void;
  note: string;
  onNoteChange: (value: string) => void;
  saving: boolean;
  onSubmit: (e: React.FormEvent) => Promise<void>;
}

export function AddCustomerModal({
  open,
  onClose,
  name,
  onNameChange,
  phone,
  onPhoneChange,
  email,
  onEmailChange,
  address,
  onAddressChange,
  segment,
  onSegmentChange,
  note,
  onNoteChange,
  saving,
  onSubmit,
}: AddCustomerModalProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="lg"
      badge="Catlog Customer Directory"
      title="Add Customer to CRM"
      subtitle="Save a walk-in, phone, or social DM buyer directly to your PostgreSQL customer directory."
    >
      <form onSubmit={onSubmit} className="space-y-5 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block font-bold text-gray-700 mb-1">
              Full Name *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Tunde Bakare"
              value={name}
              onChange={(e) => onNameChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 font-semibold focus:outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">
              WhatsApp Phone *
            </label>
            <input
              type="text"
              required
              placeholder="+234803..."
              value={phone}
              onChange={(e) => onPhoneChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 font-mono focus:outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">
              Email (Optional)
            </label>
            <input
              type="email"
              placeholder="buyer@email.com"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block font-bold text-gray-700 mb-1">
              Buyer Segment Tag
            </label>
            <select
              value={segment}
              onChange={(e) =>
                onSegmentChange(e.target.value as CustomerSegment)
              }
              className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white font-semibold"
            >
              <option value="New">New Buyer</option>
              <option value="Repeat">Repeat Buyer</option>
              <option value="VIP">VIP Client</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-bold text-gray-700 mb-1">
              Default Delivery Address
            </label>
            <input
              type="text"
              placeholder="e.g. 22 Admiralty Way, Lekki Phase 1, Lagos"
              value={address}
              onChange={(e) => onAddressChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-600"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-bold text-gray-700 mb-1">
              Initial Merchant Note
            </label>
            <input
              type="text"
              placeholder="e.g. Sizing preference: EU 40, prefers morning dispatch"
              value={note}
              onChange={(e) => onNoteChange(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
          <Button variant="default" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="solid"
            size="sm"
            loading={saving}
            loadingText="Saving to DB..."
          >
            ✓ Save Customer
          </Button>
        </div>
      </form>
    </ModalShell>
  );
}
