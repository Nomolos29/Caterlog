"use client";

import React, { useEffect, useRef, useState } from "react";

export type UniversalDatePreset =
  | "ALL"
  | "TODAY"
  | "YESTERDAY"
  | "7D"
  | "30D"
  | "90D"
  | "THIS_MONTH"
  | "THIS_YEAR"
  | "SPECIFIC_DATE"
  | "SPECIFIC_MONTH";

export interface UniversalRecordFilterState {
  preset: UniversalDatePreset;
  specificDate: string; // YYYY-MM-DD
  specificMonth: string; // YYYY-MM
  channel: string; // "ALL" or channel key
  group: string; // "ALL" or group/status key
}

export function createDefaultUniversalFilter(
  preset: UniversalDatePreset = "ALL",
  group = "ALL"
): UniversalRecordFilterState {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return {
    preset,
    specificDate: `${yyyy}-${mm}-${dd}`,
    specificMonth: `${yyyy}-${mm}`,
    channel: "ALL",
    group,
  };
}

export function getUniversalDateWindow(filter: UniversalRecordFilterState): {
  startMs: number | null;
  endMs: number | null;
  label: string;
  isSingleDay: boolean;
} {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  switch (filter.preset) {
    case "TODAY":
      return {
        startMs: startOfToday.getTime(),
        endMs: endOfToday.getTime(),
        label: "Today",
        isSingleDay: true,
      };
    case "YESTERDAY": {
      const yStart = new Date(startOfToday.getTime() - 24 * 60 * 60 * 1000);
      const yEnd = new Date(startOfToday.getTime() - 1);
      return {
        startMs: yStart.getTime(),
        endMs: yEnd.getTime(),
        label: "Yesterday",
        isSingleDay: true,
      };
    }
    case "7D":
      return {
        startMs: startOfToday.getTime() - 6 * 24 * 60 * 60 * 1000,
        endMs: endOfToday.getTime(),
        label: "Last 7 Days",
        isSingleDay: false,
      };
    case "30D":
      return {
        startMs: startOfToday.getTime() - 29 * 24 * 60 * 60 * 1000,
        endMs: endOfToday.getTime(),
        label: "Last 30 Days",
        isSingleDay: false,
      };
    case "90D":
      return {
        startMs: startOfToday.getTime() - 89 * 24 * 60 * 60 * 1000,
        endMs: endOfToday.getTime(),
        label: "Last 90 Days",
        isSingleDay: false,
      };
    case "THIS_MONTH": {
      const mStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      const mEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
      return {
        startMs: mStart.getTime(),
        endMs: mEnd.getTime(),
        label: mStart.toLocaleDateString("en-NG", { month: "short", year: "numeric" }),
        isSingleDay: false,
      };
    }
    case "THIS_YEAR": {
      const yStart = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
      return {
        startMs: yStart.getTime(),
        endMs: endOfToday.getTime(),
        label: `Year ${now.getFullYear()}`,
        isSingleDay: false,
      };
    }
    case "SPECIFIC_DATE": {
      const parts = (filter.specificDate || "").split("-").map(Number);
      if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
        const dStart = new Date(parts[0]!, parts[1]! - 1, parts[2]!, 0, 0, 0, 0);
        const dEnd = new Date(parts[0]!, parts[1]! - 1, parts[2]!, 23, 59, 59, 999);
        return {
          startMs: dStart.getTime(),
          endMs: dEnd.getTime(),
          label: dStart.toLocaleDateString("en-NG", {
            day: "numeric",
            month: "short",
            year: "numeric",
          }),
          isSingleDay: true,
        };
      }
      return { startMs: null, endMs: null, label: "All Time", isSingleDay: false };
    }
    case "SPECIFIC_MONTH": {
      const parts = (filter.specificMonth || "").split("-").map(Number);
      if (parts.length === 2 && parts.every((n) => Number.isFinite(n))) {
        const mStart = new Date(parts[0]!, parts[1]! - 1, 1, 0, 0, 0, 0);
        const mEnd = new Date(parts[0]!, parts[1]!, 0, 23, 59, 59, 999);
        return {
          startMs: mStart.getTime(),
          endMs: mEnd.getTime(),
          label: mStart.toLocaleDateString("en-NG", { month: "long", year: "numeric" }),
          isSingleDay: false,
        };
      }
      return { startMs: null, endMs: null, label: "All Time", isSingleDay: false };
    }
    default:
      return { startMs: null, endMs: null, label: "All Time", isSingleDay: false };
  }
}

export function matchesUniversalDateFilter(
  dateInput: string | Date | undefined | null,
  filter: UniversalRecordFilterState
): boolean {
  const { startMs, endMs } = getUniversalDateWindow(filter);
  if (startMs === null && endMs === null) return true;
  if (!dateInput) return false;
  const ts = dateInput instanceof Date ? dateInput.getTime() : new Date(dateInput).getTime();
  if (Number.isNaN(ts)) return false;
  if (startMs !== null && ts < startMs) return false;
  if (endMs !== null && ts > endMs) return false;
  return true;
}

export interface FilterOptionItem {
  value: string;
  label: string;
}

