"use client";

import React, { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { ChatMessageItem, OrderItem, VendorProfile } from "@/lib/types";
import {
  Button,
  DataTable,
  StatCard,
  StatusBadge,
  type DataTableColumn,
} from "../../../utility";
import {
  buildSessionsFromChatAndOrders,
  type SettingsSessionItem,
  type SettingsTabId,
} from "../types";

const SessionDetailModal = dynamic(
  () => import("../../../modals/settings/session-detail-modal"),
  { ssr: false },
);

export interface SettingsConversationsTabProps {
  vendor: VendorProfile;
  chatMessages?: ChatMessageItem[];
  orders?: OrderItem[];
  onNavigateTab: (tab: SettingsTabId) => void;
}

export function SettingsConversationsTab({
  vendor,
  chatMessages = [],
  orders = [],
  onNavigateTab,
}: SettingsConversationsTabProps) {
  const [searchConv, setSearchConv] = useState("");
  const [channelFilter, setChannelFilter] = useState("All channels");
  const [stateFilter, setStateFilter] = useState("All states");
  const [outcomeFilter, setOutcomeFilter] = useState("All outcomes");
  const [sessionModalContent, setSessionModalContent] = useState<{
    title: string;
    body: string;
  } | null>(null);

  const sessions = useMemo(
    () => buildSessionsFromChatAndOrders(chatMessages, orders),
    [chatMessages, orders],
  );
  const escalatedSessions = sessions.filter((s) => s.state === "Needs you");

  const filteredSessions = useMemo(
    () =>
      sessions.filter((s) => {
        const matchesSearch =
          s.customerName.toLowerCase().includes(searchConv.toLowerCase()) ||
          s.threadCode.toLowerCase().includes(searchConv.toLowerCase());
        const matchesChannel =
          channelFilter === "All channels" || s.channel === channelFilter;
        const matchesState =
          stateFilter === "All states" || s.state === stateFilter;
        const matchesOutcome =
          outcomeFilter === "All outcomes" ||
          s.outcome.toLowerCase().includes(outcomeFilter.toLowerCase());
        return (
          matchesSearch && matchesChannel && matchesState && matchesOutcome
        );
      }),
    [sessions, searchConv, channelFilter, stateFilter, outcomeFilter],
  );

  const channelTone = (channel: string) =>
    channel === "Instagram"
      ? "danger"
      : channel === "Facebook"
        ? "info"
        : "emerald";

  const columns: DataTableColumn<SettingsSessionItem>[] = [
    {
      key: "customer",
      header: "Customer / Thread",
      render: (sess) => (
        <div>
          <div className="font-semibold text-gray-900">{sess.customerName}</div>
          <div className="text-[11px] text-gray-400">{sess.threadCode}</div>
        </div>
      ),
    },
    {
      key: "channel",
      header: "Channel",
      render: (sess) => (
        <StatusBadge
          label={`${
            sess.channel === "Instagram"
              ? "📸"
              : sess.channel === "Facebook"
                ? "🔵"
                : "🟢"
          } ${sess.channel}`}
          tone={channelTone(sess.channel)}
        />
      ),
    },
    {
      key: "state",
      header: "State",
      render: (sess) => (
        <StatusBadge
          label={sess.state}
          tone={
            sess.state === "Needs you"
              ? "warning"
              : sess.state === "Automated"
                ? "success"
                : "neutral"
          }
        />
      ),
    },
    {
      key: "outcome",
      header: "Sale Outcome",
      render: (sess) => (
        <div>
          <div className="font-medium text-gray-900">{sess.outcome}</div>
          {sess.amount && (
            <div className="text-[11px] text-gray-500">{sess.amount}</div>
          )}
        </div>
      ),
    },
    {
      key: "time",
      header: "Last Activity",
      cellClassName: "text-gray-500",
      render: (sess) => sess.time,
    },
    {
      key: "actions",
      header: "Action",
      align: "right",
      render: (sess) => (
        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
          <Button
            variant="solid"
            size="xs"
            onClick={() => onNavigateTab("detail")}
          >
            Open Thread
          </Button>
          <Button
            variant="default"
            size="xs"
            onClick={() =>
              setSessionModalContent({
                title: `${sess.customerName} (${sess.threadCode})`,
                body: sess.log,
              })
            }
          >
            Summary
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          variant="highlight"
          label="Co-pilot sessions"
          value={sessions.length}
          subtext="Active WhatsApp selling threads"
        />
        <StatCard
          label="Confirmed sales"
          value={orders.filter((o) => o.status === "PAID").length}
          subtext="Verified paid orders via Monnify"
        />
        <StatCard
          label="Needs your attention"
          value={escalatedSessions.length}
          subtext={
            escalatedSessions.length === 0
              ? "All sessions automated"
              : "Escalated buyer threads"
          }
        />
      </div>

      {escalatedSessions.length > 0 && (
        <div className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="text-amber-700 font-bold text-sm">⚠</span>
            <div className="text-amber-900">
              <span className="font-bold">
                Handoff needed · {escalatedSessions[0].customerName}
              </span>
              <p className="text-[11px] text-amber-800 mt-0.5">
                A customer inquiry requires merchant intervention. Co-pilot is
                paused for this thread; open the conversation to reply.
              </p>
            </div>
          </div>
          <Button
            variant="solid"
            size="sm"
            onClick={() => onNavigateTab("detail")}
            className="shrink-0"
          >
            Open {escalatedSessions[0].threadCode} →
          </Button>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-gray-100">
          <h3 className="text-sm font-bold text-gray-900">Session inbox</h3>
          <p className="text-xs text-gray-400 mt-0.5">
            Session outcomes and automation states are tracked independently
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mt-4">
            <input
              type="text"
              placeholder="Search customer, order or thread"
              value={searchConv}
              onChange={(e) => setSearchConv(e.target.value)}
              className="text-xs px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600"
            />
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              className="text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white"
            >
              <option>All channels</option>
              <option>WhatsApp</option>
              <option>Instagram</option>
              <option>Facebook</option>
            </select>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white"
            >
              <option>All states</option>
              <option>Needs you</option>
              <option>Automated</option>
              <option>Handed over</option>
            </select>
            <select
              value={outcomeFilter}
              onChange={(e) => setOutcomeFilter(e.target.value)}
              className="text-xs px-3 py-2 border border-gray-200 rounded-lg bg-white"
            >
              <option>All outcomes</option>
              <option>Paid</option>
              <option>Not paid</option>
              <option>No sale</option>
              <option>Enquiry only</option>
            </select>
          </div>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-gray-100">
          {filteredSessions.length === 0 ? (
            <div className="py-10 px-4 text-center text-gray-400 text-xs">
              No customer sessions match your filters.
            </div>
          ) : (
            filteredSessions.map((sess) => (
              <div key={`mob-${sess.id}`} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-xs text-gray-900 truncate">
                      {sess.customerName}
                    </div>
                    <div className="text-[11px] text-gray-400">
                      {sess.threadCode} · {sess.time}
                    </div>
                  </div>
                  <StatusBadge
                    label={sess.channel}
                    tone={channelTone(sess.channel)}
                  />
                </div>
                <p className="text-xs text-gray-600 line-clamp-2 break-words [overflow-wrap:anywhere]">
                  {sess.log}
                </p>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="text-[11px] font-semibold text-gray-800 truncate">
                    {sess.outcome} {sess.amount ? `· ${sess.amount}` : ""}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="solid"
                      size="xs"
                      onClick={() => onNavigateTab("detail")}
                    >
                      Open Thread
                    </Button>
                    <Button
                      variant="default"
                      size="xs"
                      onClick={() =>
                        setSessionModalContent({
                          title: `${sess.customerName} (${sess.threadCode})`,
                          body: sess.log,
                        })
                      }
                    >
                      Summary
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block">
          <DataTable
            columns={columns}
            data={filteredSessions}
            rowKey={(s) => s.id}
            className="border-0 rounded-none shadow-none"
            emptyState={
              <div className="py-12 text-center text-gray-400">
                <div className="flex flex-col items-center justify-center">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-3 text-lg font-bold">
                    💬
                  </div>
                  <p className="text-sm font-bold text-gray-900">
                    No customer sessions
                  </p>
                  <p className="text-xs text-gray-400 mt-1 max-w-sm">
                    WhatsApp, Instagram, and Facebook inquiries handled by Sales
                    Co-Pilot or awaiting merchant replies will appear here in
                    real time.
                  </p>
                </div>
              </div>
            }
          />
        </div>

        <div className="p-4 border-t border-gray-100 text-[11px] text-gray-400">
          Showing {filteredSessions.length} of {sessions.length} sessions ·
          Customer messages remain in their native channel threads.
        </div>
      </div>

      {/* Bottom Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="sm:col-span-2 bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-gray-900">When co-pilot stops</h3>
          <p className="text-xs text-gray-600 leading-relaxed">
            Taking over a thread pauses all automated replies in that
            conversation. Unresolved requests remain visible until you resolve
            them; the sale outcome stays paid if an order was already confirmed.
          </p>
          <Button
            variant="default"
            size="sm"
            onClick={() => setStateFilter("Needs you")}
          >
            View escalation queue →
          </Button>
        </div>

        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-3">
          <h3 className="text-xs font-bold text-gray-900">Channel health</h3>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-gray-500">WhatsApp</span>
              <span className="text-emerald-700 font-semibold">
                Connected · Enabled
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Instagram Direct</span>
              <span
                className={`font-semibold ${
                  vendor.instagramConnected ? "text-emerald-700" : "text-amber-700"
                }`}
              >
                {vendor.instagramConnected
                  ? `Connected (${vendor.instagramHandle || "@store"})`
                  : "Reconnect required"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Facebook Messenger</span>
              <span
                className={`font-semibold ${
                  vendor.facebookConnected ? "text-emerald-700" : "text-amber-700"
                }`}
              >
                {vendor.facebookConnected ? "Connected · Enabled" : "Connect Page"}
              </span>
            </div>
          </div>
          <Button
            variant="link"
            size="xs"
            onClick={() => onNavigateTab("setup")}
          >
            Settings → Sales co-pilot → Setup ↗
          </Button>
        </div>
      </div>

      {sessionModalContent && (
        <SessionDetailModal
          session={sessionModalContent}
          onClose={() => setSessionModalContent(null)}
        />
      )}
    </div>
  );
}

export default SettingsConversationsTab;
