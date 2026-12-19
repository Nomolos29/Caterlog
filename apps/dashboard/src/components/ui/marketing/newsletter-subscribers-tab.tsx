"use client";

import React, { useMemo, useState } from "react";
import type { MarketingState } from "@/hooks/use-marketing-state";
import { exportMarketingCsv } from "@/lib/marketing/marketing-helpers";
import { Button } from "@/components/utility";

interface NewsletterSubscribersTabProps {
  marketing: MarketingState;
  vendorSlug: string;
}

export function NewsletterSubscribersTab({
  marketing,
  vendorSlug,
}: NewsletterSubscribersTabProps) {
  const {
    subscribers,
    allTags,
    isResellerTier,
    busy,
    addSubscriber,
    removeSubscriber,
    sendBroadcast,
  } = marketing;

  const [subSearch, setSubSearch] = useState("");
  const [newSubEmail, setNewSubEmail] = useState("");
  const [newSubName, setNewSubName] = useState("");
  const [newSubTag, setNewSubTag] = useState("VIP");
  const [bcSubject, setBcSubject] = useState("");
  const [bcMessage, setBcMessage] = useState("");
  const [bcTag, setBcTag] = useState("ALL");

  const filteredSubs = useMemo(() => {
    if (!subSearch.trim()) return subscribers;
    const q = subSearch.toLowerCase();
    return subscribers.filter(
      (s) =>
        s.email.toLowerCase().includes(q) ||
        (s.name || "").toLowerCase().includes(q) ||
        (s.phone || "").toLowerCase().includes(q) ||
        s.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }, [subscribers, subSearch]);

  const activeSubscribersCount = useMemo(
    () => subscribers.filter((s) => s.status === "ACTIVE").length,
    [subscribers],
  );

  const handleAddSubscriber = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubEmail.trim()) return;
    const ok = await addSubscriber({
      email: newSubEmail.trim(),
      name: newSubName.trim() || undefined,
      tags: newSubTag.trim() ? [newSubTag.trim()] : ["Newsletter"],
    });
    if (ok) {
      setNewSubEmail("");
      setNewSubName("");
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bcSubject.trim() || !bcMessage.trim()) return;
    const res = await sendBroadcast({
      subject: bcSubject.trim(),
      message: bcMessage.trim(),
      tagFilter: bcTag,
    });
    if (res) {
      setBcSubject("");
      setBcMessage("");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Newsletter Subscribers
            </h3>
            <p className="text-[11px] text-slate-500">
              Every email or WhatsApp contact captured on your storefront lands
              here.
            </p>
          </div>
          <Button
            variant="default"
            size="xs"
            disabled={subscribers.length === 0}
            onClick={() =>
              exportMarketingCsv(
                `${vendorSlug}-subscribers.csv`,
                ["Email", "Name", "Phone", "Source", "Tags", "Subscribed At"],
                subscribers.map((s) => [
                  s.email,
                  s.name || "",
                  s.phone || "",
                  s.source,
                  s.tags.join("; "),
                  s.subscribedAt,
                ]),
              )
            }
          >
            Export CSV
          </Button>
        </div>

        <form
          onSubmit={handleAddSubscriber}
          className="grid grid-cols-1 sm:grid-cols-12 gap-2"
        >
          <input
            type="text"
            required
            placeholder="Email or WhatsApp *"
            value={newSubEmail}
            onChange={(e) => setNewSubEmail(e.target.value)}
            className="sm:col-span-4 px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <input
            type="text"
            placeholder="Name"
            value={newSubName}
            onChange={(e) => setNewSubName(e.target.value)}
            className="sm:col-span-3 px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <input
            type="text"
            placeholder="Tag"
            value={newSubTag}
            onChange={(e) => setNewSubTag(e.target.value)}
            className="sm:col-span-2 px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <Button
            type="submit"
            variant="solid"
            size="sm"
            disabled={busy}
            className="sm:col-span-3"
          >
            + Add Contact
          </Button>
        </form>

        <input
          type="text"
          placeholder="Search subscribers..."
          value={subSearch}
          onChange={(e) => setSubSearch(e.target.value)}
          className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50"
        />

        {filteredSubs.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
            No subscribers yet.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto">
            {filteredSubs.map((s) => (
              <div
                key={s.id}
                className="py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-900 truncate">
                    {s.email}{" "}
                    {s.phone ? (
                      <span className="font-normal text-emerald-700">
                        · {s.phone}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-semibold">
                      {s.source}
                    </span>
                    {s.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 font-semibold"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="xs"
                  disabled={busy}
                  onClick={() => void removeSubscriber(s.id)}
                  className="text-rose-600 hover:text-rose-700 shrink-0"
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">
          Send Email Broadcast
        </h3>
        {isResellerTier ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            Email Broadcasts are available on Starter, Growth, and Concierge
            plans.
          </div>
        ) : (
          <form onSubmit={handleSendBroadcast} className="space-y-3">
            <select
              value={bcTag}
              onChange={(e) => setBcTag(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="ALL">
                All Active Subscribers ({activeSubscribersCount})
              </option>
              {allTags.map((t) => (
                <option key={t} value={t}>
                  Tag: #{t}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Email subject"
              value={bcSubject}
              onChange={(e) => setBcSubject(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
            <textarea
              rows={5}
              required
              placeholder="Write your announcement, restock alert, or coupon code..."
              value={bcMessage}
              onChange={(e) => setBcMessage(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
            <Button
              type="submit"
              variant="solid"
              fullWidth
              disabled={busy || subscribers.length === 0}
            >
              Send Broadcast Now →
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

export default NewsletterSubscribersTab;
