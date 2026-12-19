import type {
  CommerceEventItem,
  PlatformRole,
  TeamMemberItem,
} from "@/lib/types";

export type StaffRole =
  | "Owner"
  | "Store Manager"
  | "Store Attendant"
  | "Accountant"
  | "Dispatch Coordinator"
  | "Catalog Editor";

export type TeamTab = "roles" | "audit";

export interface TeamPermissions {
  canManageOrders: boolean;
  canManageInventory: boolean;
  canViewPayouts: boolean;
  canProcessRefunds: boolean;
  canOverrideCopilot: boolean;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  status: "Active" | "Invited" | "Suspended";
  lastActive: string;
  permissions: TeamPermissions;
}

export interface AuditEvent {
  id: string;
  actor: string;
  actorType: "OWNER" | "STAFF" | "AI_COPILOT" | "MONNIFY";
  action: string;
  target: string;
  category: "ORDERS" | "INVENTORY" | "PAYOUTS" | "SETTINGS";
  timestamp: string;
  details?: string;
}

export interface SaveTeamMemberInput {
  name: string;
  email: string;
  role: string;
  status?: "Active" | "Invited" | "Suspended";
  canManageOrders?: boolean;
  canManageInventory?: boolean;
  canViewPayouts?: boolean;
  canProcessRefunds?: boolean;
  canOverrideCopilot?: boolean;
}

export interface TeamViewProps {
  vendorName?: string;
  workspaceRole?: PlatformRole;
  teamMembers?: TeamMemberItem[];
  commerceEvents?: CommerceEventItem[];
  activeImpersonatedRole?: StaffRole | null;
  onImpersonateRole?: (role: StaffRole | null) => void;
  onSaveTeamMember?: (input: SaveTeamMemberInput) => Promise<void>;
  onDeleteTeamMember?: (idOrEmail: string) => Promise<void>;
  onOpenTour?: () => void;
}

export const IMPERSONATION_ROLE_OPTIONS: ReadonlyArray<{
  role: StaffRole;
  label: string;
}> = [
  { role: "Owner", label: "👑 Owner (Full)" },
  { role: "Store Manager", label: "👔 Store Manager" },
  { role: "Store Attendant", label: "🛎️ Store Attendant" },
  { role: "Dispatch Coordinator", label: "🚚 Dispatch Coordinator" },
  { role: "Catalog Editor", label: "📦 Catalog Editor" },
  { role: "Accountant", label: "💰 Accountant" },
];

export function getDefaultPermissionsForRole(role: StaffRole): TeamPermissions {
  switch (role) {
    case "Owner":
    case "Store Manager":
      return {
        canManageOrders: true,
        canManageInventory: true,
        canViewPayouts: true,
        canProcessRefunds: true,
        canOverrideCopilot: true,
      };
    case "Dispatch Coordinator":
      return {
        canManageOrders: true,
        canManageInventory: false,
        canViewPayouts: false,
        canProcessRefunds: false,
        canOverrideCopilot: false,
      };
    case "Catalog Editor":
      return {
        canManageOrders: false,
        canManageInventory: true,
        canViewPayouts: false,
        canProcessRefunds: false,
        canOverrideCopilot: false,
      };
    case "Accountant":
      return {
        canManageOrders: false,
        canManageInventory: false,
        canViewPayouts: true,
        canProcessRefunds: true,
        canOverrideCopilot: false,
      };
    case "Store Attendant":
    default:
      return {
        canManageOrders: true,
        canManageInventory: true,
        canViewPayouts: false,
        canProcessRefunds: false,
        canOverrideCopilot: true,
      };
  }
}

export function createDefaultOwnerMember(vendorName?: string): TeamMember {
  return {
    id: "mem-owner",
    name: vendorName || "Store Owner",
    email: "owner@caterlog.store",
    role: "Owner",
    status: "Active",
    lastActive: "Now",
    permissions: getDefaultPermissionsForRole("Owner"),
  };
}

export function mapTeamMembersFromApi(items: TeamMemberItem[]): TeamMember[] {
  return items.map((tm) => ({
    id: tm.id,
    name: tm.name,
    email: tm.email,
    role: (tm.role as StaffRole) || "Store Attendant",
    status: tm.status === "Invited" ? "Invited" : "Active",
    lastActive: tm.lastActiveAt
      ? new Date(tm.lastActiveAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        })
      : "Now",
    permissions: {
      canManageOrders: tm.canManageOrders,
      canManageInventory: tm.canManageInventory,
      canViewPayouts: tm.canViewPayouts,
      canProcessRefunds: tm.canProcessRefunds,
      canOverrideCopilot: tm.canOverrideCopilot,
    },
  }));
}

export function mapAuditEventsFromCommerce(
  commerceEvents: CommerceEventItem[],
  vendorName?: string,
): AuditEvent[] {
  return commerceEvents.map((ev) => ({
    id: ev.id,
    actor:
      ev.actorType === "COPILOT_AUTO"
        ? "AI Sales Co-Pilot"
        : ev.actorType === "WEBHOOK"
          ? "Monnify Settlement Webhook"
          : vendorName || "Store Owner",
    actorType:
      ev.actorType === "COPILOT_AUTO"
        ? "AI_COPILOT"
        : ev.actorType === "WEBHOOK"
          ? "MONNIFY"
          : "OWNER",
    action: ev.eventType.replace(/_/g, " "),
    target: ev.entityId,
    category:
      ev.entityType === "ORDER"
        ? "ORDERS"
        : ev.entityType === "PRODUCT"
          ? "INVENTORY"
          : "SETTINGS",
    timestamp: new Date(ev.createdAt).toLocaleString(),
    details: JSON.stringify(ev.payload || {}),
  }));
}

export function filterAuditEvents(
  auditLogs: AuditEvent[],
  auditSearch: string,
  actorFilter: string,
  categoryFilter: string,
): AuditEvent[] {
  const q = auditSearch.toLowerCase();
  return auditLogs.filter((log) => {
    const matchesSearch =
      log.actor.toLowerCase().includes(q) ||
      log.action.toLowerCase().includes(q) ||
      log.target.toLowerCase().includes(q);
    const matchesActor =
      actorFilter === "ALL" || log.actorType === actorFilter;
    const matchesCategory =
      categoryFilter === "ALL" || log.category === categoryFilter;
    return matchesSearch && matchesActor && matchesCategory;
  });
}

export function exportAuditEventsToCsv(events: AuditEvent[]): void {
  const headers = [
    "Timestamp",
    "Actor",
    "Actor Type",
    "Action",
    "Target",
    "Category",
    "Details",
  ];
  const rows = events.map((e) => [
    `"${e.timestamp}"`,
    `"${e.actor}"`,
    e.actorType,
    `"${e.action}"`,
    `"${e.target}"`,
    e.category,
    `"${e.details || ""}"`,
  ]);
  const csvContent =
    "data:text/csv;charset=utf-8," +
    [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", `caterlog-audit-log-${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