interface UniversalRecordFilterProps {
  value: UniversalRecordFilterState;
  onChange: (next: UniversalRecordFilterState) => void;
  channelOptions?: FilterOptionItem[];
  groupOptions?: FilterOptionItem[];
  groupLabel?: string;
  defaultPreset?: UniversalDatePreset;
  defaultGroup?: string;
  align?: "left" | "right";
}

const DATE_PRESETS: Array<{ id: UniversalDatePreset; label: string }> = [
  { id: "TODAY", label: "Today" },
  { id: "YESTERDAY", label: "Yesterday" },
  { id: "7D", label: "7 Days" },
  { id: "30D", label: "30 Days" },
  { id: "90D", label: "90 Days" },
  { id: "THIS_MONTH", label: "This Month" },
  { id: "THIS_YEAR", label: "This Year" },
  { id: "ALL", label: "All Time" },
];

export function UniversalRecordFilter({
  value,
  onChange,
  channelOptions,
  groupOptions,
  groupLabel = "Group",
  defaultPreset = "ALL",
  defaultGroup = "ALL",
  align = "right",
}: UniversalRecordFilterProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  const dateWindow = getUniversalDateWindow(value);
  const activeCount =
    (value.preset !== defaultPreset ? 1 : 0) +
    (value.channel !== "ALL" ? 1 : 0) +
    (value.group !== defaultGroup ? 1 : 0);

  const selectedChannelLabel =
    channelOptions?.find((c) => c.value === value.channel)?.label ?? value.channel;
  const selectedGroupLabel =
    groupOptions?.find((g) => g.value === value.group)?.label ?? value.group;

  return (
    <div ref={containerRef} className="relative inline-flex items-center gap-2 flex-wrap">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer shadow-2xs ${
          open || activeCount > 0
            ? "bg-[#0d5c3a] text-white border-[#0d5c3a]"
            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
        }`}
      >
        <svg
          className="w-4 h-4 shrink-0"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
          />
        </svg>
        <span>Filter</span>
        {activeCount > 0 && (
          <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-extrabold">
            {activeCount}
          </span>
        )}
      </button>

      {/* Compact active filter summary pill */}
      <div className="inline-flex items-center gap-1.5 flex-wrap text-[11px] font-semibold">
        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
          📅 {dateWindow.label}
        </span>
        {value.channel !== "ALL" && (
          <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200">
            {selectedChannelLabel}
          </span>
        )}
        {value.group !== defaultGroup && (
          <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200">
            {selectedGroupLabel}
          </span>
        )}
        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => onChange(createDefaultUniversalFilter(defaultPreset, defaultGroup))}
            className="text-[11px] font-bold text-rose-600 hover:underline px-1 cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>

      {open && (
        <div
          className={`absolute top-full mt-2 z-50 w-[330px] sm:w-[370px] bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 space-y-4 ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <span className="text-xs font-extrabold text-slate-900">
              Filter Records &amp; Timeline
            </span>
            <button
              type="button"
              onClick={() => {
                onChange(createDefaultUniversalFilter(defaultPreset, defaultGroup));
              }}
              className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
            >
              Reset All
            </button>
          </div>

          {/* 1. Quick Days / Months Presets */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Quick Timeframe
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {DATE_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onChange({ ...value, preset: p.id })}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                    value.preset === p.id
                      ? "bg-[#0d5c3a] text-white border-[#0d5c3a]"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* 2. Specific Date & Specific Month Pickers */}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Specific Day / Date
              </label>
              <input
                type="date"
                value={value.specificDate}
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "SPECIFIC_DATE",
                    specificDate: e.target.value,
                  })
                }
                className={`w-full px-2.5 py-1.5 text-xs rounded-xl border bg-slate-50 font-semibold ${
                  value.preset === "SPECIFIC_DATE"
                    ? "border-[#0d5c3a] ring-2 ring-emerald-500/20 bg-white"
                    : "border-slate-200"
                }`}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Specific Month
              </label>
              <input
                type="month"
                value={value.specificMonth}
                onChange={(e) =>
                  onChange({
                    ...value,
                    preset: "SPECIFIC_MONTH",
                    specificMonth: e.target.value,
                  })
                }
                className={`w-full px-2.5 py-1.5 text-xs rounded-xl border bg-slate-50 font-semibold ${
                  value.preset === "SPECIFIC_MONTH"
                    ? "border-[#0d5c3a] ring-2 ring-emerald-500/20 bg-white"
                    : "border-slate-200"
                }`}
              />
            </div>
          </div>

          {/* 3. Channel Filter */}
          {channelOptions && channelOptions.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Sales Channel
              </label>
              <select
                value={value.channel}
                onChange={(e) => onChange({ ...value, channel: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-slate-800"
              >
                {channelOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 4. Group / Section / Status Filter */}
          {groupOptions && groupOptions.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                {groupLabel}
              </label>
              <select
                value={value.group}
                onChange={(e) => onChange({ ...value, group: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-slate-800"
              >
                {groupOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-full py-2 rounded-xl bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white text-xs font-extrabold cursor-pointer"
          >
            Apply Filters
          </button>
        </div>
      )}
    </div>
  );
}
