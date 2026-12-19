"use client";

import React from "react";
import { Button, StatusBadge } from "@/components/utility";
import type {
  SchedulerAvailabilityItem,
  SchedulerDateOverrideItem,
} from "@/hooks/use-bookings";
import type { DateOverrideFormDraft } from "@/lib/bookings/bookings-helpers";

export interface AvailabilityWindowsTabProps {
  availability: SchedulerAvailabilityItem[];
  onUpdateRule: (
    dayOfWeek: number,
    patch: Partial<SchedulerAvailabilityItem>,
  ) => void;
  onSaveAvailability: () => void;
  savingAvailability: boolean;
  dateOverrides: SchedulerDateOverrideItem[];
  overrideDraft: DateOverrideFormDraft;
  onOverrideDraftChange: (next: DateOverrideFormDraft) => void;
  onSaveDateOverride: (e: React.FormEvent) => void;
  savingDateOverride: boolean;
  onDeleteDateOverride: (idOrDate: string) => void;
  deletingDateOverride: boolean;
}

export function AvailabilityWindowsTab({
  availability,
  onUpdateRule,
  onSaveAvailability,
  savingAvailability,
  dateOverrides,
  overrideDraft,
  onOverrideDraftChange,
  onSaveDateOverride,
  savingDateOverride,
  onDeleteDateOverride,
  deletingDateOverride,
}: AvailabilityWindowsTabProps) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 7 Columns: Weekly Working Hours & Lunch/Break Blocks */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 shadow-2xs p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
          <div>
            <h3 className="text-sm font-bold text-gray-900">
              Weekly Working Hours &amp; Break Windows
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              Default schedule for all bookable services (individual services
              can also define custom hours).
            </p>
          </div>
          <Button
            variant="solid"
            size="sm"
            loading={savingAvailability}
            loadingText="Saving..."
            onClick={onSaveAvailability}
          >
            Save Weekly Schedule
          </Button>
        </div>

        <div className="divide-y divide-gray-100">
          {availability.map((rule) => (
            <div
              key={rule.dayOfWeek}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
            >
              <label className="inline-flex items-center gap-2.5 min-w-[130px] cursor-pointer">
                <input
                  type="checkbox"
                  checked={rule.isOpen}
                  onChange={(e) =>
                    onUpdateRule(rule.dayOfWeek, { isOpen: e.target.checked })
                  }
                  className="rounded border-gray-300 text-emerald-700 focus:ring-emerald-600"
                />
                <span className="font-bold text-gray-900">{rule.dayLabel}</span>
                {!rule.isOpen && (
                  <StatusBadge label="Closed" tone="neutral" />
                )}
              </label>

              {rule.isOpen && (
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <input
                      type="time"
                      value={rule.startTime}
                      onChange={(e) =>
                        onUpdateRule(rule.dayOfWeek, {
                          startTime: e.target.value,
                        })
                      }
                      className="bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-1.5 text-xs text-gray-900"
                    />
                    <span className="text-gray-400">to</span>
                    <input
                      type="time"
                      value={rule.endTime}
                      onChange={(e) =>
                        onUpdateRule(rule.dayOfWeek, {
                          endTime: e.target.value,
                        })
                      }
                      className="bg-gray-50 border border-gray-200 rounded-xl px-2.5 py-1.5 text-xs text-gray-900"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 pl-2 border-l border-gray-200">
                    <span className="text-[11px] text-gray-500">Break:</span>
                    <input
                      type="time"
                      value={rule.breakStartTime || ""}
                      onChange={(e) =>
                        onUpdateRule(rule.dayOfWeek, {
                          breakStartTime: e.target.value,
                        })
                      }
                      placeholder="13:00"
                      className="bg-gray-50 border border-gray-200 rounded-xl px-2 py-1 text-[11px] text-gray-700"
                    />
                    <span className="text-gray-400">–</span>
                    <input
                      type="time"
                      value={rule.breakEndTime || ""}
                      onChange={(e) =>
                        onUpdateRule(rule.dayOfWeek, {
                          breakEndTime: e.target.value,
                        })
                      }
                      placeholder="14:00"
                      className="bg-gray-50 border border-gray-200 rounded-xl px-2 py-1 text-[11px] text-gray-700"
                    />
                    {(rule.breakStartTime || rule.breakEndTime) && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateRule(rule.dayOfWeek, {
                            breakStartTime: "",
                            breakEndTime: "",
                          })
                        }
                        className="text-[11px] text-gray-400 hover:text-rose-600 px-1 cursor-pointer"
                        title="Clear break window"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Right 5 Columns: Holiday Blackouts & Special Date Overrides */}
      <div className="lg:col-span-5 bg-white rounded-2xl border border-gray-200 shadow-2xs p-5 space-y-4">
        <div className="border-b border-gray-100 pb-3">
          <h3 className="text-sm font-bold text-gray-900">
            Holidays &amp; Special Date Overrides
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Block off public holidays or open special extended hours for a
            specific date.
          </p>
        </div>

        <form onSubmit={onSaveDateOverride} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-gray-700 block mb-1">
                Target Date
              </label>
              <input
                type="date"
                required
                value={overrideDraft.date}
                onChange={(e) =>
                  onOverrideDraftChange({
                    ...overrideDraft,
                    date: e.target.value,
                  })
                }
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
              />
            </div>
            <div>
              <label className="font-semibold text-gray-700 block mb-1">
                Override Mode
              </label>
              <select
                value={overrideDraft.isClosed ? "CLOSED" : "SPECIAL_HOURS"}
                onChange={(e) =>
                  onOverrideDraftChange({
                    ...overrideDraft,
                    isClosed: e.target.value === "CLOSED",
                  })
                }
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
              >
                <option value="CLOSED">Closed All Day (Holiday)</option>
                <option value="SPECIAL_HOURS">Special Open Hours</option>
              </select>
            </div>
          </div>

          {!overrideDraft.isClosed && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-gray-700 block mb-1">
                  Open Time
                </label>
                <input
                  type="time"
                  required
                  value={overrideDraft.startTime}
                  onChange={(e) =>
                    onOverrideDraftChange({
                      ...overrideDraft,
                      startTime: e.target.value,
                    })
                  }
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
                />
              </div>
              <div>
                <label className="font-semibold text-gray-700 block mb-1">
                  Close Time
                </label>
                <input
                  type="time"
                  required
                  value={overrideDraft.endTime}
                  onChange={(e) =>
                    onOverrideDraftChange({
                      ...overrideDraft,
                      endTime: e.target.value,
                    })
                  }
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
                />
              </div>
            </div>
          )}

          <div>
            <label className="font-semibold text-gray-700 block mb-1">
              Public Reason / Label (Optional)
            </label>
            <input
              type="text"
              value={overrideDraft.reason}
              onChange={(e) =>
                onOverrideDraftChange({
                  ...overrideDraft,
                  reason: e.target.value,
                })
              }
              placeholder="e.g. Public Holiday, Staff Retreat, Extended Pop-Up"
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
            />
          </div>

          <Button
            type="submit"
            variant="default"
            size="sm"
            loading={savingDateOverride}
            loadingText="Adding..."
            className="w-full"
          >
            + Save Date Override
          </Button>
        </form>

        {/* Saved Overrides List */}
        <div className="pt-2 border-t border-gray-100 space-y-2">
          {dateOverrides.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-4">
              No holiday blackouts or date overrides configured.
            </p>
          ) : (
            dateOverrides.map((ov) => (
              <div
                key={ov.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-gray-900">
                      {ov.date}
                    </span>
                    <StatusBadge
                      label={
                        ov.isClosed
                          ? "Closed"
                          : `${ov.startTime} – ${ov.endTime}`
                      }
                      tone={ov.isClosed ? "danger" : "emerald"}
                    />
                  </div>
                  {ov.reason && (
                    <div className="text-[11px] text-gray-500 mt-0.5">
                      {ov.reason}
                    </div>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="xs"
                  disabled={deletingDateOverride}
                  onClick={() => onDeleteDateOverride(ov.id)}
                >
                  Remove
                </Button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
