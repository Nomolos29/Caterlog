"use client";

import dynamic from "next/dynamic";
import { ExportIcon, PlusIcon } from "@/components/icons";
import {
  Button,
  StatusBadge,
  TabBar,
  ViewTitleHeading,
} from "@/components/utility";
import { useTeamState } from "@/hooks/use-team-state";
import type {
  StaffRole,
  TeamMember,
  TeamTab,
  TeamViewProps,
} from "@/lib/team/team-helpers";

export type { StaffRole, TeamMember };

const TabSkeleton = () => (
  <div className="h-64 rounded-2xl border border-gray-100 bg-white animate-pulse" />
);

const StaffRolesAndMembersTab = dynamic(
  () =>
    import("@/components/ui/team/staff-roles-members-tab").then(
      (m) => m.StaffRolesAndMembersTab,
    ),
  { ssr: false, loading: TabSkeleton },
);

const TeamAuditLogTab = dynamic(
  () =>
    import("@/components/ui/team/team-audit-log-tab").then(
      (m) => m.TeamAuditLogTab,
    ),
  { ssr: false, loading: TabSkeleton },
);

const InviteStaffModal = dynamic(
  () =>
    import("@/components/modals/team/invite-staff-modal").then(
      (m) => m.InviteStaffModal,
    ),
  { ssr: false },
);

const EditStaffMemberModal = dynamic(
  () =>
    import("@/components/modals/team/edit-staff-member-modal").then(
      (m) => m.EditStaffMemberModal,
    ),
  { ssr: false },
);

const UpgradeStaffCapModal = dynamic(
  () =>
    import("@/components/modals/team/upgrade-staff-cap-modal").then(
      (m) => m.UpgradeStaffCapModal,
    ),
  { ssr: false },
);

export function TeamView({
  vendorName,
  workspaceRole = "growth",
  teamMembers = [],
  commerceEvents = [],
  activeImpersonatedRole,
  onImpersonateRole,
  onSaveTeamMember,
  onDeleteTeamMember,
  onOpenTour,
}: TeamViewProps) {
  const team = useTeamState({
    vendorName,
    workspaceRole,
    teamMembers,
    commerceEvents,
    onSaveTeamMember,
    onDeleteTeamMember,
  });

  const atGrowthLimit = team.isGrowth && team.members.length >= 5;

  return (
    <div className="space-y-6 sm:space-y-8 max-w-7xl mx-auto pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <ViewTitleHeading
          size="lg"
          titleHeading="Team & Activity Log"
          description="Manage staff roles, operational permissions, and monitor the chronological audit log."
        />
        <div className="flex items-center gap-2">
          {team.activeTab === "audit" ? (
            <Button
              variant="default"
              size="sm"
              leftIcon={<ExportIcon className="w-3.5 h-3.5 text-gray-500" />}
              onClick={team.handleExportAudit}
            >
              Export Audit CSV
            </Button>
          ) : (
            <div className="flex items-center gap-2">
              {onOpenTour && (
                <Button
                  variant="highlight"
                  size="sm"
                  onClick={onOpenTour}
                  title="Learn how Roles, Sub-Accounts & RBAC Scopes work"
                >
                  <span>🧭</span>
                  <span className="hidden sm:inline">Team Guide</span>
                  <span className="sm:hidden">Guide</span>
                </Button>
              )}
              {atGrowthLimit && (
                <StatusBadge
                  label="Growth limit: 5/5 seats"
                  tone="warning"
                  className="hidden sm:inline-flex"
                />
              )}
              <Button
                variant="solid"
                size="sm"
                leftIcon={<PlusIcon className="w-3.5 h-3.5" />}
                onClick={team.handleOpenInviteOrUpgrade}
                className={
                  atGrowthLimit ? "!bg-amber-600 hover:!bg-amber-700" : undefined
                }
              >
                {team.isGrowth && team.members.length >= 4
                  ? "Upgrade for More Seats"
                  : "Invite Team Member"}
              </Button>
            </div>
          )}
        </div>
      </div>

      {/* View Sub-Tabs */}
      <TabBar<TeamTab>
        activeTab={team.activeTab}
        onChange={team.setActiveTab}
        tabs={[
          {
            id: "roles",
            label: "Team Permissions & Roles",
            badge: team.members.length,
          },
          {
            id: "audit",
            label: "Activity & Audit Log",
            badge: team.auditLogs.length,
          },
        ]}
      />

      {/* Lazy-Loaded Tabs */}
      {team.activeTab === "roles" && (
        <StaffRolesAndMembersTab
          isGrowth={team.isGrowth}
          members={team.members}
          activeStaffEmail={team.activeStaffEmail}
          activeImpersonatedRole={activeImpersonatedRole}
          onImpersonateRole={onImpersonateRole}
          onSwitchStaffSession={team.handleSwitchStaffSession}
          onEditMember={team.setEditMember}
          onRemoveMember={team.handleRemoveMember}
        />
      )}

      {team.activeTab === "audit" && (
        <TeamAuditLogTab
          filteredAudit={team.filteredAudit}
          auditSearch={team.auditSearch}
          onAuditSearchChange={team.setAuditSearch}
          actorFilter={team.actorFilter}
          onActorFilterChange={team.setActorFilter}
          categoryFilter={team.categoryFilter}
          onCategoryFilterChange={team.setCategoryFilter}
        />
      )}

      {/* Lazy-Loaded Modals */}
      {team.inviteModalOpen && (
        <InviteStaffModal
          open={team.inviteModalOpen}
          onClose={() => team.setInviteModalOpen(false)}
          inviteName={team.inviteName}
          onInviteNameChange={team.setInviteName}
          inviteEmail={team.inviteEmail}
          onInviteEmailChange={team.setInviteEmail}
          inviteRole={team.inviteRole}
          onInviteRoleChange={team.handleInviteRoleChange}
          invitePerms={team.invitePerms}
          onInvitePermsChange={team.setInvitePerms}
          onSendInvite={team.handleSendInvite}
        />
      )}

      {team.editMember && (
        <EditStaffMemberModal
          member={team.editMember}
          onClose={() => team.setEditMember(null)}
          onChange={team.setEditMember}
          onSave={team.handleSaveEditedMember}
          onRemove={team.handleRemoveMember}
        />
      )}

      {team.upgradeCapModalOpen && (
        <UpgradeStaffCapModal
          open={team.upgradeCapModalOpen}
          onClose={() => team.setUpgradeCapModalOpen(false)}
        />
      )}
    </div>
  );
}
