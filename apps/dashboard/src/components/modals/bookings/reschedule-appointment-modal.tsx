"use client";

import React from "react";
import { Button, ModalShell, StatusBadge } from "@/components/utility";
import type { RescheduleFormDraft } from "@/lib/bookings/bookings-helpers";

export interface RescheduleAppointmentModalProps {
  open: boolean;
  onClose: () => void;
  draft: RescheduleFormDraft | null;
  onDraftChange: (next: RescheduleFormDraft) => void;
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => Promise<void>;
}

export function RescheduleAppointmentModal({
  open,
  onClose,
  draft,
  onDraftChange,
  submitting,
  onSubmit,
}: RescheduleAppointmentModalProps) {
  if (!draft) return null;

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="lg"
      title={`Reschedule #${draft.bookingCode}`}
      subtitle={`${draft.serviceName} · ${draft.customerName}`}
    >
      <form onSubmit={onSubmit} className="space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              New Date *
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
              New Start Time *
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
            Notes
          </label>
          <textarea
            rows={2}
            value={draft.notes}
            onChange={(e) => onDraftChange({ ...draft, notes: e.target.value })}
            placeholder="Reason for reschedule or updated notes..."
            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
          />
        </div>

        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={draft.forceOverride}
            onChange={(e) =>
              onDraftChange({ ...draft, forceOverride: e.target.checked })
            }
            className="rounded border-gray-300 text-emerald-700"
          />
          <span className="text-gray-600">
            Force override slot capacity / working hours check if needed
          </span>
        </label>

        {/* Audit Trail History */}
        {draft.auditLog.length > 0 && (
          <div className="pt-2 border-t border-gray-100 space-y-2">
            <div className="font-semibold text-gray-700">
              Appointment Audit Trail ({draft.auditLog.length})
            </div>
            <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
              {draft.auditLog
                .slice()
                .reverse()
                .map((entry, idx) => (
                  <div
                    key={`${entry.at}-${idx}`}
                    className="p-2 rounded-xl bg-gray-50 border border-gray-100 flex items-start justify-between gap-2 text-[11px]"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <StatusBadge
                          label={entry.actor}
                          tone={
                            entry.actor === "VENDOR"
                              ? "emerald"
                              : entry.actor === "CUSTOMER"
                                ? "info"
                                : "neutral"
                          }
                        />
                        <span className="font-bold text-gray-800">
                          {entry.action}
                        </span>
                      </div>
                      <p className="text-gray-600 mt-0.5">{entry.detail}</p>
                    </div>
                    <span className="text-[10px] text-gray-400 shrink-0">
                      {new Date(entry.at).toLocaleString()}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        )}

        <div className="pt-2 flex justify-end gap-2 border-t border-gray-100">
          <Button variant="default" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button
            type="submit"
            variant="solid"
            size="sm"
            loading={submitting}
            loadingText="Saving..."
          >
            Confirm Reschedule
          </Button>
        </div>
      </form>
    </ModalShell>
  );
}
