"use client";

import { Button, ModalShell } from "@/components/utility";
import type { StaffRole, TeamPermissions } from "@/lib/team/team-helpers";

export interface InviteStaffModalProps {
  open: boolean;
  onClose: () => void;
  inviteName: string;
  onInviteNameChange: (value: string) => void;
  inviteEmail: string;
  onInviteEmailChange: (value: string) => void;
  inviteRole: StaffRole;
  onInviteRoleChange: (role: StaffRole) => void;
  invitePerms: TeamPermissions;
  onInvitePermsChange: (perms: TeamPermissions) => void;
  onSendInvite: () => void;
}

export function InviteStaffModal({
  open,
  onClose,
  inviteName,
  onInviteNameChange,
  inviteEmail,
  onInviteEmailChange,
  inviteRole,
  onInviteRoleChange,
  invitePerms,
  onInvitePermsChange,
  onSendInvite,
}: InviteStaffModalProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="md"
      title="Invite Team Member"
      subtitle="Add staff to help manage orders and WhatsApp chat."
      footer={
        <>
          <Button variant="default" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="solid"
            size="sm"
            disabled={!inviteEmail || !inviteName}
            onClick={onSendInvite}
          >
            Send Invite
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">
            Full Name *
          </label>
          <input
            type="text"
            placeholder="e.g. Segun Adebayo"
            value={inviteName}
            onChange={(e) => onInviteNameChange(e.target.value)}
            className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">
            Email Address *
          </label>
          <input
            type="email"
            placeholder="segun@niastores.ng"
            value={inviteEmail}
            onChange={(e) => onInviteEmailChange(e.target.value)}
            className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-gray-700 mb-1">
            Role Preset
          </label>
          <select
            value={inviteRole}
            onChange={(e) => onInviteRoleChange(e.target.value as StaffRole)}
            className="w-full bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500 cursor-pointer"
          >
            <option value="Store Attendant">
              Store Attendant (Orders &amp; Chat)
            </option>
            <option value="Store Manager">
              Store Manager (Orders, Stock, Price)
            </option>
            <option value="Dispatch Coordinator">
              Dispatch Coordinator (Rider / Fulfillment Only)
            </option>
            <option value="Catalog Editor">
              Catalog Editor (Catalog &amp; Stock Editor Only)
            </option>
            <option value="Accountant">
              Accountant (Financials &amp; Settlement)
            </option>
          </select>
        </div>

        {/* Permissions Checkboxes */}
        <div className="border border-gray-100 rounded-2xl p-4 space-y-2 bg-gray-50/50">
          <div className="text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1">
            Customized Permissions
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={invitePerms.canManageOrders}
              onChange={(e) =>
                onInvitePermsChange({
                  ...invitePerms,
                  canManageOrders: e.target.checked,
                })
              }
              className="rounded text-emerald-600 cursor-pointer"
            />
            <span className="text-gray-700">
              Can view &amp; update order status
            </span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={invitePerms.canManageInventory}
              onChange={(e) =>
                onInvitePermsChange({
                  ...invitePerms,
                  canManageInventory: e.target.checked,
                })
              }
              className="rounded text-emerald-600 cursor-pointer"
            />
            <span className="text-gray-700">
              Can update stock counts &amp; wholesale margins
            </span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={invitePerms.canOverrideCopilot}
              onChange={(e) =>
                onInvitePermsChange({
                  ...invitePerms,
                  canOverrideCopilot: e.target.checked,
                })
              }
              className="rounded text-emerald-600 cursor-pointer"
            />
            <span className="text-gray-700">
              Can takeover WhatsApp AI Co-Pilot conversations
            </span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={invitePerms.canViewPayouts}
              onChange={(e) =>
                onInvitePermsChange({
                  ...invitePerms,
                  canViewPayouts: e.target.checked,
                })
              }
              className="rounded text-emerald-600 cursor-pointer"
            />
            <span className="text-gray-700">
              Can view Monnify settlement accounts &amp; payout splits
            </span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={invitePerms.canProcessRefunds}
              onChange={(e) =>
                onInvitePermsChange({
                  ...invitePerms,
                  canProcessRefunds: e.target.checked,
                })
              }
              className="rounded text-emerald-600 cursor-pointer"
            />
            <span className="text-gray-700">
              Can issue instant Monnify customer refunds
            </span>
          </label>
        </div>
      </div>
    </ModalShell>
  );
}
