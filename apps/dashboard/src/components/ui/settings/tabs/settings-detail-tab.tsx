"use client";

import React, { useEffect, useMemo, useState } from "react";
import type {
  BuyerSession,
  ChatMessageItem,
  OrderItem,
  VendorProfile,
} from "@/lib/types";
import { Button, StatusBadge } from "../../../utility";
import {
  buildLiveMessages,
  type SettingsMessageItem,
  type SettingsTabId,
} from "../types";

export interface SettingsDetailTabProps {
  vendor: VendorProfile;
  chatMessages?: ChatMessageItem[];
  orders?: OrderItem[];
  activeBuyerSession?: BuyerSession | null;
  onSendVendorManualEcho?: (text: string, buyerPhone?: string) => Promise<void>;
  onNavigateToOrder?: (orderCode: string) => void;
  onNavigateTab: (tab: SettingsTabId) => void;
}

export function SettingsDetailTab({
  vendor,
  chatMessages = [],
  orders = [],
  activeBuyerSession,
  onSendVendorManualEcho,
  onNavigateToOrder,
  onNavigateTab,
}: SettingsDetailTabProps) {
  const liveMessages = useMemo(
    () => buildLiveMessages(chatMessages, vendor.businessName),
    [chatMessages, vendor.businessName],
  );
  const [messages, setMessages] = useState<SettingsMessageItem[]>(liveMessages);
  const [merchantReplyText, setMerchantReplyText] = useState("");
  const [threadTakenOver, setThreadTakenOver] = useState(false);
  const [replySuccess, setReplySuccess] = useState(false);

  useEffect(() => {
    setMessages(liveMessages);
  }, [liveMessages]);

  const linkedOrder =
    orders.find(
      (o) =>
        activeBuyerSession?.buyerPhone &&
        o.customerPhone === activeBuyerSession.buyerPhone,
    ) ||
    orders[0] ||
    null;

  const threadIdLabel = activeBuyerSession?.buyerPhone
    ? `WA-${activeBuyerSession.buyerPhone.slice(-4)}`
    : "WA-LIVE";
  const threadCustomerName =
    linkedOrder?.customerName ||
    activeBuyerSession?.buyerPhone ||
    "Customer Conversation";

  const handleToggleTakeover = async () => {
    if (threadTakenOver) {
      await onSendVendorManualEcho?.("resume", activeBuyerSession?.buyerPhone);
      setThreadTakenOver(false);
    } else {
      await onSendVendorManualEcho?.(
        "Hello, I have stepped in as the store owner to assist you directly.",
        activeBuyerSession?.buyerPhone,
      );
      setThreadTakenOver(true);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!merchantReplyText.trim()) return;
    const text = merchantReplyText.trim();
    const newMsg: SettingsMessageItem = {
      id: `m-${Date.now()}`,
      sender: vendor.businessName || "Store Owner",
      type: "merchant",
      time: "Just now",
      text,
    };
    setMessages((prev) => [...prev, newMsg]);
    setMerchantReplyText("");
    setThreadTakenOver(true);
    setReplySuccess(true);
    if (onSendVendorManualEcho) {
      await onSendVendorManualEcho(text, activeBuyerSession?.buyerPhone);
    }
    setTimeout(() => setReplySuccess(false), 3000);
  };

  if (messages.length === 0) {
    return (
      <div className="space-y-6">
        <Button
          variant="link"
          size="xs"
          onClick={() => onNavigateTab("conversations")}
        >
          ← Back to conversations
        </Button>
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-xs space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-xl mx-auto">
            💬
          </div>
          <h3 className="text-base font-bold text-gray-900">
            No Active Messages
          </h3>
          <p className="text-xs text-gray-400 max-w-sm mx-auto">
            No live conversation selected or recorded yet. Inbound customer
            WhatsApp inquiries will appear here.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-gray-500 mb-1 flex items-center gap-1.5">
            <Button
              variant="link"
              size="xs"
              onClick={() => onNavigateTab("conversations")}
            >
              ← Back to conversations
            </Button>
            <span>/</span>
            <span>{threadIdLabel}</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-gray-900">
            {threadCustomerName}
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            WhatsApp · {threadIdLabel}
            {linkedOrder ? ` · Linked order ${linkedOrder.shortCode}` : ""}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <StatusBadge label="Sale: Paid" tone="emerald" />
            <StatusBadge label="Request: Needs you" tone="warning" />
            <StatusBadge
              label={
                threadTakenOver
                  ? "You are active (Co-pilot paused)"
                  : "Automation paused"
              }
              tone={threadTakenOver ? "success" : "neutral"}
            />
          </div>
        </div>

        <Button
          variant={threadTakenOver ? "highlight" : "solid"}
          size="md"
          onClick={() => void handleToggleTakeover()}
          className="self-start sm:self-center"
        >
          {threadTakenOver
            ? "🤖 Hand Back to Co-Pilot"
            : "💬 Take over conversation"}
        </Button>
      </div>

      {/* 2 Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4 min-w-0">
          <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6 shadow-xs">
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-4 gap-2">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-gray-900">
                  Omnichannel conversation
                </h3>
                <p className="text-[11px] text-gray-400 truncate">
                  All times WAT · Replies sync to the native thread
                </p>
              </div>
              <StatusBadge label="WA / IG / FB" tone="success" />
            </div>

            <div className="space-y-3.5 text-xs max-h-[60vh] sm:max-h-[540px] overflow-y-auto overflow-x-hidden pr-1">
              {messages.map((m) => {
                if (m.type === "system") {
                  const isPayment = m.sender.includes("Payment");
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl p-3 text-[11px] border break-words [overflow-wrap:anywhere] ${
                        isPayment
                          ? "bg-[#ecfdf5] border-emerald-200 text-emerald-950"
                          : "bg-[#f0f4ff] border-blue-100 text-blue-900"
                      }`}
                    >
                      <div
                        className={`flex justify-between items-center gap-2 font-semibold mb-0.5 ${
                          isPayment ? "text-emerald-800" : "text-blue-700"
                        }`}
                      >
                        <span className="truncate">{m.sender}</span>
                        <span className="shrink-0">{m.time}</span>
                      </div>
                      <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                        {m.text}
                      </p>
                    </div>
                  );
                }

                if (m.type === "buyer") {
                  const isUnresolved = m.sender.includes("Unresolved");
                  return (
                    <div
                      key={m.id}
                      className={`border rounded-xl p-3 max-w-[90%] sm:max-w-[85%] min-w-0 ${
                        isUnresolved
                          ? "bg-amber-50/50 border-amber-200"
                          : "bg-gray-50 border-gray-100"
                      }`}
                    >
                      <div
                        className={`flex justify-between items-center gap-2 text-[11px] mb-1 ${
                          isUnresolved
                            ? "text-amber-800 font-semibold"
                            : "text-gray-400"
                        }`}
                      >
                        <span className="font-semibold text-gray-900 truncate">
                          {m.sender}
                        </span>
                        <span className="shrink-0">{m.time}</span>
                      </div>
                      <p
                        className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${
                          isUnresolved
                            ? "text-gray-900 font-medium"
                            : "text-gray-800"
                        }`}
                      >
                        {m.text}
                      </p>
                    </div>
                  );
                }

                if (m.type === "merchant") {
                  return (
                    <div
                      key={m.id}
                      className="ml-auto bg-[#0d5c3a] text-white border border-[#0d5c3a] rounded-xl p-3 max-w-[90%] sm:max-w-[85%] min-w-0"
                    >
                      <div className="flex justify-between items-center gap-2 text-[11px] text-emerald-100 mb-1">
                        <span className="font-semibold truncate">{m.sender}</span>
                        <span className="shrink-0">{m.time}</span>
                      </div>
                      <p className="text-white whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                        {m.text}
                      </p>
                    </div>
                  );
                }

                return (
                  <div
                    key={m.id}
                    className="ml-auto bg-emerald-50 border border-emerald-100 rounded-xl p-3 max-w-[90%] sm:max-w-[85%] min-w-0"
                  >
                    <div className="flex justify-between items-center gap-2 text-[11px] text-emerald-700 mb-1">
                      <span className="font-semibold truncate">{m.sender}</span>
                      <span className="shrink-0">{m.time}</span>
                    </div>
                    <p className="text-gray-800 whitespace-pre-wrap break-words [overflow-wrap:anywhere]">
                      {m.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-gray-900">
                Merchant handoff
              </h3>
              <StatusBadge
                label={threadTakenOver ? "Active Handled" : "Open"}
                tone={threadTakenOver ? "success" : "warning"}
              />
            </div>

            {!threadTakenOver ? (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs space-y-1">
                <div className="font-semibold text-amber-900 flex items-center gap-1.5">
                  <span>⚠</span>
                  <span>Delivery promise requires you</span>
                </div>
                <p className="text-[11px] text-amber-800 leading-relaxed">
                  Customer changed from pickup to delivery and asked for a
                  guaranteed time. Co-pilot cannot agree to this request.
                </p>
              </div>
            ) : (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs space-y-1">
                <div className="font-semibold text-emerald-900 flex items-center gap-1.5">
                  <span>✓</span>
                  <span>You are handling this customer thread</span>
                </div>
                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  Automation is paused. You can respond directly in the box
                  below.
                </p>
              </div>
            )}

            <div className="text-xs divide-y divide-gray-100 pt-1">
              <div className="py-2 flex justify-between text-gray-600">
                <span>Automation</span>
                <span className="font-semibold text-gray-900">
                  {threadTakenOver ? "Paused" : "Paused for this thread"}
                </span>
              </div>
              <div className="py-2 flex justify-between text-gray-600">
                <span>Assigned to</span>
                <span className="font-semibold text-gray-900">
                  {vendor.businessName || "Shop owner"}
                </span>
              </div>
            </div>

            <Button
              variant={threadTakenOver ? "highlight" : "solid"}
              size="md"
              fullWidth
              onClick={() => void handleToggleTakeover()}
            >
              {threadTakenOver
                ? "🤖 Hand Back to Co-Pilot"
                : "💬 Take over conversation"}
            </Button>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-3 text-xs">
            <h3 className="text-xs font-bold text-gray-900">Order context</h3>
            {linkedOrder ? (
              <>
                <div className="divide-y divide-gray-100">
                  <div className="py-2 flex justify-between">
                    <span className="text-gray-500">Order</span>
                    <span className="font-semibold text-gray-900">
                      {linkedOrder.shortCode}
                    </span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-gray-500">Customer total</span>
                    <span className="font-semibold text-gray-900">
                      {linkedOrder.totalAmountFormatted}
                    </span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-gray-500">Payment status</span>
                    <span className="font-semibold text-gray-900">
                      {linkedOrder.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="py-2 flex justify-between">
                    <span className="text-gray-500">Channel</span>
                    <span className="font-semibold text-emerald-700">
                      {linkedOrder.salesChannel || "WHATSAPP"}
                    </span>
                  </div>
                </div>

                <Button
                  variant="default"
                  size="md"
                  fullWidth
                  onClick={() => onNavigateToOrder?.(linkedOrder.shortCode)}
                >
                  Open order →
                </Button>
              </>
            ) : (
              <p className="text-[11px] text-gray-500">
                No order linked to this conversation yet. When the customer
                confirms an item, it will appear here automatically.
              </p>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs space-y-3">
            <h3 className="text-xs font-bold text-gray-900">
              Reply as {vendor.businessName || "Store"}
            </h3>
            <form onSubmit={handleSendReply} className="space-y-3">
              <textarea
                value={merchantReplyText}
                onChange={(e) => setMerchantReplyText(e.target.value)}
                placeholder="Take over to write a reply..."
                rows={3}
                className="w-full text-xs p-2.5 border border-gray-200 rounded-lg focus:outline-none focus:border-emerald-600 resize-none"
              />
              {replySuccess && (
                <div className="text-[11px] text-emerald-700 bg-emerald-50 p-2 rounded">
                  ✓ Reply sent to customer on WhatsApp thread.
                </div>
              )}
              <Button
                type="submit"
                variant="solid"
                size="md"
                fullWidth
                disabled={!merchantReplyText.trim()}
              >
                Send reply
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default SettingsDetailTab;
