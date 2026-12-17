"use client";

import { Button, ModalShell } from "@/components/utility";
import {
  getDefaultPermissionsForRole,
  type StaffRole,
  type TeamMember,
} from "@/lib/team/team-helpers";

export interface EditStaffMemberModalProps {
  member: TeamMember | null;
  onClose: () => void;
  onChange: (next: TeamMember) => void;
  onSave: () => void;
  onRemove: (member: TeamMember) => void;
}

export function EditStaffMemberModal({
  member,
  onClose,
  onChange,
  onSave,
  onRemove,
}: EditStaffMemberModalProps) {
  if (!member) return null;

  return (
    <ModalShell
      open={Boolean(member)}
      onClose={onClose}
      size="md"
      title={`Edit ${member.name}`}
      footer={
        <div className="flex items-center justify-between w-full">
          <Button
            variant="danger-outline"
            size="sm"
            onClick={() => onRemove(member)}
          >
            Remove Staff
          </Button>
          <Button variant="solid" size="sm" onClick={onSave}>
            Save Changes
          </Button>
        </div>
      }
    >
      <div className="space-y-3 text-xs">
        <div>
          <label className="block text-gray-500 font-semibold mb-1">Role</label>
          <select
            value={member.role}
            onChange={(e) => {
              const nextRole = e.target.value as StaffRole;
              onChange({
                ...member,
                role: nextRole,
                permissions: getDefaultPermissionsForRole(nextRole),
              });
            }}
            className="w-full p-2 border border-gray-200 rounded-xl bg-white cursor-pointer"
          >
            <option value="Store Manager">Store Manager</option>
            <option value="Store Attendant">Store Attendant</option>
            <option value="Dispatch Coordinator">
              Dispatch Coordinator (Rider / Fulfillment Only)
            </option>
            <option value="Catalog Editor">
              Catalog Editor (Catalog &amp; Stock Only)
            </option>
            <option value="Accountant">Accountant</option>
          </select>
        </div>
        <div className="border border-gray-100 rounded-xl p-3 space-y-2 bg-gray-50">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={member.permissions.canManageOrders}
              onChange={(e) =>
                onChange({
                  ...member,
                  permissions: {
                    ...member.permissions,
                    canManageOrders: e.target.checked,
                  },
                })
              }
              className="rounded text-emerald-600"
            />
            <span>Can manage orders &amp; mark dispatched</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={member.permissions.canManageInventory}
              onChange={(e) =>
                onChange({
                  ...member,
                  permissions: {
                    ...member.permissions,
                    canManageInventory: e.target.checked,
                  },
                })
              }
              className="rounded text-emerald-600"
            />
            <span>Can manage catalog &amp; stock counts</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={member.permissions.canViewPayouts}
              onChange={(e) =>
                onChange({
                  ...member,
                  permissions: {
                    ...member.permissions,
                    canViewPayouts: e.target.checked,
                  },
                })
              }
              className="rounded text-emerald-600"
            />
            <span>Can view payouts &amp; settlement splits</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={member.permissions.canProcessRefunds}
              onChange={(e) =>
                onChange({
                  ...member,
                  permissions: {
                    ...member.permissions,
                    canProcessRefunds: e.target.checked,
                  },
                })
              }
              className="rounded text-emerald-600"
            />
            <span>Can process customer refunds</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={member.permissions.canOverrideCopilot}
              onChange={(e) =>
                onChange({
                  ...member,
                  permissions: {
                    ...member.permissions,
                    canOverrideCopilot: e.target.checked,
                  },
                })
              }
              className="rounded text-emerald-600"
            />
            <span>Can override WhatsApp Co-Pilot</span>
          </label>
        </div>
      </div>
    </ModalShell>
  );
}
