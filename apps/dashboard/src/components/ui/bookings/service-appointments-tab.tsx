"use client";

import React, { useMemo } from "react";
import {
  Button,
  CopyButton,
  DataTable,
  Pagination,
  StatusBadge,
  type DataTableColumn,
} from "@/components/utility";
import { EmptyState } from "@/components/utility/empty-state";
import {
  TableActionMenu,
  type TableActionMenuItem,
} from "@/components/utility/table-action-menu";
import {
  UniversalRecordFilter,
  type UniversalRecordFilterState,
} from "@/components/utility/universal-record-filter";
import { PlusIcon } from "@/components/icons";
import type {
  SchedulerAppointmentItem,
  SchedulerServiceItem,
} from "@/hooks/use-bookings";
import {
  APPOINTMENT_DATE_SCOPE_OPTIONS,
  APPOINTMENT_DEPOSIT_OPTIONS,
  APPOINTMENT_LOCATION_OPTIONS,
  APPOINTMENT_SORT_OPTIONS,
  APPOINTMENT_STATUS_OPTIONS,
  buildPublicAppointmentUrl,
  buildWeekAgendaDays,
  formatLocationLabel,
  resolveAppointmentStatusTone,
  resolveDepositStatusTone,
  type AppointmentDateScope,
  type AppointmentsDisplayMode,
  type AppointmentSortBy,
} from "@/lib/bookings/bookings-helpers";

export interface ServiceAppointmentsTabProps {
  appointments: SchedulerAppointmentItem[];
  filteredAppointments: SchedulerAppointmentItem[];
  paginatedAppointments: SchedulerAppointmentItem[];
  services: SchedulerServiceItem[];
  loading: boolean;
  updating: boolean;
  totalServerAppointments: number;
  hasMoreServerAppointments: boolean;
  loadingMoreServerAppointments: boolean;
  onLoadOlderAppointments: () => void;
  displayMode: AppointmentsDisplayMode;
  onDisplayModeChange: (mode: AppointmentsDisplayMode) => void;
  agendaAnchorDate: string;
  onAgendaAnchorDateChange: (date: string) => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  dateScope: AppointmentDateScope;
  onDateScopeChange: (scope: AppointmentDateScope) => void;
  serviceFilter: string;
  onServiceFilterChange: (serviceId: string) => void;
  depositFilter: string;
  onDepositFilterChange: (depositStatus: string) => void;
  sortBy: AppointmentSortBy;
  onSortByChange: (sort: AppointmentSortBy) => void;
  universalFilter: UniversalRecordFilterState;
  onUniversalFilterChange: (next: UniversalRecordFilterState) => void;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  onOpenNewAppointment: () => void;
  onOpenCreateService: () => void;
  onOpenReschedule: (appt: SchedulerAppointmentItem) => void;
  getCalendarIcsUrl: (bookingCode: string) => string;
  onQuickUpdate: (
    appt: SchedulerAppointmentItem,
    updates: {
      status?: SchedulerAppointmentItem["status"];
      depositAction?: "MARK_PAID" | "REFUND" | "FORFEIT";
      checkIn?: boolean;
      cancelReason?: string;
    },
    toastMessage: string,
  ) => void;
}

