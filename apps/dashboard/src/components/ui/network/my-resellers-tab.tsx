"use client";

import React from "react";
import type { ResellerMirror } from "@/lib/types";
import type { PendingResellerInvite } from "@/lib/network/network-helpers";
import {
  Button,
  DataTable,
  StatusBadge,
  ViewTitleHeading,
  type DataTableColumn,
} from "../../utility";

export interface MyResellersTabProps {
  resellerMirrors: ResellerMirror[];
  inviteEmail: string;
  onChangeInviteEmail: (value: string) => void;
  inviteSent: boolean;
  onSendInvite: () => void;
  pendingInvites: PendingResellerInvite[];
  onSelectReseller: (mirror: ResellerMirror) => void;
}

export function MyResellersTab({
  resellerMirrors,
  inviteEmail,
  onChangeInviteEmail,
  inviteSent,
  onSendInvite,
  pendingInvites,
  onSelectReseller,
}: MyResellersTabProps) {
  const columns: DataTableColumn<ResellerMirror>[] = [
    {
      key: "partner",
      header: "Partner / Store",
      render: (mirror) => (
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-extrabold text-xs flex items-center justify-center shrink-0">
            {(mirror.supplierName || mirror.supplierSlug || "R")
              .slice(0, 1)
              .toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="font-bold text-gray-900 truncate">
              {mirror.supplierName || mirror.supplierSlug || mirror.supplierId}
            </div>
            {mirror.supplierSlug && (
              <div className="text-[11px] font-mono text-gray-400">
                @{mirror.supplierSlug}
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "items",
      header: "Mirrored Items",
      render: (mirror) => `${mirror.mirroredProductSkus.length} products`,
    },
    {
      key: "markup",
      header: "Markup Rule",
      cellClassName: "font-mono text-gray-700",
      render: (mirror) => `+${(mirror.defaultMarkupBps / 100).toFixed(0)}%`,
    },
    {
      key: "status",
      header: "Sync Status",
      align: "right",
      render: (mirror) => (
        <div className="inline-flex items-center gap-2">
          <StatusBadge label={mirror.status} tone="success" />
          <span className="text-[11px] font-bold text-emerald-700">
            Profile →
          </span>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <ViewTitleHeading
            size="md"
            titleHeading="My Resellers Network"
            description="Manage sub-resellers authorized to mirror your products and sell downstream."
          />
          <div className="flex items-center gap-2">
            <input
              type="email"
              placeholder="reseller@example.ng"
              value={inviteEmail}
              onChange={(e) => onChangeInviteEmail(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
            />
            <Button variant="solid" size="md" onClick={onSendInvite}>
              {inviteSent ? "✓ Sent" : "Invite Reseller"}
            </Button>
          </div>
        </div>

        <div className="border border-gray-100 rounded-2xl p-4 bg-gray-50/50 flex flex-wrap gap-4 text-xs text-gray-600">
          <span className="font-bold text-gray-900">
            Default Reseller Permissions:
          </span>
          <span>✓ View shared wholesale stock</span>
          <span>✓ Set custom retail markup</span>
          <span>✕ Cannot edit master catalog inventory</span>
        </div>
      </div>

      {pendingInvites.length > 0 && (
        <div className="bg-white rounded-3xl border border-gray-100 p-6 shadow-2xs space-y-3">
          <h3 className="text-xs font-bold text-gray-900 uppercase tracking-wider">
            Pending Invitations ({pendingInvites.length})
          </h3>
          <div className="divide-y divide-gray-100 text-xs">
            {pendingInvites.map((inv) => (
              <div
                key={inv.email}
                className="py-2.5 flex items-center justify-between"
              >
                <div>
                  <span className="font-semibold text-gray-900">
                    {inv.email}
                  </span>
                  <span className="text-[11px] text-gray-400 ml-2">
                    Sent {inv.sentAt}
                  </span>
                </div>
                <StatusBadge label="Pending Acceptance" tone="warning" />
              </div>
            ))}
          </div>
        </div>
      )}

      {resellerMirrors.length > 0 ? (
        <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-2xs">
          <div className="p-5 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900">
              Active Network Mirrors ({resellerMirrors.length})
            </h3>
            <StatusBadge label="Live DB Synced" tone="emerald" dot />
          </div>
          <DataTable
            columns={columns}
            data={resellerMirrors}
            rowKey={(m) => m.id}
            onRowClick={onSelectReseller}
            className="border-0 rounded-none shadow-none"
          />
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-gray-100 p-10 text-center shadow-2xs space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl mx-auto">
            👥
          </div>
          <h3 className="text-sm font-bold text-gray-900">
            No Resellers Connected Yet
          </h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            Send an invite to downstream distributors, retail partners, or
            affiliate vendors to allow them to mirror your inventory.
          </p>
        </div>
      )}
    </div>
  );
}

export default MyResellersTab;
