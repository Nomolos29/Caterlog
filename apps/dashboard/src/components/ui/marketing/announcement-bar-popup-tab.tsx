"use client";

import React, { useState } from "react";
import type { DiscountItem } from "@/lib/types";
import type { MarketingState } from "@/hooks/use-marketing-state";
import type { PopupLayout } from "@/lib/marketing/marketing-helpers";
import { Button, StatusBadge } from "@/components/utility";
import { notify } from "@/components/utility/feedback-provider";

interface AnnouncementBarAndPopupTabProps {
  marketing: MarketingState;
  discounts: DiscountItem[];
}

export function AnnouncementBarAndPopupTab({
  marketing,
  discounts,
}: AnnouncementBarAndPopupTabProps) {
  const {
    banners,
    popups,
    announcementBar,
    welcomePopup,
    busy,
    uploadingPopupImg,
    saveBanner,
    deleteBanner,
    savePopup,
    deletePopup,
    uploadPopupImage,
    toggleItem,
  } = marketing;

  // Announcement Banner draft state
  const [editingBannerId, setEditingBannerId] = useState<string | undefined>(
    undefined,
  );
  const [barName, setBarName] = useState("");
  const [barEnabled, setBarEnabled] = useState(
    Boolean(announcementBar?.enabled ?? true),
  );
  const [barText, setBarText] = useState(announcementBar?.text || "");
  const [barCtaLabel, setBarCtaLabel] = useState(
    announcementBar?.ctaLabel || "",
  );
  const [barBgColor, setBarBgColor] = useState(
    announcementBar?.bgColor || "#0d5c3a",
  );
  const [barTextColor, setBarTextColor] = useState(
    announcementBar?.textColor || "#ffffff",
  );
  const [barScheduleStart, setBarScheduleStart] = useState("");
  const [barScheduleEnd, setBarScheduleEnd] = useState("");

  // Sales & Lead Popup draft state
  const [editingPopupId, setEditingPopupId] = useState<string | undefined>(
    undefined,
  );
  const [popupName, setPopupName] = useState("");
  const [popupEnabled, setPopupEnabled] = useState(
    Boolean(welcomePopup?.enabled ?? true),
  );
  const [popupBadge, setPopupBadge] = useState(
    welcomePopup?.badgeText || "Exclusive Store Offer",
  );
  const [popupHeadline, setPopupHeadline] = useState(
    welcomePopup?.headline || "",
  );
  const [popupSubtitle, setPopupSubtitle] = useState(
    welcomePopup?.subtitle || "",
  );
  const [popupCtaLabel, setPopupCtaLabel] = useState(
    welcomePopup?.ctaLabel || "Unlock Offer →",
  );
  const [popupButtonColor, setPopupButtonColor] = useState(
    welcomePopup?.buttonColor || "#0d5c3a",
  );
  const [popupImageUrl, setPopupImageUrl] = useState(
    welcomePopup?.imageUrl || "",
  );
  const [popupLayout, setPopupLayout] = useState<PopupLayout>(
    welcomePopup?.layout || "IMAGE_TOP",
  );
  const [popupDiscountCode, setPopupDiscountCode] = useState(
    welcomePopup?.discountCode || "",
  );
  const [popupDelay, setPopupDelay] = useState(welcomePopup?.delaySeconds ?? 4);
  const [popupCollectWa, setPopupCollectWa] = useState(
    welcomePopup?.collectWhatsApp ?? true,
  );
  const [popupScheduleStart, setPopupScheduleStart] = useState("");
  const [popupScheduleEnd, setPopupScheduleEnd] = useState("");

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barName.trim() || !barText.trim()) {
      notify.error("Enter a campaign name and banner text.");
      return;
    }
    const ok = await saveBanner(
      {
        id: editingBannerId,
        name: barName.trim(),
        text: barText.trim(),
        ctaLabel: barCtaLabel.trim(),
        bgColor: barBgColor,
        textColor: barTextColor,
        isActive: barEnabled,
        scheduleStart: barScheduleStart || undefined,
        scheduleEnd: barScheduleEnd || undefined,
      },
      Boolean(editingBannerId),
    );
    if (ok) {
      setEditingBannerId(undefined);
      setBarName("");
      setBarText("");
      setBarCtaLabel("");
      setBarScheduleStart("");
      setBarScheduleEnd("");
    }
  };

  const handleSavePopup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!popupName.trim() || !popupHeadline.trim()) {
      notify.error("Enter a campaign name and popup headline.");
      return;
    }
    const ok = await savePopup(
      {
        id: editingPopupId,
        name: popupName.trim(),
        badgeText: popupBadge.trim(),
        headline: popupHeadline.trim(),
        subtitle: popupSubtitle.trim(),
        ctaLabel: popupCtaLabel.trim(),
        buttonColor: popupButtonColor,
        imageUrl: popupImageUrl.trim(),
        layout: popupLayout,
        discountCode: popupDiscountCode,
        delaySeconds: popupDelay,
        collectWhatsApp: popupCollectWa,
        isActive: popupEnabled,
        scheduleStart: popupScheduleStart || undefined,
        scheduleEnd: popupScheduleEnd || undefined,
      },
      Boolean(editingPopupId),
    );
    if (ok) {
      setEditingPopupId(undefined);
      setPopupName("");
      setPopupHeadline("");
      setPopupSubtitle("");
      setPopupImageUrl("");
      setPopupScheduleStart("");
      setPopupScheduleEnd("");
    }
  };

  const handleFileUpload = async (file: File) => {
    const url = await uploadPopupImage(file);
    if (url) {
      setPopupImageUrl(url);
    }
  };

  return (
    <div className="space-y-8">
      {/* SECTION A: ANNOUNCEMENT BANNERS LIBRARY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveBanner}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {editingBannerId
                  ? "Edit Announcement Banner"
                  : "Create Announcement Banner"}
              </h3>
              <p className="text-[11px] text-slate-500">
                Save multiple seasonal banners (e.g. Black Friday, Holiday
                Promo) and toggle them anytime.
              </p>
            </div>
            {editingBannerId && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  setEditingBannerId(undefined);
                  setBarName("");
                  setBarText("");
                  setBarCtaLabel("");
                }}
              >
                Cancel
              </Button>
            )}
          </div>
          <input
            type="text"
            required
            placeholder="Campaign Name (e.g. Black Friday November Sale) *"
            value={barName}
            onChange={(e) => setBarName(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-semibold"
          />
          <input
            type="text"
            required
            placeholder="Banner Message (e.g. Black Friday: 25% OFF sitewide!) *"
            value={barText}
            onChange={(e) => setBarText(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              type="text"
              placeholder="CTA Label"
              value={barCtaLabel}
              onChange={(e) => setBarCtaLabel(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
            <label className="flex items-center gap-1.5 px-2 py-1 rounded-xl border border-slate-200 text-[11px]">
              Bg{" "}
              <input
                type="color"
                value={barBgColor}
                onChange={(e) => setBarBgColor(e.target.value)}
              />
            </label>
            <label className="flex items-center gap-1.5 px-2 py-1 rounded-xl border border-slate-200 text-[11px]">
              Text{" "}
              <input
                type="color"
                value={barTextColor}
                onChange={(e) => setBarTextColor(e.target.value)}
              />
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                Start Date (Optional)
              </label>
              <input
                type="date"
                value={barScheduleStart}
                onChange={(e) => setBarScheduleStart(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                End Date (Optional)
              </label>
              <input
                type="date"
                value={barScheduleEnd}
                onChange={(e) => setBarScheduleEnd(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-slate-200"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={barEnabled}
              onChange={(e) => setBarEnabled(e.target.checked)}
            />
            <span>Activate immediately on storefront</span>
          </label>
          <Button type="submit" variant="solid" fullWidth disabled={busy}>
            {editingBannerId ? "Update Banner" : "+ Save Banner to Library"}
          </Button>
        </form>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">
              Saved Announcement Banners ({banners.length})
            </h3>
            <span className="text-[11px] text-slate-500">
              Toggle Active / Paused anytime — never lose seasonal promos
            </span>
          </div>
          {banners.length === 0 ? (
            <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
              No saved banners yet. Create your first banner on the left!
            </div>
          ) : (
            <div className="space-y-2.5">
              {banners.map((b) => (
                <div
                  key={b.id}
                  className="p-3.5 rounded-xl border border-slate-200 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {b.name}
                      </span>
                      <StatusBadge
                        tone={b.isActive ? "success" : "neutral"}
                        dot
                        label={b.isActive ? "Live" : "Paused"}
                      />
                      {(b.scheduleStart || b.scheduleEnd) && (
                        <span className="text-[10px] text-indigo-700 font-semibold">
                          📅 {b.scheduleStart || "Any"} →{" "}
                          {b.scheduleEnd || "Any"}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant={b.isActive ? "default" : "highlight"}
                        size="xs"
                        disabled={busy}
                        onClick={() =>
                          void toggleItem(
                            "banners",
                            b.id,
                            !b.isActive,
                            "Banner",
                          )
                        }
                      >
                        {b.isActive ? "Deactivate" : "Activate"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => {
                          setEditingBannerId(b.id);
                          setBarName(b.name);
                          setBarText(b.text);
                          setBarCtaLabel(b.ctaLabel || "");
                          setBarBgColor(b.bgColor);
                          setBarTextColor(b.textColor);
                          setBarEnabled(b.isActive);
                          setBarScheduleStart(b.scheduleStart || "");
                          setBarScheduleEnd(b.scheduleEnd || "");
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="xs"
                        disabled={busy}
                        onClick={() => void deleteBanner(b.id)}
                        className="text-rose-600 hover:text-rose-700"
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                  <div
                    className="rounded-lg px-3 py-1.5 text-center text-[11px] font-bold"
                    style={{
                      backgroundColor: b.bgColor,
                      color: b.textColor,
                    }}
                  >
                    {b.text}{" "}
                    {b.ctaLabel ? (
                      <span className="underline ml-1">{b.ctaLabel} →</span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* SECTION B: MULTI-CAMPAIGN SALES & LEAD POPUPS LIBRARY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSavePopup}
          className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {editingPopupId
                  ? "Edit Sales / Lead Popup"
                  : "Create Sales / Lead Popup"}
              </h3>
              <p className="text-[11px] text-slate-500">
                Create reusable popups (Black Friday, Flash Drop, VIP Welcome)
                with images &amp; schedules.
              </p>
            </div>
            {editingPopupId && (
              <Button
                variant="ghost"
                size="xs"
                onClick={() => {
                  setEditingPopupId(undefined);
                  setPopupName("");
                  setPopupHeadline("");
                  setPopupSubtitle("");
                  setPopupImageUrl("");
                }}
              >
                Cancel
              </Button>
            )}
          </div>

          <input
            type="text"
            required
            placeholder="Campaign Name (e.g. Black Friday 2026 Popup) *"
            value={popupName}
            onChange={(e) => setPopupName(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-semibold"
          />

          <div className="grid grid-cols-3 gap-2">
            {(["IMAGE_TOP", "IMAGE_LEFT", "TEXT_ONLY"] as const).map((ly) => (
              <button
                key={ly}
                type="button"
                onClick={() => setPopupLayout(ly)}
                className={`py-2 px-2.5 rounded-xl border text-[11px] font-bold cursor-pointer ${
                  popupLayout === ly
                    ? "border-[#0d5c3a] bg-emerald-50 text-emerald-900"
                    : "border-slate-200 text-slate-600"
                }`}
              >
                {ly === "IMAGE_TOP"
                  ? "🖼️ Image Top"
                  : ly === "IMAGE_LEFT"
                    ? "◧ Split Left"
                    : "📝 Text Only"}
              </button>
            ))}
          </div>

          {popupLayout !== "TEXT_ONLY" && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="px-3 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer">
                {uploadingPopupImg ? "Uploading..." : "📤 Upload Image"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleFileUpload(f);
                  }}
                />
              </label>
              <input
                type="url"
                placeholder="Or paste image URL (https://...)"
                value={popupImageUrl}
                onChange={(e) => setPopupImageUrl(e.target.value)}
                className="flex-1 min-w-[180px] px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Badge (e.g. Black Friday)"
              value={popupBadge}
              onChange={(e) => setPopupBadge(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
            <input
              type="text"
              placeholder="CTA Button Label"
              value={popupCtaLabel}
              onChange={(e) => setPopupCtaLabel(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
          </div>

          <input
            type="text"
            required
            placeholder="Headline (e.g. Get 25% Off Black Friday Drops!) *"
            value={popupHeadline}
            onChange={(e) => setPopupHeadline(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-semibold"
          />
          <textarea
            rows={2}
            placeholder="Body text / offer description"
            value={popupSubtitle}
            onChange={(e) => setPopupSubtitle(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
          />

          <div className="grid grid-cols-3 gap-2">
            <select
              value={popupDiscountCode}
              onChange={(e) => setPopupDiscountCode(e.target.value)}
              className="px-2.5 py-2 text-xs rounded-xl border border-slate-200 bg-white"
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
              min={0}
              max={30}
              value={popupDelay}
              onChange={(e) =>
                setPopupDelay(Math.max(0, Number(e.target.value) || 0))
              }
              placeholder="Delay (s)"
              className="px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
            <label className="flex items-center gap-1.5 px-2 py-1 rounded-xl border border-slate-200 text-[11px]">
              Btn{" "}
              <input
                type="color"
                value={popupButtonColor}
                onChange={(e) => setPopupButtonColor(e.target.value)}
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                Schedule Start (Optional)
              </label>
              <input
                type="date"
                value={popupScheduleStart}
                onChange={(e) => setPopupScheduleStart(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-500 mb-1">
                Schedule End (Optional)
              </label>
              <input
                type="date"
                value={popupScheduleEnd}
                onChange={(e) => setPopupScheduleEnd(e.target.value)}
                className="w-full px-2.5 py-1.5 text-xs rounded-xl border border-slate-200"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={popupEnabled}
                onChange={(e) => setPopupEnabled(e.target.checked)}
              />
              <span>Active on Storefront</span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={popupCollectWa}
                onChange={(e) => setPopupCollectWa(e.target.checked)}
              />
              <span>Collect WhatsApp #</span>
            </label>
          </div>

          <Button
            type="submit"
            variant="solid"
            fullWidth
            loading={busy}
            disabled={busy}
          >
            {editingPopupId ? "Update Sales Popup" : "+ Save Popup to Library"}
          </Button>
        </form>

        {/* Saved Popups Library + Live Visual Preview */}
        <div className="lg:col-span-6 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Saved Sales &amp; Lead Popups ({popups.length})
            </h3>
            {popups.length === 0 ? (
              <div className="p-6 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-400">
                No saved popups yet. Create your first popup on the left!
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[260px] overflow-y-auto">
                {popups.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {p.imageUrl && (
                        <img
                          src={p.imageUrl}
                          alt={p.name}
                          className="w-11 h-11 rounded-lg object-cover shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-900 truncate">
                            {p.name}
                          </span>
                          <StatusBadge
                            tone={p.isActive ? "success" : "neutral"}
                            dot
                            label={p.isActive ? "Live" : "Paused"}
                          />
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">
                          {p.headline} · Delay {p.delaySeconds}s
                          {p.scheduleStart || p.scheduleEnd
                            ? ` · 📅 ${p.scheduleStart || "Any"} → ${p.scheduleEnd || "Any"}`
                            : ""}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        variant={p.isActive ? "default" : "highlight"}
                        size="xs"
                        disabled={busy}
                        onClick={() =>
                          void toggleItem("popups", p.id, !p.isActive, "Popup")
                        }
                      >
                        {p.isActive ? "Deactivate" : "Activate"}
                      </Button>
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => {
                          setEditingPopupId(p.id);
                          setPopupName(p.name);
                          setPopupBadge(p.badgeText || "");
                          setPopupHeadline(p.headline);
                          setPopupSubtitle(p.subtitle);
                          setPopupCtaLabel(p.ctaLabel || "Unlock Offer →");
                          setPopupButtonColor(p.buttonColor || "#0d5c3a");
                          setPopupImageUrl(p.imageUrl || "");
                          setPopupLayout(p.layout || "IMAGE_TOP");
                          setPopupDiscountCode(p.discountCode || "");
                          setPopupDelay(p.delaySeconds ?? 3);
                          setPopupCollectWa(p.collectWhatsApp ?? true);
                          setPopupEnabled(p.isActive);
                          setPopupScheduleStart(p.scheduleStart || "");
                          setPopupScheduleEnd(p.scheduleEnd || "");
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="xs"
                        disabled={busy}
                        onClick={() => void deletePopup(p.id)}
                        className="text-rose-600 hover:text-rose-700"
                      >
                        Delete
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Live Visual Preview */}
          <div className="bg-slate-900/5 rounded-2xl border border-slate-200 p-4 space-y-3">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Live Storefront Popup Preview
            </div>
            <div
              className={`bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden ${
                popupLayout === "IMAGE_LEFT" ? "grid grid-cols-12" : ""
              }`}
            >
              {popupLayout !== "TEXT_ONLY" && (
                <div
                  className={
                    popupLayout === "IMAGE_LEFT"
                      ? "col-span-5 bg-slate-100 min-h-[190px]"
                      : "w-full h-36 bg-slate-100"
                  }
                >
                  {popupImageUrl ? (
                    <img
                      src={popupImageUrl}
                      alt="Popup banner"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[11px] text-slate-400 font-semibold p-4 text-center">
                      Upload or paste a promo image
                    </div>
                  )}
                </div>
              )}
              <div
                className={`p-4 space-y-2 ${popupLayout === "IMAGE_LEFT" ? "col-span-7" : ""}`}
              >
                {popupBadge && (
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                    {popupBadge}
                  </div>
                )}
                <h4 className="text-sm font-black text-slate-900 leading-tight">
                  {popupHeadline || "Unlock 25% Off Black Friday Drops!"}
                </h4>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {popupSubtitle ||
                    "Join our VIP list for restock drops and exclusive store offers."}
                </p>
                <div
                  className="w-full py-2 rounded-xl text-center text-xs font-extrabold text-white"
                  style={{ backgroundColor: popupButtonColor || "#0d5c3a" }}
                >
                  {popupCtaLabel || "Unlock Offer →"}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AnnouncementBarAndPopupTab;
