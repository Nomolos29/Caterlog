"use client";

import { StatCard, StatusBadge } from "@/components/utility";
import { TableActionMenu } from "@/components/utility/table-action-menu";
import {
  IMPERSONATION_ROLE_OPTIONS,
  type StaffRole,
  type TeamMember,
} from "@/lib/team/team-helpers";

export interface StaffRolesAndMembersTabProps {
  isGrowth: boolean;
  members: TeamMember[];
  activeStaffEmail: string;
  activeImpersonatedRole?: StaffRole | null;
  onImpersonateRole?: (role: StaffRole | null) => void;
  onSwitchStaffSession: (member: TeamMember) => Promise<void>;
  onEditMember: (member: TeamMember) => void;
  onRemoveMember: (member: TeamMember) => void;
}

export function StaffRolesAndMembersTab({
  isGrowth,
  members,
  activeStaffEmail,
  activeImpersonatedRole,
  onImpersonateRole,
  onSwitchStaffSession,
  onEditMember,
  onRemoveMember,
}: StaffRolesAndMembersTabProps) {
  const activeMembersCount = members.filter(
    (m) => m.status === "Active",
  ).length;
  const copilotOperatorsCount = members.filter(
    (m) => m.permissions.canOverrideCopilot,
  ).length;

  return (
    <div className="space-y-6">
      {/* Growth Tier Allocation Banner */}
      {isGrowth && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
          <div>
            <span className="font-bold text-emerald-950">
              Growth Plan Team Capacity:
            </span>{" "}
            <span className="text-emerald-800">
              Currently using <strong>{members.length} / 5</strong> team seats.
              Full activity &amp; audit logging is enabled.
            </span>
          </div>
          {members.length >= 5 ? (
            <StatusBadge
              label="Seat Limit Reached (5/5)"
              tone="warning"
              className="shrink-0"
            />
          ) : (
            <StatusBadge
              label={`${5 - members.length} Seats Available`}
              tone="success"
              className="shrink-0"
            />
          )}
        </div>
      )}

      {/* Store Owner Role Impersonation & Testing Bar */}
      <div className="bg-indigo-50/80 border border-indigo-200 rounded-2xl p-4 text-xs space-y-3 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="font-bold text-indigo-950 flex items-center gap-2">
              <span>🎭</span> Store Owner Role Impersonation &amp; Preview
            </div>
            <p className="text-indigo-800 text-[11px] mt-0.5">
              Click any role below to preview the exact dashboard view, visible
              menus, and RBAC endpoint restrictions experienced by that staff
              member.
            </p>
          </div>
          {activeImpersonatedRole && (
            <button
              type="button"
              onClick={() => onImpersonateRole?.(null)}
              className="px-3 py-1 bg-indigo-700 text-white font-bold rounded-lg text-xs hover:bg-indigo-800 cursor-pointer transition-colors"
            >
              Exit Preview (Return to Owner)
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {IMPERSONATION_ROLE_OPTIONS.map((item) => (
            <button
              key={item.role}
              type="button"
              onClick={() =>
                onImpersonateRole?.(item.role === "Owner" ? null : item.role)
              }
              className={`px-3 py-1.5 rounded-xl font-semibold text-xs border transition-all cursor-pointer ${
                activeImpersonatedRole === item.role ||
                (!activeImpersonatedRole && item.role === "Owner")
                  ? "bg-indigo-700 text-white border-indigo-700 shadow-xs"
                  : "bg-white text-gray-700 border-indigo-200 hover:bg-indigo-100/60"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Total Staff"
          value={`${members.length} Members`}
          subtext={
            <span className="text-emerald-600 font-semibold">
              {activeMembersCount} active now
            </span>
          }
        />
        <StatCard
          label="Security Model"
          value="Role-Based (RBAC)"
          subtext="Granular financial & order controls"
        />
        <StatCard
          label="Co-Pilot Overrides"
          value={
            <span className="text-emerald-700">
              {copilotOperatorsCount} Operators
            </span>
          }
          subtext="Can takeover live WhatsApp chats"
        />
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[740px]">
            <thead className="bg-gray-50/60 text-[11px] uppercase font-bold text-gray-400 border-b border-gray-100 whitespace-nowrap">
              <tr>
                <th className="py-3 px-6 whitespace-nowrap">Member</th>
                <th className="py-3 px-6 whitespace-nowrap">Role</th>
                <th className="py-3 px-6 whitespace-nowrap">
                  Assigned Permissions
                </th>
                <th className="py-3 px-6 whitespace-nowrap">Status</th>
                <th className="py-3 px-6 text-right whitespace-nowrap">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 whitespace-nowrap">
              {members.map((m) => (
                <tr
                  key={m.id}
                  className="hover:bg-gray-50/60 transition-colors whitespace-nowrap"
                >
                  <td className="py-4 px-6 whitespace-nowrap">
                    <div className="flex items-center gap-3 whitespace-nowrap">
                      <div className="w-9 h-9 rounded-full bg-slate-100 text-slate-800 font-bold text-xs flex items-center justify-center shrink-0">
                        {m.name.charAt(0)}
                      </div>
                      <div className="whitespace-nowrap">
                        <div className="font-semibold text-gray-900 text-xs whitespace-nowrap">
                          {m.name}
                        </div>
                        <div className="text-[11px] text-gray-400 whitespace-nowrap">
                          {m.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6 whitespace-nowrap">
                    <span className="text-xs font-semibold text-gray-800 bg-gray-100 px-2.5 py-1 rounded-lg whitespace-nowrap inline-block">
                      {m.role}
                    </span>
                  </td>
                  <td className="py-4 px-6 text-xs text-gray-600 whitespace-nowrap">
                    <div className="flex items-center gap-1 whitespace-nowrap">
                      {m.permissions.canManageOrders && (
                        <span className="text-[10px] bg-emerald-50 text-emerald-700 font-semibold px-2 py-0.5 rounded-md whitespace-nowrap">
                          Orders
                        </span>
                      )}
                      {m.permissions.canManageInventory && (
                        <span className="text-[10px] bg-blue-50 text-blue-700 font-semibold px-2 py-0.5 rounded-md whitespace-nowrap">
                          Stock
                        </span>
                      )}
                      {m.permissions.canViewPayouts && (
                        <span className="text-[10px] bg-purple-50 text-purple-700 font-semibold px-2 py-0.5 rounded-md whitespace-nowrap">
                          Payouts
                        </span>
                      )}
                      {m.permissions.canOverrideCopilot && (
                        <span className="text-[10px] bg-amber-50 text-amber-700 font-semibold px-2 py-0.5 rounded-md whitespace-nowrap">
                          Co-Pilot
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-6 whitespace-nowrap">
                    <StatusBadge
                      label={m.status}
                      tone={
                        m.status === "Active"
                          ? "success"
                          : m.status === "Suspended"
                            ? "danger"
                            : "warning"
                      }
                    />
                  </td>
                  <td className="py-4 px-6 text-right whitespace-nowrap">
                    <TableActionMenu
                      items={[
                        {
                          label:
                            activeStaffEmail.toLowerCase() ===
                            m.email.toLowerCase()
                              ? `Active Session (${m.role})`
                              : `Sign In As ${m.name}`,
                          icon: "🔑",
                          variant: "emerald",
                          disabled: m.status === "Suspended",
                          onClick: () => void onSwitchStaffSession(m),
                        },
                        ...(m.role !== "Owner"
                          ? [
                              {
                                label: "Edit Permissions & Role",
                                icon: "✏️",
                                onClick: () => onEditMember(m),
                              },
                              {
                                label: "Remove Staff Member",
                                icon: "🗑️",
                                variant: "danger" as const,
                                onClick: () => onRemoveMember(m),
                              },
                            ]
                          : []),
                      ]}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
