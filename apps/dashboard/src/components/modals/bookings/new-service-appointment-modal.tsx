"use client";

import React from "react";
import { Button, ModalShell } from "@/components/utility";
import type { SchedulerServiceItem } from "@/hooks/use-bookings";
import type { NewAppointmentFormDraft } from "@/lib/bookings/bookings-helpers";

export interface NewServiceAppointmentModalProps {
  open: boolean;
  onClose: () => void;
  services: SchedulerServiceItem[];
  draft: NewAppointmentFormDraft;
  onDraftChange: (next: NewAppointmentFormDraft) => void;
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => Promise<void>;
}

export function NewServiceAppointmentModal({
  open,
  onClose,
  services,
  draft,
  onDraftChange,
  submitting,
  onSubmit,
}: NewServiceAppointmentModalProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="lg"
      title="New Manual Service Appointment"
      subtitle="Record a walk-in, WhatsApp, or phone appointment directly onto your schedule."
    >
      <form onSubmit={onSubmit} className="space-y-3 text-xs">
        <div>
          <label className="font-semibold text-gray-700 block mb-1">
            Bookable Service
          </label>
          <select
            value={draft.serviceId}
            onChange={(e) =>
              onDraftChange({ ...draft, serviceId: e.target.value })
            }
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900 font-semibold"
          >
            {services.map((svc) => (
              <option key={svc.id} value={svc.id}>
                {svc.name} ({svc.durationMinutes}m · {svc.priceFormatted})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Customer Name *
            </label>
            <input
              type="text"
              required
              value={draft.customerName}
              onChange={(e) =>
                onDraftChange({ ...draft, customerName: e.target.value })
              }
              placeholder="e.g. Adaeze Nwosu"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
            />
          </div>
          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              WhatsApp / Phone *
            </label>
            <input
              type="tel"
              required
              value={draft.customerPhone}
              onChange={(e) =>
                onDraftChange({ ...draft, customerPhone: e.target.value })
              }
              placeholder="+234..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Email Address (Optional)
            </label>
            <input
              type="email"
              value={draft.customerEmail}
              onChange={(e) =>
                onDraftChange({ ...draft, customerEmail: e.target.value })
              }
              placeholder="customer@email.com"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
            />
          </div>
          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Party Size / Spots
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={draft.partySize}
              onChange={(e) =>
                onDraftChange({
                  ...draft,
                  partySize: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900 font-bold"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Appointment Date *
            </label>
            <input
              type="date"
              required
              value={draft.appointmentDate}
              onChange={(e) =>
                onDraftChange({ ...draft, appointmentDate: e.target.value })
              }
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
            />
          </div>
          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Start Time *
            </label>
            <input
              type="time"
              required
              value={draft.startTime}
              onChange={(e) =>
                onDraftChange({ ...draft, startTime: e.target.value })
              }
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
            />
          </div>
        </div>

        <div>
          <label className="font-semibold text-gray-700 block mb-1">
            Internal / Customer Notes
          </label>
          <textarea
            rows={2}
            value={draft.notes}
            onChange={(e) => onDraftChange({ ...draft, notes: e.target.value })}
            placeholder="Special requests, styling notes, deposit remarks..."
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
          />
        </div>

        <label className="inline-flex items-center gap-2 pt-1 cursor-pointer">
          <input
            type="checkbox"
            checked={draft.forceOverride}
            onChange={(e) =>
              onDraftChange({ ...draft, forceOverride: e.target.checked })
            }
            className="rounded border-gray-300 text-emerald-700"
          />
          <span className="text-gray-600">
            Allow override if outside standard hours or overlapping an existing
            slot
          </span>
        </label>

        <div className="pt-2 flex justify-end gap-2 border-t border-gray-100">
          <Button variant="default" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="solid"
            size="sm"
            loading={submitting}
            loadingText="Booking..."
          >
            Confirm &amp; Book Appointment
          </Button>
        </div>
      </form>
    </ModalShell>
  );
}
