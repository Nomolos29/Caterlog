"use client";

import React from "react";
import {
  DataTable,
  StatusBadge,
  type DataTableColumn,
} from "@/components/utility";
import { EmptyState } from "@/components/utility/empty-state";
import { TableActionMenu } from "@/components/utility/table-action-menu";
import { PlusIcon } from "@/components/icons";
import type { SchedulerServiceItem } from "@/hooks/use-bookings";
import { formatLocationLabel } from "@/lib/bookings/bookings-helpers";

export interface BookableServicesTabProps {
  services: SchedulerServiceItem[];
  loading: boolean;
  mutating: boolean;
  onCreateService: () => void;
  onEditService: (service: SchedulerServiceItem) => void;
  onToggleActive: (service: SchedulerServiceItem) => void;
  onDeleteService: (service: SchedulerServiceItem) => void;
}

export function BookableServicesTab({
  services,
  loading,
  mutating,
  onCreateService,
  onEditService,
  onToggleActive,
  onDeleteService,
}: BookableServicesTabProps) {
  if (!loading && services.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 shadow-2xs">
        <EmptyState
          badge="Bookable Services"
          icon="✨"
          title="No Bookable Services Published Yet"
          description="Add services like consultations, salon/beauty sessions, fittings, or catering tastings with photos, commitment fees, and booking cutoff rules."
          action={{
            label: "Add First Service",
            icon: <PlusIcon className="w-4 h-4" />,
            onClick: onCreateService,
          }}
        />
      </div>
    );
  }

  const columns: DataTableColumn<SchedulerServiceItem>[] = [
    {
      key: "service",
      header: "Service & Media",
      render: (svc) => (
        <div className="flex items-center gap-3 min-w-[220px]">
          {svc.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={svc.imageUrl}
              alt={svc.name}
              className="w-11 h-11 rounded-xl object-cover border border-gray-200 shrink-0"
            />
          ) : (
            <div className="w-11 h-11 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-center text-sm shrink-0">
              ✨
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-gray-900 truncate">
                {svc.name}
              </span>
              {svc.category && (
                <StatusBadge label={svc.category} tone="neutral" />
              )}
            </div>
            {svc.description && (
              <p className="text-[11px] text-gray-500 line-clamp-1 max-w-xs">
                {svc.description}
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "duration",
      header: "Duration & Capacity",
      render: (svc) => (
        <div className="whitespace-nowrap">
          <div className="font-semibold text-gray-900">
            {svc.durationMinutes} mins
            {svc.bufferMinutes > 0 ? ` (+${svc.bufferMinutes}m prep)` : ""}
          </div>
          <div className="text-[11px] text-gray-500">
            Max {svc.slotCapacity}{" "}
            {svc.slotCapacity === 1 ? "booking" : "bookings"} / slot ·{" "}
            {formatLocationLabel(svc.locationType)}
          </div>
        </div>
      ),
    },
    {
      key: "pricing",
      header: "Price & Commitment Fee",
      render: (svc) => (
        <div className="whitespace-nowrap space-y-0.5">
          <div className="font-bold text-gray-900">{svc.priceFormatted}</div>
          {svc.requiresDeposit ? (
            <StatusBadge
              label={`${svc.depositFormatted} deposit (${svc.depositHoldMinutes}m hold)`}
              tone="emerald"
            />
          ) : (
            <span className="text-[11px] text-gray-400">No deposit</span>
          )}
        </div>
      ),
    },
    {
      key: "policies",
      header: "Booking Windows & Policies",
      render: (svc) => (
        <div className="whitespace-nowrap text-[11px] text-gray-600 space-y-0.5">
          <div>
            Notice: <strong>{svc.minNoticeHours}h</strong> · Horizon:{" "}
            <strong>{svc.maxAdvanceDays}d</strong>
          </div>
          <div>
            Cancel cutoff: <strong>{svc.cancelCutoffHours}h</strong>
            {svc.customHours && svc.customHours.length > 0
              ? " · Custom Hours"
              : ""}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Visibility",
      render: (svc) => (
        <StatusBadge
          label={svc.isActive ? "Active" : "Paused"}
          tone={svc.isActive ? "success" : "neutral"}
          dot
        />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (svc) => (
        <TableActionMenu
          ariaLabel={`Actions for ${svc.name}`}
          primaryAction={{
            label: "Edit",
            onClick: () => onEditService(svc),
          }}
          items={[
            {
              label: "Edit Service & Photos",
              icon: "✏️",
              onClick: () => onEditService(svc),
            },
            {
              label: svc.isActive
                ? "Pause on Storefront"
                : "Publish on Storefront",
              icon: svc.isActive ? "⏸️" : "▶️",
              variant: svc.isActive ? "default" : "emerald",
              disabled: mutating,
              onClick: () => onToggleActive(svc),
            },
            {
              label: "Delete Service",
              icon: "🗑️",
              variant: "danger",
              disabled: mutating,
              onClick: () => onDeleteService(svc),
            },
          ]}
        />
      ),
    },
  ];

  return (
    <DataTable
      columns={columns}
      data={services}
      rowKey={(row) => row.id}
      loading={loading}
      onRowClick={onEditService}
    />
  );
}
