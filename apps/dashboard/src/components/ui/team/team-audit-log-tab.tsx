"use client";

import type { AuditEvent } from "@/lib/team/team-helpers";

export interface TeamAuditLogTabProps {
  filteredAudit: AuditEvent[];
  auditSearch: string;
  onAuditSearchChange: (value: string) => void;
  actorFilter: string;
  onActorFilterChange: (value: string) => void;
  categoryFilter: string;
  onCategoryFilterChange: (value: string) => void;
}

export function TeamAuditLogTab({
  filteredAudit,
  auditSearch,
  onAuditSearchChange,
  actorFilter,
  onActorFilterChange,
  categoryFilter,
  onCategoryFilterChange,
}: TeamAuditLogTabProps) {
  return (
    <div className="space-y-6">
      {/* Audit Filters Bar */}
      <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-gray-400 text-xs">
            🔍
          </span>
          <input
            type="text"
            placeholder="Search audit actions, SKU, order code..."
            value={auditSearch}
            onChange={(e) => onAuditSearchChange(e.target.value)}
            className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-9 pr-3.5 py-2 text-xs text-gray-900 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={actorFilter}
            onChange={(e) => onActorFilterChange(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-700 font-semibold focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Actors</option>
            <option value="STAFF">Human Staff</option>
            <option value="AI_COPILOT">AI Co-Pilot</option>
            <option value="MONNIFY">Monnify System</option>
            <option value="OWNER">Store Owner</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => onCategoryFilterChange(e.target.value)}
            className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs text-gray-700 font-semibold focus:outline-none cursor-pointer"
          >
            <option value="ALL">All Categories</option>
            <option value="ORDERS">Orders &amp; Dispatch</option>
            <option value="INVENTORY">Inventory &amp; Stock</option>
            <option value="PAYOUTS">Settlement &amp; Splits</option>
            <option value="SETTINGS">Settings &amp; Integrations</option>
          </select>
        </div>
      </div>

      {/* Audit Trail List */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs overflow-hidden">
        <div className="divide-y divide-gray-100">
          {filteredAudit.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-gray-50 text-gray-400 flex items-center justify-center mx-auto text-xl">
                📜
              </div>
              <div className="text-xs font-bold text-gray-900">
                No team audit logs yet
              </div>
              <div className="text-xs text-gray-400 max-w-sm mx-auto">
                Actions performed by store staff, riders, or automated webhook
                workers will be recorded here in an immutable audit ledger.
              </div>
            </div>
          ) : (
            filteredAudit.map((log) => (
              <div
                key={log.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-gray-50/70 transition-colors"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                      log.actorType === "AI_COPILOT"
                        ? "bg-emerald-100 text-emerald-800"
                        : log.actorType === "MONNIFY"
                          ? "bg-purple-100 text-purple-800"
                          : "bg-blue-100 text-blue-800"
                    }`}
                  >
                    {log.actorType === "AI_COPILOT"
                      ? "🤖"
                      : log.actorType === "MONNIFY"
                        ? "💳"
                        : "👤"}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-gray-900">
                        {log.action}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-gray-100 text-gray-700 font-semibold">
                        {log.target}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      By{" "}
                      <span className="font-semibold text-gray-800">
                        {log.actor}
                      </span>
                      {log.details && <span> — {log.details}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center pl-12 sm:pl-0">
                  <span className="text-[11px] font-semibold text-gray-400 whitespace-nowrap">
                    {log.timestamp}
                  </span>
                  <span
                    className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                      log.category === "ORDERS"
                        ? "bg-emerald-50 text-emerald-700"
                        : log.category === "PAYOUTS"
                          ? "bg-purple-50 text-purple-700"
                          : log.category === "INVENTORY"
                            ? "bg-blue-50 text-blue-700"
                            : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    {log.category}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
