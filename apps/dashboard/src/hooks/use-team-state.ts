"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation, useAsyncQuery } from "@/hooks/use-async";
import { notify } from "@/components/utility/feedback-provider";
import type {
  CommerceEventItem,
  PlatformRole,
  TeamMemberItem,
} from "@/lib/types";
import {
  createDefaultOwnerMember,
  exportAuditEventsToCsv,
  filterAuditEvents,
  getDefaultPermissionsForRole,
  mapAuditEventsFromCommerce,
  mapTeamMembersFromApi,
  type AuditEvent,
  type SaveTeamMemberInput,
  type StaffRole,
  type TeamMember,
  type TeamPermissions,
  type TeamTab,
} from "@/lib/team/team-helpers";

interface UseTeamStateParams {
  vendorName?: string;
  workspaceRole: PlatformRole;
  teamMembers: TeamMemberItem[];
  commerceEvents: CommerceEventItem[];
  onSaveTeamMember?: (input: SaveTeamMemberInput) => Promise<void>;
  onDeleteTeamMember?: (idOrEmail: string) => Promise<void>;
}

export function useTeamState({
  vendorName,
  workspaceRole,
  teamMembers,
  commerceEvents,
  onSaveTeamMember,
  onDeleteTeamMember,
}: UseTeamStateParams) {
  const [activeTab, setActiveTab] = useState<TeamTab>("roles");
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [upgradeCapModalOpen, setUpgradeCapModalOpen] = useState(false);
  const [editMember, setEditMember] = useState<TeamMember | null>(null);

  const isGrowth = workspaceRole === "growth";

  // Invite Form State
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRole, setInviteRole] = useState<StaffRole>("Store Attendant");
  const [invitePerms, setInvitePerms] = useState<TeamPermissions>(() =>
    getDefaultPermissionsForRole("Store Attendant"),
  );

  // Audit Filters
  const [auditSearch, setAuditSearch] = useState("");
  const [actorFilter, setActorFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");

  // Team Data (hydrated from database TeamMember table when present)
  const [members, setMembers] = useState<TeamMember[]>(() => [
    createDefaultOwnerMember(vendorName),
  ]);

  useEffect(() => {
    if (teamMembers && teamMembers.length > 0) {
      setMembers(mapTeamMembersFromApi(teamMembers));
    } else if (vendorName) {
      setMembers((prev) =>
        prev.map((m) =>
          m.id === "mem-owner" ? { ...m, name: vendorName } : m,
        ),
      );
    }
  }, [teamMembers, vendorName]);

  // Audit Trail (hydrated from database CommerceEvent table)
  const [auditLogs, setAuditLogs] = useState<AuditEvent[]>([]);

  useEffect(() => {
    if (!commerceEvents || commerceEvents.length === 0) return;
    setAuditLogs(mapAuditEventsFromCommerce(commerceEvents, vendorName));
  }, [commerceEvents, vendorName]);

  // Current active staff session via strict useAsyncQuery
  const [activeStaffEmail, setActiveStaffEmail] = useState<string>(
    "owner@caterlog.store",
  );
  const [activeStaffRole, setActiveStaffRole] = useState<string>("Owner");

  useAsyncQuery([], {
    fetcher: async () => api.getCurrentSession(),
    onSuccess: (res) => {
      if (res.authenticated && res.session) {
        setActiveStaffEmail(res.session.email || "owner@caterlog.store");
        setActiveStaffRole(res.session.staffRole || "Owner");
      }
    },
  });

  const onSaveTeamMemberRef = useRef(onSaveTeamMember);
  onSaveTeamMemberRef.current = onSaveTeamMember;
  const onDeleteTeamMemberRef = useRef(onDeleteTeamMember);
  onDeleteTeamMemberRef.current = onDeleteTeamMember;

  const switchStaffSessionMutation = useAsyncMutation(
    async (member: TeamMember) => {
      const res = await api.staffLogin(member.email);
      setActiveStaffEmail(res.session.email || member.email);
      setActiveStaffRole(res.session.staffRole || member.role);
      return member;
    },
    {
      fallbackErrorMessage: "Could not switch staff session.",
      onSuccess: (member) => {
        notify.success(
          `Switched active session to ${member.name} (${member.role})`,
        );
      },
    },
  );

  const saveMemberMutation = useAsyncMutation(
    async (input: SaveTeamMemberInput) => {
      if (onSaveTeamMemberRef.current) {
        await onSaveTeamMemberRef.current(input);
      }
      return input;
    },
    {
      fallbackErrorMessage: "Could not save team member changes.",
    },
  );

  const deleteMemberMutation = useAsyncMutation(
    async (member: TeamMember) => {
      if (onDeleteTeamMemberRef.current) {
        await onDeleteTeamMemberRef.current(member.email);
      }
      setMembers((prev) => prev.filter((item) => item.id !== member.id));
      return member;
    },
    {
      fallbackErrorMessage: "Could not remove staff member.",
      onSuccess: (member) => {
        notify.success(`Removed ${member.name} from team.`);
      },
    },
  );

  const handleSwitchStaffSession = useCallback(
    async (member: TeamMember) => {
      await switchStaffSessionMutation.run(member);
    },
    [switchStaffSessionMutation],
  );

  const handleInviteRoleChange = useCallback((nextRole: StaffRole) => {
    setInviteRole(nextRole);
    setInvitePerms(getDefaultPermissionsForRole(nextRole));
  }, []);

  const handleSendInvite = useCallback(() => {
    if (!inviteEmail || !inviteName) return;

    void saveMemberMutation.run({
      name: inviteName,
      email: inviteEmail,
      role: inviteRole,
      status: "Invited",
      ...invitePerms,
    });

    const newMember: TeamMember = {
      id: `mem-${Date.now()}`,
      name: inviteName,
      email: inviteEmail,
      role: inviteRole,
      status: "Invited",
      lastActive: "Pending",
      permissions: invitePerms,
    };
    setMembers((prev) => [...prev, newMember]);

    const logEvent: AuditEvent = {
      id: `aud-${Date.now()}`,
      actor: vendorName || "Store Owner",
      actorType: "OWNER",
      action: `Invited New Team Member (${inviteRole})`,
      target: inviteEmail,
      category: "SETTINGS",
      timestamp: "Just now",
      details: `Granted: ${Object.entries(invitePerms)
        .filter(([, v]) => v)
        .map(([k]) => k.replace("can", ""))
        .join(", ")}`,
    };
    setAuditLogs((prev) => [logEvent, ...prev]);

    notify.success(`Invitation sent to ${inviteEmail}!`);
    setInviteEmail("");
    setInviteName("");
    setInviteModalOpen(false);
  }, [inviteEmail, inviteName, inviteRole, invitePerms, vendorName, saveMemberMutation]);

  const handleSaveEditedMember = useCallback(() => {
    if (!editMember) return;
    void saveMemberMutation.run({
      name: editMember.name,
      email: editMember.email,
      role: editMember.role,
      status: editMember.status,
      ...editMember.permissions,
    });
    setMembers((prev) =>
      prev.map((m) => (m.id === editMember.id ? editMember : m)),
    );
    notify.success(`Updated permissions for ${editMember.name}.`);
    setEditMember(null);
  }, [editMember, saveMemberMutation]);

  const handleRemoveMember = useCallback(
    (member: TeamMember) => {
      void deleteMemberMutation.run(member);
      if (editMember?.id === member.id) {
        setEditMember(null);
      }
    },
    [deleteMemberMutation, editMember],
  );

  const handleOpenInviteOrUpgrade = useCallback(() => {
    if (isGrowth && members.length >= 5) {
      setUpgradeCapModalOpen(true);
    } else {
      setInviteModalOpen(true);
    }
  }, [isGrowth, members.length]);

  const filteredAudit = useMemo(
    () =>
      filterAuditEvents(auditLogs, auditSearch, actorFilter, categoryFilter),
    [auditLogs, auditSearch, actorFilter, categoryFilter],
  );

  const handleExportAudit = useCallback(() => {
    exportAuditEventsToCsv(filteredAudit);
  }, [filteredAudit]);

  return {
    activeTab,
    setActiveTab,
    isGrowth,
    members,
    auditLogs,
    filteredAudit,
    activeStaffEmail,
    activeStaffRole,
    inviteModalOpen,
    setInviteModalOpen,
    upgradeCapModalOpen,
    setUpgradeCapModalOpen,
    editMember,
    setEditMember,
    inviteEmail,
    setInviteEmail,
    inviteName,
    setInviteName,
    inviteRole,
    handleInviteRoleChange,
    invitePerms,
    setInvitePerms,
    auditSearch,
    setAuditSearch,
    actorFilter,
    setActorFilter,
    categoryFilter,
    setCategoryFilter,
    handleSwitchStaffSession,
    handleSendInvite,
    handleSaveEditedMember,
    handleRemoveMember,
    handleOpenInviteOrUpgrade,
    handleExportAudit,
  };
}