export function ServiceAppointmentsTab({
  appointments,
  filteredAppointments,
  paginatedAppointments,
  services,
  loading,
  updating,
  totalServerAppointments,
  hasMoreServerAppointments,
  loadingMoreServerAppointments,
  onLoadOlderAppointments,
  displayMode,
  onDisplayModeChange,
  agendaAnchorDate,
  onAgendaAnchorDateChange,
  searchQuery,
  onSearchQueryChange,
  dateScope,
  onDateScopeChange,
  serviceFilter,
  onServiceFilterChange,
  depositFilter,
  onDepositFilterChange,
  sortBy,
  onSortByChange,
  universalFilter,
  onUniversalFilterChange,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onOpenNewAppointment,
  onOpenCreateService,
  onOpenReschedule,
  getCalendarIcsUrl,
  onQuickUpdate,
}: ServiceAppointmentsTabProps) {
  const buildActionItems = (
    appt: SchedulerAppointmentItem,
  ): TableActionMenuItem[] => {
    const isTerminal =
      appt.status === "CANCELLED" ||
      appt.status === "COMPLETED" ||
      appt.status === "EXPIRED";

    const items: TableActionMenuItem[] = [];

    if (appt.status === "PENDING" || appt.status === "DEPOSIT_PENDING") {
      items.push({
        label: "Confirm Appointment",
        icon: "✓",
        variant: "emerald",
        disabled: updating,
        onClick: () =>
          onQuickUpdate(
            appt,
            { status: "CONFIRMED" },
            `Confirmed appointment #${appt.bookingCode}.`,
          ),
      });
    }

    if (appt.depositNaira > 0 && appt.depositStatus === "PENDING") {
      items.push({
        label: "Verify Commitment Deposit",
        icon: "💳",
        variant: "emerald",
        disabled: updating,
        onClick: () =>
          onQuickUpdate(
            appt,
            { depositAction: "MARK_PAID" },
            `Marked commitment deposit paid for #${appt.bookingCode}.`,
          ),
      });
    }

    if (!isTerminal && !appt.checkedInAt) {
      items.push({
        label: "Check In Customer",
        icon: "📍",
        disabled: updating,
        onClick: () =>
          onQuickUpdate(
            appt,
            { checkIn: true },
            `Checked in ${appt.customerName} for #${appt.bookingCode}.`,
          ),
      });
    }

    if (!isTerminal) {
      items.push({
        label: "Reschedule / Audit Log",
        icon: "🗓️",
        disabled: updating,
        onClick: () => onOpenReschedule(appt),
      });
      items.push({
        label: "Mark Completed",
        icon: "✅",
        variant: "emerald",
        disabled: updating,
        onClick: () =>
          onQuickUpdate(
            appt,
            { status: "COMPLETED" },
            `Marked #${appt.bookingCode} as completed.`,
          ),
      });
    }

    items.push({
      label: "Download Calendar (.ics)",
      icon: "📅",
      onClick: () => {
        if (typeof window !== "undefined") {
          window.open(getCalendarIcsUrl(appt.bookingCode), "_blank");
        }
      },
    });

    if (!isTerminal) {
      items.push({
        label:
          appt.depositStatus === "PAID"
            ? "Mark No-Show & Forfeit Deposit"
            : "Mark No-Show",
        icon: "⚠️",
        variant: "danger",
        disabled: updating,
        onClick: () =>
          onQuickUpdate(
            appt,
            {
              status: "NO_SHOW",
              ...(appt.depositStatus === "PAID"
                ? { depositAction: "FORFEIT" }
                : {}),
            },
            `Marked #${appt.bookingCode} as no-show.`,
          ),
      });

      items.push({
        label:
          appt.depositStatus === "PAID"
            ? "Cancel & Refund Deposit"
            : "Cancel Appointment",
        icon: "✕",
        variant: "danger",
        disabled: updating,
        onClick: () =>
          onQuickUpdate(
            appt,
            {
              status: "CANCELLED",
              cancelReason: "Cancelled by vendor",
              ...(appt.depositStatus === "PAID"
                ? { depositAction: "REFUND" }
                : {}),
            },
            `Cancelled appointment #${appt.bookingCode}.`,
          ),
      });
    }

    return items;
  };

  const columns: DataTableColumn<SchedulerAppointmentItem>[] = [
    {
      key: "code",
      header: "Ref / Customer",
      render: (appt) => (
        <div className="space-y-0.5 whitespace-nowrap">
          <div className="flex items-center gap-1.5">
            <span className="font-mono font-bold text-gray-900">
              #{appt.bookingCode}
            </span>
            <CopyButton
              value={buildPublicAppointmentUrl(appt.bookingCode)}
              label="Link"
              copiedLabel="Copied"
              size="xs"
              variant="ghost"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-gray-800">
              {appt.customerName}
            </span>
            {appt.customerSummary?.isVerifiedCustomer && (
              <StatusBadge label="CRM" tone="emerald" />
            )}
          </div>
          <div className="text-[11px] text-gray-500">
            {appt.customerPhone}
            {appt.customerSummary && appt.customerSummary.totalOrdersCount > 0
              ? ` · ${appt.customerSummary.totalOrdersCount} orders (${appt.customerSummary.lifetimeSpendFormatted})`
              : ""}
          </div>
        </div>
      ),
    },
    {
      key: "service",
      header: "Service & Mode",
      render: (appt) => (
        <div className="flex items-center gap-2.5 whitespace-nowrap">
          {appt.serviceImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={appt.serviceImageUrl}
              alt={appt.serviceName}
              className="w-9 h-9 rounded-xl object-cover border border-gray-200 shrink-0"
            />
          ) : (
            <div className="w-9 h-9 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center text-xs shrink-0">
              🗓️
            </div>
          )}
          <div>
            <div className="font-bold text-gray-900">{appt.serviceName}</div>
            <div className="text-[11px] text-gray-500">
              {appt.durationMinutes}m · {formatLocationLabel(appt.locationType)}
              {appt.partySize > 1 ? ` · ${appt.partySize} guests` : ""}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: "slot",
      header: "Date & Slot",
      render: (appt) => (
        <div className="whitespace-nowrap">
          <div className="font-bold text-gray-900">{appt.appointmentDate}</div>
          <div className="text-[11px] text-gray-500 font-mono">
            {appt.startTime} – {appt.endTime}
          </div>
          {appt.checkedInAt && (
            <div className="text-[10px] font-semibold text-emerald-700 mt-0.5">
              ✓ Checked in{" "}
              {new Date(appt.checkedInAt).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>
          )}
        </div>
      ),
    },
    {
      key: "fee",
      header: "Fee & Commitment Deposit",
      render: (appt) => (
        <div className="space-y-1 whitespace-nowrap">
          <div className="font-bold text-gray-900">{appt.priceFormatted}</div>
          {appt.depositNaira > 0 ? (
            <div className="flex items-center gap-1.5">
              <StatusBadge
                label={`${appt.depositFormatted} · ${appt.depositStatus}`}
                tone={resolveDepositStatusTone(appt.depositStatus)}
              />
            </div>
          ) : (
            <span className="text-[11px] text-gray-400">No upfront deposit</span>
          )}
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (appt) => (
        <StatusBadge
          label={appt.status.replace(/_/g, " ")}
          tone={resolveAppointmentStatusTone(appt.status)}
          dot
        />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (appt) => (
        <TableActionMenu
          ariaLabel={`Actions for ${appt.bookingCode}`}
          primaryAction={
            appt.status === "PENDING" || appt.status === "DEPOSIT_PENDING"
              ? {
                  label: "Confirm",
                  onClick: () =>
                    onQuickUpdate(
                      appt,
                      { status: "CONFIRMED" },
                      `Confirmed appointment #${appt.bookingCode}.`,
                    ),
                }
              : appt.status === "CONFIRMED" || appt.status === "RESCHEDULED"
                ? {
                    label: "Reschedule",
                    onClick: () => onOpenReschedule(appt),
                  }
                : undefined
          }
          items={buildActionItems(appt)}
        />
      ),
    },
  ];

  const weekDays = useMemo(
    () => buildWeekAgendaDays(agendaAnchorDate),
    [agendaAnchorDate],
  );

  const shiftAgendaWeek = (deltaDays: number) => {
    const [y, m, d] = agendaAnchorDate.split("-").map(Number);
    const dt = new Date(Date.UTC(y || 2026, (m || 1) - 1, (d || 1) + deltaDays));
    onAgendaAnchorDateChange(dt.toISOString().slice(0, 10));
  };

  if (!loading && appointments.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs">
        <EmptyState
          badge="Service Scheduler"
          icon="🗓️"
          title="No Service Appointments Yet"
          description={
            services.length === 0
              ? "Publish your first bookable service with pricing, duration, photos, and commitment fee so customers can reserve time slots on your storefront."
              : "Share your storefront booking page or record a walk-in / phone appointment manually."
          }
          action={
            services.length === 0
              ? {
                  label: "Create First Bookable Service",
                  icon: <PlusIcon className="w-4 h-4" />,
                  onClick: onOpenCreateService,
                }
              : {
                  label: "New Manual Appointment",
                  icon: <PlusIcon className="w-4 h-4" />,
                  onClick: onOpenNewAppointment,
                }
          }
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filter & View Switcher Toolbar */}
      <div className="bg-white p-3.5 rounded-2xl border border-gray-100 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Date Scope Quick Pills + Search */}
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="inline-flex items-center bg-gray-100 p-1 rounded-xl">
              {APPOINTMENT_DATE_SCOPE_OPTIONS.map((opt) => {
                const active = dateScope === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onDateScopeChange(opt.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? "bg-white text-gray-900 shadow-2xs"
                        : "text-gray-600 hover:text-gray-900"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search #APT code, customer, phone, or service..."
              className="text-xs bg-gray-50 border border-gray-200 rounded-xl px-3.5 py-2 focus:outline-none focus:border-emerald-500 flex-1 min-w-[220px] max-w-sm"
            />
          </div>

          {/* Right Controls: Universal Filter + Table/Agenda Toggle */}
          <div className="flex flex-wrap items-center gap-2">
            <UniversalRecordFilter
              value={universalFilter}
              onChange={onUniversalFilterChange}
              groupLabel="Status"
              channelOptions={APPOINTMENT_LOCATION_OPTIONS}
              groupOptions={APPOINTMENT_STATUS_OPTIONS}
            />

            <div className="inline-flex items-center bg-gray-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => onDisplayModeChange("table")}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  displayMode === "table"
                    ? "bg-white text-gray-900 shadow-2xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                Table
              </button>
              <button
                type="button"
                onClick={() => onDisplayModeChange("agenda")}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  displayMode === "agenda"
                    ? "bg-white text-gray-900 shadow-2xs"
                    : "text-gray-600 hover:text-gray-900"
                }`}
              >
                Week Agenda
              </button>
            </div>
          </div>
        </div>

        {/* Secondary Precision Filters Row: Service, Deposit Status, Sort & Record Count */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={serviceFilter}
              onChange={(e) => onServiceFilterChange(e.target.value)}
              aria-label="Filter by service"
              className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 text-xs text-gray-700"
            >
              <option value="ALL">All Services ({services.length})</option>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={depositFilter}
              onChange={(e) => onDepositFilterChange(e.target.value)}
              aria-label="Filter by deposit status"
              className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 text-xs text-gray-700"
            >
              {APPOINTMENT_DEPOSIT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) =>
                onSortByChange(e.target.value as AppointmentSortBy)
              }
              aria-label="Sort appointments"
              className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 text-xs text-gray-700"
            >
              {APPOINTMENT_SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 text-gray-500">
            <span>
              Matching{" "}
              <strong className="text-gray-900">
                {filteredAppointments.length}
              </strong>{" "}
              of{" "}
              <strong className="text-gray-900">
                {Math.max(appointments.length, totalServerAppointments)}
              </strong>{" "}
              appointments
            </span>
            {hasMoreServerAppointments && (
              <Button
                variant="default"
                size="xs"
                loading={loadingMoreServerAppointments}
                onClick={onLoadOlderAppointments}
              >
                Load Older
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* DISPLAY MODE A: PAGINATED DATA TABLE */}
      {displayMode === "table" ? (
        <div className="space-y-2">
          <DataTable
            columns={columns}
            data={paginatedAppointments}
            rowKey={(row) => row.id}
            loading={loading}
            emptyState={
              <div className="bg-white rounded-2xl border border-gray-200 p-10 text-center text-xs text-gray-500">
                No appointments match the active search or filters.
              </div>
            }
          />
          {filteredAppointments.length > 0 && (
            <Pagination
              page={page}
              pageSize={pageSize}
              totalItems={filteredAppointments.length}
              onPageChange={onPageChange}
              onPageSizeChange={onPageSizeChange}
              pageSizeOptions={[10, 15, 25, 50, 100]}
            />
          )}
        </div>
      ) : (
        /* DISPLAY MODE B: 7-DAY WEEK CALENDAR AGENDA */
        <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2">
              <Button
                variant="default"
                size="xs"
                onClick={() => shiftAgendaWeek(-7)}
              >
                ← Prev Week
              </Button>
              <input
                type="date"
                value={agendaAnchorDate}
                onChange={(e) => onAgendaAnchorDateChange(e.target.value)}
                className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-1.5 text-xs font-semibold text-gray-800"
              />
              <Button
                variant="default"
                size="xs"
                onClick={() => shiftAgendaWeek(7)}
              >
                Next Week →
              </Button>
            </div>
            <span className="text-xs text-gray-500">
              Week of <strong>{weekDays[0]?.iso}</strong> to{" "}
              <strong>{weekDays[6]?.iso}</strong>
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
            {weekDays.map((day) => {
              const dayItems = filteredAppointments
                .filter((a) => a.appointmentDate === day.iso)
                .sort((a, b) => a.startTime.localeCompare(b.startTime));

              return (
                <div
                  key={day.iso}
                  className={`rounded-xl border p-2.5 min-h-[180px] flex flex-col gap-2 ${
                    day.isToday
                      ? "border-emerald-300 bg-emerald-50/30"
                      : "border-gray-100 bg-gray-50/40"
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-gray-100 pb-1.5">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-gray-400">
                        {day.weekdayShort}
                      </div>
                      <div className="text-xs font-extrabold text-gray-900">
                        {day.dayNum}
                      </div>
                    </div>
                    <StatusBadge
                      label={dayItems.length}
                      tone={dayItems.length > 0 ? "emerald" : "neutral"}
                    />
                  </div>

                  {dayItems.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-[11px] text-gray-400">
                      Open
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {dayItems.map((appt) => (
                        <div
                          key={appt.id}
                          onClick={() => onOpenReschedule(appt)}
                          className="p-2 rounded-lg bg-white border border-gray-200 shadow-2xs space-y-1 cursor-pointer hover:border-emerald-500 transition-colors"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-[10px] font-bold text-emerald-800">
                              {appt.startTime}
                            </span>
                            <StatusBadge
                              label={appt.status.slice(0, 4)}
                              tone={resolveAppointmentStatusTone(appt.status)}
                            />
                          </div>
                          <div className="text-xs font-bold text-gray-900 truncate">
                            {appt.customerName}
                          </div>
                          <div className="text-[11px] text-gray-500 truncate">
                            {appt.serviceName}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
