"use client";

import React, { useCallback, useEffect, useState } from "react";
import { api, buildStorefrontUrl } from "@/lib/api";
import { notify } from "../ui/feedback-provider";
import type { DiscountItem, PlatformRole, VendorProfile } from "@/lib/types";

type MarketingTab =
  | "newsletter"
  | "forms"
  | "bar-popup"
  | "abandoned"
  | "campaigns"
  | "segments";

type MarketingOverviewData = Awaited<ReturnType<typeof api.getMarketingOverview>>;

interface MarketingViewProps {
  vendor: VendorProfile;
  discounts: DiscountItem[];
  activeWorkspace?: PlatformRole;
}

export function MarketingView({
  vendor,
  discounts,
  activeWorkspace = "growth",
}: MarketingViewProps) {
  const [tab, setTab] = useState<MarketingTab>("newsletter");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<MarketingOverviewData | null>(null);
  const [busy, setBusy] = useState(false);

  // Newsletter state
  const [subSearch, setSubSearch] = useState("");
  const [newSubEmail, setNewSubEmail] = useState("");
  const [newSubName, setNewSubName] = useState("");
  const [newSubPhone, setNewSubPhone] = useState("");
  const [newSubTag, setNewSubTag] = useState("VIP");
  const [bcSubject, setBcSubject] = useState("");
  const [bcMessage, setBcMessage] = useState("");
  const [bcTag, setBcTag] = useState("ALL");

  // Lead Form Builder state
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formAutoReply, setFormAutoReply] = useState(
    "Thank you! We received your request and will message you on WhatsApp shortly."
  );

  // Announcement Bar & Welcome Popup state
  const [barEnabled, setBarEnabled] = useState(false);
  const [barText, setBarText] = useState("");
  const [barCtaLabel, setBarCtaLabel] = useState("");
  const [barBgColor, setBarBgColor] = useState("#0d5c3a");
  const [barTextColor, setBarTextColor] = useState("#ffffff");
  const [popupEnabled, setPopupEnabled] = useState(false);
  const [popupHeadline, setPopupHeadline] = useState("");
  const [popupSubtitle, setPopupSubtitle] = useState("");
  const [popupDiscountCode, setPopupDiscountCode] = useState("");
  const [popupDelay, setPopupDelay] = useState(4);
  const [popupCollectWa, setPopupCollectWa] = useState(true);

  // Campaign UTM state
  const [campName, setCampName] = useState("");
  const [campSource, setCampSource] = useState("instagram");
  const [campMedium, setCampMedium] = useState("social");
  const [campSlug, setCampSlug] = useState("");

  const isResellerTier = activeWorkspace === "reseller";
  const storefrontBaseUrl = buildStorefrontUrl(vendor.slug).replace(/\/+$/, "");

  const loadOverview = useCallback(async () => {
    try {
      const res = await api.getMarketingOverview();
      setData(res);
      setBarEnabled(Boolean(res.marketing.announcementBar.enabled));
      setBarText(res.marketing.announcementBar.text || "");
      setBarCtaLabel(res.marketing.announcementBar.ctaLabel || "");
      setBarBgColor(res.marketing.announcementBar.bgColor || "#0d5c3a");
      setBarTextColor(res.marketing.announcementBar.textColor || "#ffffff");
      setPopupEnabled(Boolean(res.marketing.welcomePopup.enabled));
      setPopupHeadline(res.marketing.welcomePopup.headline || "");
      setPopupSubtitle(res.marketing.welcomePopup.subtitle || "");
      setPopupDiscountCode(res.marketing.welcomePopup.discountCode || "");
      setPopupDelay(res.marketing.welcomePopup.delaySeconds ?? 4);
      setPopupCollectWa(res.marketing.welcomePopup.collectWhatsApp ?? true);
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not load Marketing & Funnels.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    notify.success(`${label} copied to clipboard!`);
  };

  const exportCsv = (filename: string, headers: string[], rows: string[][]) => {
    const csv = [
      headers.join(","),
      ...rows.map((r) =>
        r.map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`).join(",")
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleAddSubscriber = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubEmail.trim()) return;
    setBusy(true);
    try {
      await api.addMarketingSubscriber({
        email: newSubEmail.trim(),
        name: newSubName.trim() || undefined,
        phone: newSubPhone.trim() || undefined,
        tags: newSubTag.trim() ? [newSubTag.trim()] : ["Newsletter"],
      });
      setNewSubEmail("");
      setNewSubName("");
      setNewSubPhone("");
      notify.success("Subscriber added to your list!");
      await loadOverview();
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not add subscriber.");
    } finally {
      setBusy(false);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bcSubject.trim() || !bcMessage.trim()) return;
    setBusy(true);
    try {
      const res = await api.sendMarketingBroadcast({
        subject: bcSubject.trim(),
        message: bcMessage.trim(),
        tagFilter: bcTag,
      });
      setBcSubject("");
      setBcMessage("");
      notify.success(
        res.deliveryMode === "RESEND_LIVE"
          ? `Email broadcast delivered to ${res.sentCount} subscriber(s)!`
          : `Broadcast logged for ${res.sentCount} subscriber(s). Configure RESEND_API_KEY to dispatch live emails.`
      );
      await loadOverview();
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not send broadcast.");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    setBusy(true);
    try {
      await api.saveMarketingLeadForm({
        title: formTitle.trim(),
        description: formDesc.trim(),
        autoReplyMessage: formAutoReply.trim(),
      });
      setFormTitle("");
      setFormDesc("");
      notify.success("Lead capture form published!");
      await loadOverview();
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not create form.");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveBarPopup = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.saveMarketingBarAndPopup({
        announcementBar: {
          enabled: barEnabled,
          text: barText,
          ctaLabel: barCtaLabel,
          bgColor: barBgColor,
          textColor: barTextColor,
        },
        welcomePopup: {
          enabled: popupEnabled,
          headline: popupHeadline,
          subtitle: popupSubtitle,
          discountCode: popupDiscountCode,
          delaySeconds: popupDelay,
          collectWhatsApp: popupCollectWa,
        },
      });
      notify.success("Storefront Announcement Bar & Welcome Popup saved live!");
      await loadOverview();
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not save settings.");
    } finally {
      setBusy(false);
    }
  };

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campName.trim()) return;
    setBusy(true);
    try {
      await api.createMarketingCampaign({
        name: campName.trim(),
        utmSource: campSource,
        utmMedium: campMedium,
        utmCampaign:
          campSlug.trim() ||
          campName
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-"),
      });
      setCampName("");
      setCampSlug("");
      notify.success("Trackable UTM Campaign Link created!");
      await loadOverview();
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not create campaign link.");
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-xs font-semibold text-slate-500">
        Loading Marketing &amp; Funnels CRM…
      </div>
    );
  }

  const m = data?.marketing;
  const subscribers = m?.subscribers ?? [];
  const filteredSubs = subscribers.filter((s) => {
    if (!subSearch.trim()) return true;
    const q = subSearch.toLowerCase();
    return (
      s.email.toLowerCase().includes(q) ||
      (s.name || "").toLowerCase().includes(q) ||
      (s.phone || "").toLowerCase().includes(q) ||
      s.tags.some((t) => t.toLowerCase().includes(q))
    );
  });
  const allTags = Array.from(new Set(subscribers.flatMap((s) => s.tags)));
  const forms = m?.forms ?? [];
  const submissions = m?.submissions ?? [];
  const campaigns = m?.campaigns ?? [];
  const abandonedOrders = data?.abandonedOrders ?? [];
  const segments = data?.segments;

  const tabs: Array<{ id: MarketingTab; label: string; count?: number }> = [
    { id: "newsletter", label: "Newsletter & Broadcasts", count: subscribers.length },
    { id: "forms", label: "Lead Forms & Inbox", count: submissions.filter((s) => s.status === "NEW").length || undefined },
    { id: "bar-popup", label: "Bar & Welcome Popup" },
    { id: "abandoned", label: "Abandoned Recovery", count: abandonedOrders.length || undefined },
    { id: "campaigns", label: "Campaign Links (UTM)", count: campaigns.length || undefined },
    { id: "segments", label: "Smart Segments" },
  ];

  return (
    <div className="space-y-6">
      {/* Header KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Active Subscribers
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {subscribers.filter((s) => s.status === "ACTIVE").length}
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
            Synced from storefront &amp; forms
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Lead Form Inquiries
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{submissions.length}</div>
          <div className="text-[11px] text-amber-700 font-semibold mt-0.5">
            {submissions.filter((s) => s.status === "NEW").length} awaiting follow-up
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Recoverable Orders
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">{abandonedOrders.length}</div>
          <div className="text-[11px] text-slate-500 font-semibold mt-0.5">
            ₦{abandonedOrders.reduce((sum, o) => sum + (o.totalAmountNaira || 0), 0).toLocaleString()} pending
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Campaign Clicks
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {campaigns.reduce((sum, c) => sum + (c.clicks || 0), 0)}
          </div>
          <div className="text-[11px] text-slate-500 font-semibold mt-0.5">
            Across {campaigns.length} UTM link{campaigns.length === 1 ? "" : "s"}
          </div>
        </div>
      </div>

      {/* Sub-navigation pills */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
              tab === t.id
                ? "bg-[#0d5c3a] text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <span>{t.label}</span>
            {t.count !== undefined && t.count > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  tab === t.id ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: NEWSLETTER & BROADCASTS */}
      {tab === "newsletter" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Newsletter Subscribers</h3>
                <p className="text-[11px] text-slate-500">
                  Every email entered on your storefront footer, popup, or lead forms lands here.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    `${vendor.slug}-subscribers.csv`,
                    ["Email", "Name", "Phone", "Source", "Tags", "Subscribed At"],
                    subscribers.map((s) => [
                      s.email,
                      s.name || "",
                      s.phone || "",
                      s.source,
                      s.tags.join("; "),
                      s.subscribedAt,
                    ])
                  )
                }
                disabled={subscribers.length === 0}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Export CSV
              </button>
            </div>

            <form onSubmit={handleAddSubscriber} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="email"
                required
                placeholder="Email address *"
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
                placeholder="Tag (e.g. VIP)"
                value={newSubTag}
                onChange={(e) => setNewSubTag(e.target.value)}
                className="sm:col-span-2 px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
              <button
                type="submit"
                disabled={busy}
                className="sm:col-span-3 px-3 py-2 rounded-xl bg-[#0d5c3a] text-white text-xs font-bold hover:bg-[#0b4b2f] cursor-pointer"
              >
                + Add Contact
              </button>
            </form>

            <input
              type="text"
              placeholder="Search subscribers by email, name, phone, or tag..."
              value={subSearch}
              onChange={(e) => setSubSearch(e.target.value)}
              className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50"
            />

            {filteredSubs.length === 0 ? (
              <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                No subscribers yet. Enable your Storefront Newsletter or Welcome Popup to start capturing leads automatically.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 max-h-[380px] overflow-y-auto">
                {filteredSubs.map((s) => (
                  <div key={s.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {s.email} {s.name ? <span className="font-normal text-slate-500">· {s.name}</span> : null}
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
                    <button
                      type="button"
                      onClick={async () => {
                        await api.removeMarketingSubscriber(s.id);
                        notify.success("Subscriber removed.");
                        await loadOverview();
                      }}
                      className="text-[11px] font-bold text-rose-600 hover:underline shrink-0 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 1-Click Email Broadcast */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Send Email Broadcast</h3>
              <p className="text-[11px] text-slate-500">
                Announce restocks, flash sales, or promo codes to your active list. Zero AI cost.
              </p>
            </div>
            {isResellerTier ? (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                Email Broadcasts are available on <strong>Solo Brand (Starter)</strong>, <strong>Growth</strong>, and <strong>Concierge</strong> plans. You can still collect and export CSV subscribers on your Reseller plan!
              </div>
            ) : (
              <form onSubmit={handleSendBroadcast} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Audience</label>
                  <select
                    value={bcTag}
                    onChange={(e) => setBcTag(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="ALL">All Active Subscribers ({subscribers.filter((s) => s.status === "ACTIVE").length})</option>
                    {allTags.map((t) => (
                      <option key={t} value={t}>Tag: #{t}</option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Email subject (e.g. Weekend Restock + 15% Off!)"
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
                <button
                  type="submit"
                  disabled={busy || subscribers.length === 0}
                  className="w-full py-2.5 rounded-xl bg-[#0d5c3a] hover:bg-[#0b4b2f] disabled:opacity-40 text-white text-xs font-bold cursor-pointer"
                >
                  {busy ? "Sending Broadcast..." : "Send Broadcast Now →"}
                </button>
              </form>
            )}

            {(m?.broadcasts?.length ?? 0) > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="text-[11px] font-bold text-slate-500 uppercase">Recent Broadcasts</div>
                {m!.broadcasts.slice(0, 4).map((b) => (
                  <div key={b.id} className="p-2.5 rounded-xl bg-slate-50 text-xs flex justify-between">
                    <span className="font-semibold text-slate-800 truncate">{b.subject}</span>
                    <span className="text-emerald-700 font-bold shrink-0">{b.recipientCount} sent</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: LEAD CAPTURE FORMS & SUBMISSIONS INBOX */}
      {tab === "forms" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Create Lead Capture Form</h3>
              <p className="text-[11px] text-slate-500">
                Publish a shareable link for Wholesale Inquiries, Custom Orders, Waitlists, or Event Quotes.
              </p>
            </div>
            <form onSubmit={handleCreateForm} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Form Title (e.g. Wholesale Inquiry Form)"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
              <textarea
                rows={2}
                placeholder="Short description shown to visitors..."
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
              <input
                type="text"
                placeholder="Thank-you / auto-reply message"
                value={formAutoReply}
                onChange={(e) => setFormAutoReply(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white text-xs font-bold cursor-pointer"
              >
                + Publish Lead Form
              </button>
            </form>

            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="text-[11px] font-bold text-slate-500 uppercase">Your Active Forms ({forms.length})</div>
              {forms.length === 0 ? (
                <p className="text-xs text-slate-400">No forms created yet.</p>
              ) : (
                forms.map((f) => {
                  const publicUrl = `${storefrontBaseUrl}/form/${encodeURIComponent(f.slug)}`;
                  return (
                    <div key={f.id} className="p-3 rounded-xl border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900">{f.title}</span>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.deleteMarketingLeadForm(f.id);
                            notify.success("Form deleted.");
                            await loadOverview();
                          }}
                          className="text-[11px] text-rose-600 font-bold hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 text-[10px] bg-slate-50 px-2 py-1 rounded truncate text-slate-600">
                          {publicUrl}
                        </code>
                        <button
                          type="button"
                          onClick={() => copyText(publicUrl, "Form link")}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-[10px] font-bold cursor-pointer"
                        >
                          Copy Link
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Lead Submissions Pipeline ({submissions.length})</h3>
            {submissions.length === 0 ? (
              <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                No lead submissions yet. Share a form link on Instagram bio or WhatsApp status to capture leads!
              </div>
            ) : (
              <div className="space-y-3 max-h-[520px] overflow-y-auto">
                {submissions.map((sub) => {
                  const waClean = sub.phone.replace(/\D/g, "");
                  return (
                    <div key={sub.id} className="p-4 rounded-xl border border-slate-200 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            {sub.name} · <span className="text-emerald-700">{sub.phone}</span>
                          </div>
                          <div className="text-[10px] text-slate-500">
                            Form: <strong>{sub.formTitle}</strong> · {new Date(sub.submittedAt).toLocaleString()}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={sub.status}
                            onChange={async (e) => {
                              await api.updateMarketingSubmissionStatus(
                                sub.id,
                                e.target.value as typeof sub.status
                              );
                              notify.success("Lead pipeline status updated.");
                              await loadOverview();
                            }}
                            className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-slate-200 bg-slate-50"
                          >
                            <option value="NEW">NEW</option>
                            <option value="CONTACTED">CONTACTED</option>
                            <option value="QUALIFIED">QUALIFIED</option>
                            <option value="CONVERTED">CONVERTED</option>
                            <option value="ARCHIVED">ARCHIVED</option>
                          </select>
                          {waClean && (
                            <a
                              href={`https://wa.me/${waClean}?text=${encodeURIComponent(`Hi ${sub.name}, thanks for reaching out to ${vendor.businessName} via "${sub.formTitle}"!`)}`}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-[#0d5c3a] text-white text-[11px] font-bold"
                            >
                              WhatsApp →
                            </a>
                          )}
                        </div>
                      </div>
                      {Object.keys(sub.answers || {}).length > 0 && (
                        <div className="p-2.5 rounded-lg bg-slate-50 text-[11px] text-slate-700 space-y-1">
                          {Object.entries(sub.answers).map(([k, v]) => (
                            <div key={k}>
                              <span className="font-bold capitalize">{k}:</span> {v}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ANNOUNCEMENT BAR & WELCOME POPUP */}
      {tab === "bar-popup" && (
        <form onSubmit={handleSaveBarPopup} className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Top Announcement Bar</h3>
                <p className="text-[11px] text-slate-500">Pinned above your storefront header.</p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={barEnabled}
                  onChange={(e) => setBarEnabled(e.target.checked)}
                />
                <span>{barEnabled ? "Live" : "Off"}</span>
              </label>
            </div>
            <input
              type="text"
              placeholder="e.g. Free Lagos delivery on orders over ₦50,000!"
              value={barText}
              onChange={(e) => setBarText(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="CTA label"
                value={barCtaLabel}
                onChange={(e) => setBarCtaLabel(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
              <label className="flex items-center gap-2 px-2 py-1 rounded-xl border border-slate-200 text-[11px]">
                Bg <input type="color" value={barBgColor} onChange={(e) => setBarBgColor(e.target.value)} />
              </label>
              <label className="flex items-center gap-2 px-2 py-1 rounded-xl border border-slate-200 text-[11px]">
                Text <input type="color" value={barTextColor} onChange={(e) => setBarTextColor(e.target.value)} />
              </label>
            </div>
            <div
              className="rounded-xl px-4 py-2.5 text-center text-xs font-bold"
              style={{ backgroundColor: barBgColor, color: barTextColor }}
            >
              {barText || "Preview your announcement bar here"}{" "}
              {barCtaLabel ? <span className="underline ml-2">{barCtaLabel} →</span> : null}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Welcome Discount Popup</h3>
                <p className="text-[11px] text-slate-500">Collects emails &amp; WhatsApp numbers in exchange for a coupon.</p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={popupEnabled}
                  disabled={isResellerTier}
                  onChange={(e) => setPopupEnabled(e.target.checked)}
                />
                <span>{popupEnabled ? "Live" : "Off"}</span>
              </label>
            </div>
            <input
              type="text"
              placeholder="Headline (e.g. Unlock 10% Off Your First Order)"
              value={popupHeadline}
              onChange={(e) => setPopupHeadline(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
            <input
              type="text"
              placeholder="Subtitle"
              value={popupSubtitle}
              onChange={(e) => setPopupSubtitle(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={popupDiscountCode}
                onChange={(e) => setPopupDiscountCode(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="">No coupon reveal</option>
                {discounts.map((d) => (
                  <option key={d.id} value={d.code}>
                    {d.code} ({d.label})
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={30}
                value={popupDelay}
                onChange={(e) => setPopupDelay(Math.max(1, Number(e.target.value) || 4))}
                placeholder="Delay (sec)"
                className="px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={popupCollectWa}
                onChange={(e) => setPopupCollectWa(e.target.checked)}
              />
              <span>Also collect buyer WhatsApp number</span>
            </label>
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white text-xs font-bold cursor-pointer"
            >
              {busy ? "Saving..." : "Save Storefront Bar & Popup"}
            </button>
          </div>
        </form>
      )}

      {/* TAB 4: ABANDONED ORDER RECOVERY */}
      {tab === "abandoned" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Abandoned &amp; Unpaid Checkout Recovery</h3>
            <p className="text-[11px] text-slate-500">
              Follow up on unpaid or expired checkouts in 1 click on WhatsApp to recover lost sales.
            </p>
          </div>
          {abandonedOrders.length === 0 ? (
            <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
              No abandoned or unpaid orders right now.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {abandonedOrders.map((ord) => {
                const waClean = (ord.customerPhone || "").replace(/\D/g, "");
                const recoveryMsg = `Hi ${ord.customerName}! You left ${ord.quantity}× ${ord.productName} (${ord.totalAmountFormatted}) in your ${vendor.businessName} checkout (Ref: ${ord.shortCode}). Complete your order here: ${storefrontBaseUrl}`;
                return (
                  <div key={ord.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {ord.shortCode} · {ord.customerName} ({ord.customerPhone})
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {ord.quantity}× {ord.productName} · <strong>{ord.totalAmountFormatted}</strong> ·{" "}
                        <span className="uppercase font-semibold text-amber-700">{ord.status}</span>
                      </div>
                    </div>
                    {waClean && (
                      <a
                        href={`https://wa.me/${waClean}?text=${encodeURIComponent(recoveryMsg)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-[#0d5c3a] text-white text-xs font-bold"
                      >
                        Send WhatsApp Reminder →
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 5: CAMPAIGN UTM LINKS */}
      {tab === "campaigns" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleCreateCampaign}
            className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900">Create Trackable UTM Link</h3>
            <input
              type="text"
              required
              placeholder="Campaign Name (e.g. Instagram Bio Launch)"
              value={campName}
              onChange={(e) => setCampName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={campSource}
                onChange={(e) => setCampSource(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="instagram">Instagram</option>
                <option value="tiktok">TikTok</option>
                <option value="whatsapp">WhatsApp Status</option>
                <option value="facebook">Facebook</option>
                <option value="influencer">Influencer</option>
                <option value="email">Email</option>
              </select>
              <input
                type="text"
                placeholder="Medium (social)"
                value={campMedium}
                onChange={(e) => setCampMedium(e.target.value)}
                className="px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <input
              type="text"
              placeholder="utm_campaign slug (auto if blank)"
              value={campSlug}
              onChange={(e) => setCampSlug(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 rounded-xl bg-[#0d5c3a] text-white text-xs font-bold cursor-pointer"
            >
              Generate Trackable Link →
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Active Campaign Links ({campaigns.length})</h3>
            {campaigns.length === 0 ? (
              <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                Create UTM links for Instagram, TikTok, or influencers to measure clicks and leads per channel.
              </div>
            ) : (
              <div className="space-y-2.5">
                {campaigns.map((c) => {
                  const fullUrl = `${storefrontBaseUrl}?utm_source=${encodeURIComponent(c.utmSource)}&utm_medium=${encodeURIComponent(c.utmMedium)}&utm_campaign=${encodeURIComponent(c.utmCampaign)}`;
                  return (
                    <div key={c.id} className="p-3.5 rounded-xl border border-slate-200 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-slate-900">{c.name}</div>
                          <div className="text-[10px] text-slate-500">
                            {c.utmSource} / {c.utmMedium} / {c.utmCampaign}
                          </div>
                        </div>
                        <div className="flex items-center gap-3 text-xs font-bold">
                          <span className="text-emerald-700">{c.clicks} clicks</span>
                          <span className="text-indigo-700">{c.leads} leads</span>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.deleteMarketingCampaign(c.id);
                              notify.success("Campaign removed.");
                              await loadOverview();
                            }}
                            className="text-rose-600 text-[11px] hover:underline cursor-pointer"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <code className="flex-1 text-[10px] bg-slate-50 px-2 py-1 rounded truncate text-slate-600">
                          {fullUrl}
                        </code>
                        <button
                          type="button"
                          onClick={() => copyText(fullUrl, "Campaign link")}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 text-[10px] font-bold cursor-pointer"
                        >
                          Copy
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 6: SMART CUSTOMER SEGMENTS */}
      {tab === "segments" && segments && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              title: "🔁 Repeat Buyers (2+ Paid Orders)",
              items: segments.repeatBuyers,
              desc: "Your most loyal returning shoppers.",
              csv: () =>
                exportCsv(
                  `${vendor.slug}-repeat-buyers.csv`,
                  ["Name", "Phone", "Orders", "Total Spent (NGN)"],
                  segments.repeatBuyers.map((c) => [c.name, c.phone, String(c.orderCount), String(c.totalSpentNaira)])
                ),
            },
            {
              title: "💎 High Spenders (₦50,000+ Lifetime)",
              items: segments.highSpenders,
              desc: "VIP customers ideal for early access drops.",
              csv: () =>
                exportCsv(
                  `${vendor.slug}-high-spenders.csv`,
                  ["Name", "Phone", "Orders", "Total Spent (NGN)"],
                  segments.highSpenders.map((c) => [c.name, c.phone, String(c.orderCount), String(c.totalSpentNaira)])
                ),
            },
            {
              title: "⏳ Inactive (30+ Days Since Last Order)",
              items: segments.inactive30d,
              desc: "Great targets for a win-back promo code.",
              csv: () =>
                exportCsv(
                  `${vendor.slug}-inactive-30d.csv`,
                  ["Name", "Phone", "Last Order"],
                  segments.inactive30d.map((c) => [c.name, c.phone, c.lastOrderAt])
                ),
            },
            {
              title: "📬 Newsletter Only (No Purchase Yet)",
              items: segments.newsletterOnly,
              desc: "Warm leads subscribed but haven't ordered yet.",
              csv: () =>
                exportCsv(
                  `${vendor.slug}-newsletter-only.csv`,
                  ["Email", "Name", "Phone"],
                  segments.newsletterOnly.map((s) => [s.email, s.name || "", s.phone || ""])
                ),
            },
          ].map((seg) => (
            <div key={seg.title} className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-xs font-bold text-slate-900">{seg.title}</h4>
                <p className="text-[11px] text-slate-500 mt-0.5">{seg.desc}</p>
                <div className="text-xl font-black text-[#0d5c3a] mt-2">{seg.items.length}</div>
              </div>
              <button
                type="button"
                disabled={seg.items.length === 0}
                onClick={seg.csv}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer shrink-0"
              >
                Export CSV
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
