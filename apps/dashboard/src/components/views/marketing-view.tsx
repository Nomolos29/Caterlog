"use client";

import React, { useCallback, useEffect, useState } from "react";
import { api, buildStorefrontUrl, getApiBaseUrl } from "@/lib/api";
import { notify } from "../utility/feedback-provider";
import type {
  DiscountItem,
  PlatformRole,
  ProductItem,
  VendorProfile,
} from "@/lib/types";

type MarketingTab =
  | "funnels"
  | "forms"
  | "bar-popup"
  | "newsletter"
  | "abandoned"
  | "campaigns"
  | "segments";

type MarketingOverviewData = Awaited<
  ReturnType<typeof api.getMarketingOverview>
>;

interface DynamicFieldDraft {
  key: string;
  label: string;
  type:
    | "text"
    | "email"
    | "phone"
    | "number"
    | "textarea"
    | "select"
    | "checkbox";
  required: boolean;
  placeholder?: string;
  optionsText?: string;
}

interface MarketingViewProps {
  vendor: VendorProfile;
  products: ProductItem[];
  discounts: DiscountItem[];
  activeWorkspace?: PlatformRole;
}

const FORM_TEMPLATES: Record<
  string,
  {
    title: string;
    description: string;
    autoReply: string;
    fields: DynamicFieldDraft[];
  }
> = {
  wholesale: {
    title: "Wholesale & Bulk Inquiry",
    description:
      "Interested in stocking our products? Share your business details and volume.",
    autoReply:
      "Thanks! Our wholesale team will send you our price sheet on WhatsApp shortly.",
    fields: [
      {
        key: "business_name",
        label: "Business / Store Name",
        type: "text",
        required: true,
        placeholder: "e.g. Bella Boutique",
      },
      {
        key: "quantity",
        label: "Estimated Quantity (Units)",
        type: "number",
        required: true,
        placeholder: "e.g. 50",
      },
      {
        key: "location",
        label: "Delivery State / City",
        type: "select",
        required: true,
        optionsText: "Lagos, Abuja, Port Harcourt, Ibadan, Kano, Nationwide",
      },
      {
        key: "notes",
        label: "Products of Interest",
        type: "textarea",
        required: false,
        placeholder: "List SKUs, colors, or sizes...",
      },
    ],
  },
  custom: {
    title: "Custom / Bespoke Order Request",
    description:
      "Need custom sizing, branding, or packaging? Tell us what you have in mind.",
    autoReply:
      "Received! We'll review your custom specs and quote you on WhatsApp.",
    fields: [
      {
        key: "event_date",
        label: "Needed By (Date / Deadline)",
        type: "text",
        required: true,
        placeholder: "e.g. 25th December",
      },
      {
        key: "budget",
        label: "Budget Range",
        type: "select",
        required: true,
        optionsText:
          "Under ₦50,000, ₦50,000 - ₦150,000, ₦150,000 - ₦500,000, ₦500,000+",
      },
      {
        key: "details",
        label: "Design & Measurement Notes",
        type: "textarea",
        required: true,
        placeholder: "Describe colors, engraving, sizing...",
      },
      {
        key: "urgent",
        label: "Express / Rush Production Needed",
        type: "checkbox",
        required: false,
        placeholder: "Yes, I need rush turnaround",
      },
    ],
  },
  waitlist: {
    title: "VIP Restock & Launch Waitlist",
    description:
      "Be the first to shop our next limited drop before it sells out.",
    autoReply:
      "You're on the VIP list! We'll ping you on WhatsApp 1 hour before launch.",
    fields: [
      {
        key: "preferred_category",
        label: "What are you most excited for?",
        type: "text",
        required: true,
        placeholder: "e.g. Luxury Bags, Limited Edition",
      },
      {
        key: "notify_wa",
        label: "WhatsApp Early-Access Alert",
        type: "checkbox",
        required: false,
        placeholder: "Send me early access on WhatsApp",
      },
    ],
  },
};

export function MarketingView({
  vendor,
  products,
  discounts,
  activeWorkspace = "growth",
}: MarketingViewProps) {
  const [tab, setTab] = useState<MarketingTab>("funnels");
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<MarketingOverviewData | null>(null);
  const [busy, setBusy] = useState(false);

  // CartFlows-Style Funnel state (Upsells, Combos, Auto Quantity Discounts)
  const [upsellTitle, setUpsellTitle] = useState("");
  const [upsellBadge, setUpsellBadge] = useState("One-Time Add-On");
  const [upsellTriggerSku, setUpsellTriggerSku] = useState(""); // "" = all products
  const [upsellTargetSku, setUpsellTargetSku] = useState("");
  const [upsellDiscountPct, setUpsellDiscountPct] = useState("15");

  const [comboTitle, setComboTitle] = useState("");
  const [comboDesc, setComboDesc] = useState("");
  const [comboSkus, setComboSkus] = useState<string[]>([]);
  const [comboDiscountPct, setComboDiscountPct] = useState("15");

  const [qtyRuleName, setQtyRuleName] = useState("");
  const [qtyMinCount, setQtyMinCount] = useState("3");
  const [qtyDiscountPct, setQtyDiscountPct] = useState("10");
  const [qtyCategory, setQtyCategory] = useState("");

  // Flexible Lead Form Builder state
  const [editingFormId, setEditingFormId] = useState<string | undefined>(
    undefined,
  );
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formAutoReply, setFormAutoReply] = useState(
    "Thank you! We received your request and will message you on WhatsApp shortly.",
  );
  const [formFields, setFormFields] = useState<DynamicFieldDraft[]>([
    {
      key: "budget",
      label: "Estimated Budget / Quantity",
      type: "text",
      required: false,
      placeholder: "e.g. 20 units",
    },
    {
      key: "notes",
      label: "How can we help you?",
      type: "textarea",
      required: true,
      placeholder: "Tell us what you need...",
    },
  ]);

  // Multi-Banner & Multi-Popup Campaign Builder state
  const [editingBannerId, setEditingBannerId] = useState<string | undefined>(
    undefined,
  );
  const [barName, setBarName] = useState("");
  const [barEnabled, setBarEnabled] = useState(true);
  const [barText, setBarText] = useState("");
  const [barCtaLabel, setBarCtaLabel] = useState("");
  const [barBgColor, setBarBgColor] = useState("#0d5c3a");
  const [barTextColor, setBarTextColor] = useState("#ffffff");
  const [barScheduleStart, setBarScheduleStart] = useState("");
  const [barScheduleEnd, setBarScheduleEnd] = useState("");

  const [editingPopupId, setEditingPopupId] = useState<string | undefined>(
    undefined,
  );
  const [popupName, setPopupName] = useState("");
  const [popupEnabled, setPopupEnabled] = useState(true);
  const [popupBadge, setPopupBadge] = useState("Special Offer");
  const [popupHeadline, setPopupHeadline] = useState("");
  const [popupSubtitle, setPopupSubtitle] = useState("");
  const [popupCtaLabel, setPopupCtaLabel] = useState("Unlock Offer →");
  const [popupButtonColor, setPopupButtonColor] = useState("#0d5c3a");
  const [popupImageUrl, setPopupImageUrl] = useState("");
  const [popupLayout, setPopupLayout] = useState<
    "IMAGE_TOP" | "IMAGE_LEFT" | "TEXT_ONLY"
  >("IMAGE_TOP");
  const [popupDiscountCode, setPopupDiscountCode] = useState("");
  const [popupDelay, setPopupDelay] = useState(3);
  const [popupCollectWa, setPopupCollectWa] = useState(true);
  const [popupScheduleStart, setPopupScheduleStart] = useState("");
  const [popupScheduleEnd, setPopupScheduleEnd] = useState("");
  const [uploadingPopupImg, setUploadingPopupImg] = useState(false);

  // Newsletter state
  const [subSearch, setSubSearch] = useState("");
  const [newSubEmail, setNewSubEmail] = useState("");
  const [newSubName, setNewSubName] = useState("");
  const [newSubTag, setNewSubTag] = useState("VIP");
  const [bcSubject, setBcSubject] = useState("");
  const [bcMessage, setBcMessage] = useState("");
  const [bcTag, setBcTag] = useState("ALL");

  // Campaign UTM state
  const [campName, setCampName] = useState("");
  const [campSource, setCampSource] = useState("instagram");
  const [campMedium, setCampMedium] = useState("social");
  const [campSlug, setCampSlug] = useState("");

  const isResellerTier = activeWorkspace === "reseller";
  const storefrontBaseUrl = buildStorefrontUrl(vendor.slug).replace(/\/+$/, "");
  const categories = Array.from(
    new Set(products?.map((p) => p.category).filter(Boolean)),
  );

  const loadOverview = useCallback(async () => {
    try {
      const res = await api.getMarketingOverview();
      setData(res);
      setBarEnabled(Boolean(res.marketing.announcementBar.enabled));
      setBarText(res.marketing.announcementBar.text || "");
      setBarCtaLabel(res.marketing.announcementBar.ctaLabel || "");
      setBarBgColor(res.marketing.announcementBar.bgColor || "#0d5c3a");
      setBarTextColor(res.marketing.announcementBar.textColor || "#ffffff");

      const wp = res.marketing.welcomePopup;
      setPopupEnabled(Boolean(wp.enabled));
      setPopupBadge(wp.badgeText || "Exclusive Store Offer");
      setPopupHeadline(wp.headline || "");
      setPopupSubtitle(wp.subtitle || "");
      setPopupCtaLabel(wp.ctaLabel || "Unlock Offer →");
      setPopupButtonColor(wp.buttonColor || "#0d5c3a");
      setPopupImageUrl(wp.imageUrl || "");
      setPopupLayout(wp.layout || "IMAGE_TOP");
      setPopupDiscountCode(wp.discountCode || "");
      setPopupDelay(wp.delaySeconds ?? 4);
      setPopupCollectWa(wp.collectWhatsApp ?? true);
    } catch (err) {
      notify.error(
        err instanceof Error
          ? err.message
          : "Could not load Marketing & Funnels.",
      );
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
        r
          .map((cell) => `"${String(cell ?? "").replace(/"/g, '""')}"`)
          .join(","),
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

  const handleUploadPopupImage = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      notify.error("Please select an image file (JPG, PNG, or WebP).");
      return;
    }
    setUploadingPopupImg(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("Could not read file."));
        reader.readAsDataURL(file);
      });
      const res = await fetch(`${getApiBaseUrl()}/api/v1/media/upload`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ dataUrl, filename: file.name }),
      });
      const out = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !out.url)
        throw new Error(out.error || "Image upload failed.");
      setPopupImageUrl(out.url);
      notify.success("Popup image uploaded!");
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploadingPopupImg(false);
    }
  };

  const handleSaveUpsell = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!upsellTitle.trim() || !upsellTargetSku) {
      notify.error("Enter an offer title and pick an upsell product.");
      return;
    }
    setBusy(true);
    try {
      await api.saveMarketingUpsell({
        title: upsellTitle.trim(),
        badgeText: upsellBadge.trim() || "One-Time Add-On",
        triggerProductSkus: upsellTriggerSku ? [upsellTriggerSku] : [],
        upsellProductSku: upsellTargetSku,
        offerDiscountPercent: Number(upsellDiscountPct) || 0,
      });
      setUpsellTitle("");
      setUpsellTargetSku("");
      notify.success("Upsell / Order Bump published to your storefront!");
      await loadOverview();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Could not save upsell.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCombo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comboTitle.trim() || comboSkus.length < 2) {
      notify.error("Enter a combo title and select at least 2 products.");
      return;
    }
    setBusy(true);
    try {
      await api.saveMarketingCombo({
        title: comboTitle.trim(),
        description: comboDesc.trim(),
        productSkus: comboSkus,
        discountPercent: Math.max(1, Number(comboDiscountPct) || 10),
      });
      setComboTitle("");
      setComboDesc("");
      setComboSkus([]);
      notify.success("Product Combo / Bundle published!");
      await loadOverview();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Could not save combo.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveQtyDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qtyRuleName.trim()) {
      notify.error("Enter a name for this automatic quantity discount.");
      return;
    }
    setBusy(true);
    try {
      await api.saveMarketingQuantityDiscount({
        name: qtyRuleName.trim(),
        minQuantity: Math.max(2, Number(qtyMinCount) || 2),
        discountPercent: Math.max(1, Number(qtyDiscountPct) || 10),
        category: qtyCategory || undefined,
      });
      setQtyRuleName("");
      notify.success("Automatic Quantity Discount activated!");
      await loadOverview();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : "Could not save discount rule.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSaveLeadForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    setBusy(true);
    try {
      const normalizedFields = formFields
        .filter((f) => f.label.trim())
        .map((f, idx) => ({
          key:
            f.key.trim() ||
            f.label
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "_")
              .replace(/^_|_$/g, "") ||
            `field_${idx + 1}`,
          label: f.label.trim(),
          type: f.type,
          required: f.required,
          placeholder: f.placeholder?.trim() || undefined,
          options:
            f.type === "select"
              ? (f.optionsText || "")
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean)
              : undefined,
        }));
      await api.saveMarketingLeadForm({
        id: editingFormId,
        title: formTitle.trim(),
        description: formDesc.trim(),
        autoReplyMessage: formAutoReply.trim(),
        fields: normalizedFields,
      });
      setEditingFormId(undefined);
      setFormTitle("");
      setFormDesc("");
      setFormFields([
        {
          key: "budget",
          label: "Estimated Budget / Quantity",
          type: "text",
          required: false,
          placeholder: "e.g. 20 units",
        },
        {
          key: "notes",
          label: "How can we help you?",
          type: "textarea",
          required: true,
          placeholder: "Tell us what you need...",
        },
      ]);
      notify.success(
        editingFormId ? "Lead form updated!" : "Lead capture form published!",
      );
      await loadOverview();
    } catch (err) {
      notify.error(err instanceof Error ? err.message : "Could not save form.");
    } finally {
      setBusy(false);
    }
  };

  const handleToggleItem = async (
    kind: "upsells" | "combos" | "quantity-discounts" | "forms",
    id: string,
    nextActive: boolean,
    label: string,
  ) => {
    setBusy(true);
    try {
      await api.toggleMarketingItem(kind, id, nextActive);
      notify.success(`${label} ${nextActive ? "activated" : "paused"}!`);
      await loadOverview();
    } catch (err) {
      notify.error(
        err instanceof Error ? err.message : `Could not update ${label}.`,
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-xs font-semibold text-slate-500">
        Loading Marketing &amp; Funnels Studio…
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
  const upsells = m?.upsells ?? [];
  const combos = m?.combos ?? [];
  const quantityDiscounts = m?.quantityDiscounts ?? [];
  const banners = m?.banners ?? [];
  const popups = m?.popups ?? [];
  const abandonedOrders = data?.abandonedOrders ?? [];
  const segments = data?.segments;

  const tabs: Array<{ id: MarketingTab; label: string; count?: number }> = [
    {
      id: "funnels",
      label: "⚡ Upsells, Combos & Auto Discounts",
      count:
        upsells.length + combos.length + quantityDiscounts.length || undefined,
    },
    {
      id: "forms",
      label: "📋 Dynamic Lead Forms",
      count: submissions.filter((s) => s.status === "NEW").length || undefined,
    },
    { id: "bar-popup", label: "🖼️ Bar & Image Popup" },
    {
      id: "newsletter",
      label: "📬 Newsletter & Broadcasts",
      count: subscribers.length || undefined,
    },
    {
      id: "abandoned",
      label: "🛒 Abandoned Recovery",
      count: abandonedOrders.length || undefined,
    },
    {
      id: "campaigns",
      label: "🔗 Campaign UTM Links",
      count: campaigns.length || undefined,
    },
    { id: "segments", label: "🎯 Smart Segments" },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Active Funnel Offers
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {upsells.length + combos.length + quantityDiscounts.length}
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-0.5">
            {upsells.length} upsells · {combos.length} combos ·{" "}
            {quantityDiscounts.length} qty rules
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Active Subscribers
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {subscribers.filter((s) => s.status === "ACTIVE").length}
          </div>
          <div className="text-[11px] text-slate-500 font-semibold mt-0.5">
            Captured from storefront &amp; popups
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Lead Form Inquiries
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {submissions.length}
          </div>
          <div className="text-[11px] text-amber-700 font-semibold mt-0.5">
            {submissions.filter((s) => s.status === "NEW").length} new leads to
            contact
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Recoverable Carts
          </div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {abandonedOrders.length}
          </div>
          <div className="text-[11px] text-slate-500 font-semibold mt-0.5">
            ₦
            {abandonedOrders
              .reduce((s, o) => s + (o.totalAmountNaira || 0), 0)
              .toLocaleString()}{" "}
            unpaid
          </div>
        </div>
      </div>

      {/* Sub-navigation */}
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
                  tab === t.id
                    ? "bg-white/20 text-white"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* TAB 1: CARTFLOWS-STYLE UPSELLS, PRODUCT COMBOS & AUTOMATIC QUANTITY DISCOUNTS */}
      {tab === "funnels" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 1A. Product Upsells / Order Bumps */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                1. Product Upsells &amp; Order Bumps
              </h3>
              <p className="text-[11px] text-slate-500">
                Spotlight an add-on product on Single Product Pages and Checkout
                to lift average order value.
              </p>
            </div>
            <form onSubmit={handleSaveUpsell} className="space-y-2.5">
              <input
                type="text"
                required
                placeholder="Offer Headline (e.g. Add Matching Belt for 15% Off)"
                value={upsellTitle}
                onChange={(e) => setUpsellTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
              <select
                value={upsellTriggerSku}
                onChange={(e) => setUpsellTriggerSku(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="">Trigger: Show on ALL Products</option>
                {products.map((p) => (
                  <option key={p.id} value={p.skuCode}>
                    When viewing: {p.name}
                  </option>
                ))}
              </select>
              <select
                required
                value={upsellTargetSku}
                onChange={(e) => setUpsellTargetSku(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="">Select Upsell Product *</option>
                {products.map((p) => (
                  <option key={p.id} value={p.skuCode}>
                    {p.name} ({p.basePriceFormatted})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Badge (e.g. Hot Add-On)"
                  value={upsellBadge}
                  onChange={(e) => setUpsellBadge(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
                <input
                  type="number"
                  min={0}
                  max={80}
                  placeholder="% Off"
                  value={upsellDiscountPct}
                  onChange={(e) => setUpsellDiscountPct(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
              <button
                type="submit"
                disabled={busy || products.length === 0}
                className="w-full py-2.5 rounded-xl bg-[#0d5c3a] text-white text-xs font-bold cursor-pointer disabled:opacity-40"
              >
                + Publish Upsell Offer
              </button>
            </form>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              {upsells.length === 0 ? (
                <p className="text-[11px] text-slate-400">
                  No upsell offers yet.
                </p>
              ) : (
                upsells.map((u) => {
                  const prod = products.find(
                    (p) => p.skuCode === u.upsellProductSku,
                  );
                  return (
                    <div
                      key={u.id}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                        u.active
                          ? "bg-emerald-50/40 border-emerald-200"
                          : "bg-slate-50 border-slate-200 opacity-75"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900 truncate">
                            {u.title}
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase shrink-0 ${
                              u.active
                                ? "bg-emerald-600 text-white"
                                : "bg-slate-200 text-slate-600"
                            }`}
                          >
                            {u.active ? "Active" : "Paused"}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Add-on: {prod?.name || u.upsellProductSku} ·{" "}
                          {u.offerDiscountPercent}% off
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleToggleItem(
                              "upsells",
                              u.id,
                              !u.active,
                              "Upsell",
                            )
                          }
                          className={`text-[10px] font-bold px-2 py-1 rounded-lg cursor-pointer ${
                            u.active
                              ? "bg-amber-100 text-amber-900 hover:bg-amber-200"
                              : "bg-emerald-600 text-white hover:bg-emerald-700"
                          }`}
                        >
                          {u.active ? "Pause" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await api.deleteMarketingUpsell(u.id);
                            notify.success("Upsell deleted.");
                            await loadOverview();
                          }}
                          className="text-[11px] font-bold text-rose-600 cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* 1B. Product Combos / Frequently Bought Together */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                2. Product Combos &amp; Bundles
              </h3>
              <p className="text-[11px] text-slate-500">
                Bundle 2+ products as &quot;Frequently Bought Together&quot;
                with a 1-click bundle discount.
              </p>
            </div>
            <form onSubmit={handleSaveCombo} className="space-y-2.5">
              <input
                type="text"
                required
                placeholder="Bundle Name (e.g. Complete Skincare Trio)"
                value={comboTitle}
                onChange={(e) => setComboTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
              <input
                type="text"
                placeholder="Short pitch (e.g. Everything you need + save 15%)"
                value={comboDesc}
                onChange={(e) => setComboDesc(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
              <div className="max-h-36 overflow-y-auto p-2.5 rounded-xl border border-slate-200 space-y-1.5 bg-slate-50">
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Pick 2+ Products ({comboSkus.length} selected)
                </div>
                {products.map((p) => {
                  const checked = comboSkus.includes(p.skuCode);
                  return (
                    <label
                      key={p.id}
                      className="flex items-center gap-2 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setComboSkus((prev) =>
                            checked
                              ? prev.filter((s) => s !== p.skuCode)
                              : [...prev, p.skuCode],
                          )
                        }
                      />
                      <span className="truncate flex-1">{p.name}</span>
                      <span className="text-[10px] font-bold text-slate-500">
                        {p.basePriceFormatted}
                      </span>
                    </label>
                  );
                })}
              </div>
              <div className="flex items-center gap-2">
                <label className="text-[11px] font-bold text-slate-700 shrink-0">
                  Bundle Discount %
                </label>
                <input
                  type="number"
                  min={1}
                  max={70}
                  value={comboDiscountPct}
                  onChange={(e) => setComboDiscountPct(e.target.value)}
                  className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-slate-200"
                />
              </div>
              <button
                type="submit"
                disabled={busy || comboSkus.length < 2}
                className="w-full py-2.5 rounded-xl bg-[#0d5c3a] text-white text-xs font-bold cursor-pointer disabled:opacity-40"
              >
                + Create Product Combo
              </button>
            </form>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              {combos.length === 0 ? (
                <p className="text-[11px] text-slate-400">
                  No product combos yet.
                </p>
              ) : (
                combos.map((c) => (
                  <div
                    key={c.id}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                      c.active
                        ? "bg-emerald-50/40 border-emerald-200"
                        : "bg-slate-50 border-slate-200 opacity-75"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 truncate">
                          {c.title}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase shrink-0 ${
                            c.active
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {c.active ? "Active" : "Paused"}
                        </span>
                      </div>
                      <div className="text-[10px] text-emerald-700 font-semibold">
                        {c.productSkus.length} products · Save{" "}
                        {c.discountPercent}%
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleToggleItem(
                            "combos",
                            c.id,
                            !c.active,
                            "Combo",
                          )
                        }
                        className={`text-[10px] font-bold px-2 py-1 rounded-lg cursor-pointer ${
                          c.active
                            ? "bg-amber-100 text-amber-900 hover:bg-amber-200"
                            : "bg-emerald-600 text-white hover:bg-emerald-700"
                        }`}
                      >
                        {c.active ? "Pause" : "Activate"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteMarketingCombo(c.id);
                          notify.success("Combo deleted.");
                          await loadOverview();
                        }}
                        className="text-[11px] font-bold text-rose-600 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* 1C. Automatic Quantity / Volume Discounts */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                3. Automatic Quantity Discounts
              </h3>
              <p className="text-[11px] text-slate-500">
                Auto-apply tiered discounts when shoppers buy 2+, 3+, or 5+
                items—no coupon needed.
              </p>
            </div>
            <form onSubmit={handleSaveQtyDiscount} className="space-y-2.5">
              <input
                type="text"
                required
                placeholder="Rule Name (e.g. Buy 3+ Get 10% Off)"
                value={qtyRuleName}
                onChange={(e) => setQtyRuleName(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    Min Items
                  </label>
                  <input
                    type="number"
                    min={2}
                    value={qtyMinCount}
                    onChange={(e) => setQtyMinCount(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1">
                    Auto % Off
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={70}
                    value={qtyDiscountPct}
                    onChange={(e) => setQtyDiscountPct(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                  />
                </div>
              </div>
              <select
                value={qtyCategory}
                onChange={(e) => setQtyCategory(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
              >
                <option value="">Applies to: Entire Store</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    Category: {cat}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-[#0d5c3a] text-white text-xs font-bold cursor-pointer"
              >
                + Activate Auto Discount Rule
              </button>
            </form>

            <div className="space-y-2 pt-2 border-t border-slate-100">
              {quantityDiscounts.length === 0 ? (
                <p className="text-[11px] text-slate-400">
                  No automatic quantity rules yet.
                </p>
              ) : (
                quantityDiscounts.map((q) => (
                  <div
                    key={q.id}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 text-xs ${
                      q.active
                        ? "bg-emerald-50/70 border-emerald-200"
                        : "bg-slate-50 border-slate-200 opacity-75"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 truncate">
                          {q.name}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase shrink-0 ${
                            q.active
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {q.active ? "Active" : "Paused"}
                        </span>
                      </div>
                      <div className="text-[10px] text-emerald-800 font-semibold">
                        Buy {q.minQuantity}+ items → {q.discountPercent}% off{" "}
                        {q.category ? `(${q.category})` : "(Storewide)"}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          void handleToggleItem(
                            "quantity-discounts",
                            q.id,
                            !q.active,
                            "Discount rule",
                          )
                        }
                        className={`text-[10px] font-bold px-2 py-1 rounded-lg cursor-pointer ${
                          q.active
                            ? "bg-amber-100 text-amber-900 hover:bg-amber-200"
                            : "bg-emerald-600 text-white hover:bg-emerald-700"
                        }`}
                      >
                        {q.active ? "Pause" : "Activate"}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteMarketingQuantityDiscount(q.id);
                          notify.success("Discount rule removed.");
                          await loadOverview();
                        }}
                        className="text-[11px] font-bold text-rose-600 cursor-pointer"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: FLEXIBLE DYNAMIC LEAD CAPTURE FORM BUILDER & INBOX */}
      {tab === "forms" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  {editingFormId
                    ? "Edit Lead Capture Form"
                    : "Flexible Lead Form Builder"}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Add custom text, number, dropdown, checkbox, or textarea
                  fields—or start from a template.
                </p>
              </div>
              {editingFormId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingFormId(undefined);
                    setFormTitle("");
                    setFormDesc("");
                  }}
                  className="text-[11px] font-bold text-slate-500 hover:underline cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            {/* 1-Click Starter Templates */}
            <div className="flex flex-wrap gap-1.5">
              {(["wholesale", "custom", "waitlist"] as const).map((tplKey) => (
                <button
                  key={tplKey}
                  type="button"
                  onClick={() => {
                    const tpl = FORM_TEMPLATES[tplKey]!;
                    setFormTitle(tpl.title);
                    setFormDesc(tpl.description);
                    setFormAutoReply(tpl.autoReply);
                    setFormFields(tpl.fields);
                    notify.info(
                      `Loaded "${tpl.title}" template — customize any field below!`,
                    );
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-[10px] font-bold text-slate-700 cursor-pointer"
                >
                  ✨ Use {FORM_TEMPLATES[tplKey]!.title}
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveLeadForm} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Form Title *"
                value={formTitle}
                onChange={(e) => setFormTitle(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-semibold"
              />
              <textarea
                rows={2}
                placeholder="Description shown at the top of the form..."
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />

              {/* Dynamic Custom Fields List */}
              <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700">
                    Custom Form Fields (Full Name, WhatsApp &amp; Email are
                    always included)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setFormFields((prev) => [
                        ...prev,
                        {
                          key: `field_${prev.length + 1}`,
                          label: "",
                          type: "text",
                          required: false,
                          placeholder: "",
                          optionsText: "",
                        },
                      ])
                    }
                    className="px-2.5 py-1 rounded-lg bg-[#0d5c3a] text-white text-[10px] font-bold cursor-pointer"
                  >
                    + Add Field
                  </button>
                </div>

                {formFields.map((field, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-2"
                  >
                    <div className="grid grid-cols-12 gap-2">
                      <input
                        type="text"
                        placeholder="Field Label *"
                        value={field.label}
                        onChange={(e) =>
                          setFormFields((prev) =>
                            prev.map((f, i) =>
                              i === idx ? { ...f, label: e.target.value } : f,
                            ),
                          )
                        }
                        className="col-span-6 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
                      />
                      <select
                        value={field.type}
                        onChange={(e) =>
                          setFormFields((prev) =>
                            prev.map((f, i) =>
                              i === idx
                                ? {
                                    ...f,
                                    type: e.target
                                      .value as DynamicFieldDraft["type"],
                                  }
                                : f,
                            ),
                          )
                        }
                        className="col-span-4 px-2 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                      >
                        <option value="text">Short Text</option>
                        <option value="textarea">Long Text</option>
                        <option value="number">Number</option>
                        <option value="select">Dropdown Select</option>
                        <option value="checkbox">Checkbox</option>
                        <option value="phone">Phone</option>
                        <option value="email">Email</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          setFormFields((prev) =>
                            prev.filter((_, i) => i !== idx),
                          )
                        }
                        className="col-span-2 text-[11px] font-bold text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        placeholder={
                          field.type === "select"
                            ? "Options (comma-separated, e.g. Small, Medium, Large)"
                            : "Placeholder hint (optional)"
                        }
                        value={
                          field.type === "select"
                            ? field.optionsText || ""
                            : field.placeholder || ""
                        }
                        onChange={(e) =>
                          setFormFields((prev) =>
                            prev.map((f, i) =>
                              i === idx
                                ? field.type === "select"
                                  ? { ...f, optionsText: e.target.value }
                                  : { ...f, placeholder: e.target.value }
                                : f,
                            ),
                          )
                        }
                        className="flex-1 px-2.5 py-1 text-[11px] rounded-lg border border-slate-200"
                      />
                      <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={field.required}
                          onChange={(e) =>
                            setFormFields((prev) =>
                              prev.map((f, i) =>
                                i === idx
                                  ? { ...f, required: e.target.checked }
                                  : f,
                              ),
                            )
                          }
                        />
                        Required
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              <input
                type="text"
                placeholder="Thank-you / auto-reply message after submission"
                value={formAutoReply}
                onChange={(e) => setFormAutoReply(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white text-xs font-bold cursor-pointer"
              >
                {editingFormId ? "Save Form Changes" : "+ Publish Dynamic Form"}
              </button>
            </form>

            {/* Published Forms List */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="text-[11px] font-bold text-slate-500 uppercase">
                Published Forms ({forms.length})
              </div>
              {forms.map((f) => {
                const publicUrl = `${storefrontBaseUrl}/form/${encodeURIComponent(f.slug)}`;
                return (
                  <div
                    key={f.id}
                    className="p-3 rounded-xl border border-slate-200 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-xs font-bold text-slate-900 truncate">
                          {f.title}{" "}
                          <span className="text-[10px] font-normal text-slate-400">
                            ({f.fields.length} custom fields)
                          </span>
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[9px] font-extrabold uppercase shrink-0 ${
                            f.active
                              ? "bg-emerald-600 text-white"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {f.active ? "Active" : "Paused"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleToggleItem(
                              "forms",
                              f.id,
                              !f.active,
                              "Form",
                            )
                          }
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-lg cursor-pointer ${
                            f.active
                              ? "bg-amber-100 text-amber-900 hover:bg-amber-200"
                              : "bg-emerald-600 text-white hover:bg-emerald-700"
                          }`}
                        >
                          {f.active ? "Pause" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFormId(f.id);
                            setFormTitle(f.title);
                            setFormDesc(f.description);
                            setFormAutoReply(f.autoReplyMessage);
                            setFormFields(
                              f.fields.map((fld) => ({
                                key: fld.key,
                                label: fld.label,
                                type: fld.type,
                                required: fld.required,
                                placeholder: fld.placeholder,
                                optionsText: (fld.options || []).join(", "),
                              })),
                            );
                          }}
                          className="text-[11px] text-emerald-700 font-bold hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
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
              })}
            </div>
          </div>

          {/* Submissions Inbox */}
          <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="text-sm font-bold text-slate-900">
              Lead Submissions Pipeline ({submissions.length})
            </h3>
            {submissions.length === 0 ? (
              <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                No lead submissions yet. Copy any published form link above and
                share it on Instagram or WhatsApp!
              </div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto">
                {submissions.map((sub) => {
                  const waClean = sub.phone.replace(/\D/g, "");
                  return (
                    <div
                      key={sub.id}
                      className="p-4 rounded-xl border border-slate-200 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            {sub.name} ·{" "}
                            <span className="text-emerald-700">
                              {sub.phone}
                            </span>
                          </div>
                          <div className="text-[10px] text-slate-500">
                            Form: <strong>{sub.formTitle}</strong> ·{" "}
                            {new Date(sub.submittedAt).toLocaleString()}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={sub.status}
                            onChange={async (e) => {
                              await api.updateMarketingSubmissionStatus(
                                sub.id,
                                e.target.value as typeof sub.status,
                              );
                              notify.success("Lead status updated.");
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
                              <span className="font-bold capitalize">
                                {k.replace(/_/g, " ")}:
                              </span>{" "}
                              {v}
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

      {/* TAB 3: MULTI-CAMPAIGN ANNOUNCEMENT BANNERS & SALES POPUPS LIBRARY */}
      {tab === "bar-popup" && (
        <div className="space-y-8">
          {/* SECTION A: ANNOUNCEMENT BANNERS LIBRARY */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!barName.trim() || !barText.trim()) {
                  notify.error("Enter a campaign name and banner text.");
                  return;
                }
                setBusy(true);
                try {
                  await api.saveMarketingBanner({
                    id: editingBannerId,
                    name: barName.trim(),
                    text: barText.trim(),
                    ctaLabel: barCtaLabel.trim(),
                    bgColor: barBgColor,
                    textColor: barTextColor,
                    isActive: barEnabled,
                    scheduleStart: barScheduleStart || undefined,
                    scheduleEnd: barScheduleEnd || undefined,
                  });
                  notify.success(
                    editingBannerId
                      ? "Banner updated!"
                      : "Banner saved to library!",
                  );
                  setEditingBannerId(undefined);
                  setBarName("");
                  setBarText("");
                  setBarCtaLabel("");
                  setBarScheduleStart("");
                  setBarScheduleEnd("");
                  await loadOverview();
                } catch (err) {
                  notify.error(
                    err instanceof Error
                      ? err.message
                      : "Could not save banner.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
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
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBannerId(undefined);
                      setBarName("");
                      setBarText("");
                      setBarCtaLabel("");
                    }}
                    className="text-[11px] font-bold text-slate-500 hover:underline cursor-pointer"
                  >
                    Cancel
                  </button>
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
              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white text-xs font-bold cursor-pointer"
              >
                {editingBannerId ? "Update Banner" : "+ Save Banner to Library"}
              </button>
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
                          <span
                            className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                              b.isActive
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {b.isActive ? "● Live" : "Paused"}
                          </span>
                          {(b.scheduleStart || b.scheduleEnd) && (
                            <span className="text-[10px] text-indigo-700 font-semibold">
                              📅 {b.scheduleStart || "Any"} →{" "}
                              {b.scheduleEnd || "Any"}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] font-bold">
                          <button
                            type="button"
                            onClick={async () => {
                              await api.toggleMarketingItem(
                                "banners",
                                b.id,
                                !b.isActive,
                              );
                              notify.success(
                                b.isActive
                                  ? "Banner paused."
                                  : "Banner activated live!",
                              );
                              await loadOverview();
                            }}
                            className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                              b.isActive
                                ? "bg-amber-50 text-amber-800"
                                : "bg-emerald-50 text-emerald-800"
                            }`}
                          >
                            {b.isActive ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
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
                            className="text-slate-600 hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.deleteMarketingBanner(b.id);
                              notify.success("Banner deleted.");
                              await loadOverview();
                            }}
                            className="text-rose-600 hover:underline cursor-pointer"
                          >
                            Delete
                          </button>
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
              onSubmit={async (e) => {
                e.preventDefault();
                if (!popupName.trim() || !popupHeadline.trim()) {
                  notify.error("Enter a campaign name and popup headline.");
                  return;
                }
                setBusy(true);
                try {
                  await api.saveMarketingPopup({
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
                  });
                  notify.success(
                    editingPopupId
                      ? "Sales popup updated & synced to storefront!"
                      : "Sales popup saved & synced to storefront!",
                  );
                  setEditingPopupId(undefined);
                  setPopupName("");
                  setPopupHeadline("");
                  setPopupSubtitle("");
                  setPopupImageUrl("");
                  setPopupScheduleStart("");
                  setPopupScheduleEnd("");
                  await loadOverview();
                } catch (err) {
                  notify.error(
                    err instanceof Error
                      ? err.message
                      : "Could not save popup.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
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
                    Create reusable popups (Black Friday, Flash Drop, VIP
                    Welcome) with images &amp; schedules.
                  </p>
                </div>
                {editingPopupId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPopupId(undefined);
                      setPopupName("");
                      setPopupHeadline("");
                      setPopupSubtitle("");
                      setPopupImageUrl("");
                    }}
                    className="text-[11px] font-bold text-slate-500 hover:underline cursor-pointer"
                  >
                    Cancel
                  </button>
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
                {(["IMAGE_TOP", "IMAGE_LEFT", "TEXT_ONLY"] as const).map(
                  (ly) => (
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
                  ),
                )}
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
                        if (f) void handleUploadPopupImage(f);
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

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 rounded-xl bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white text-xs font-bold cursor-pointer"
              >
                {busy
                  ? "Saving..."
                  : editingPopupId
                    ? "Update Sales Popup"
                    : "+ Save Popup to Library"}
              </button>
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
                              <span
                                className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full shrink-0 ${
                                  p.isActive
                                    ? "bg-emerald-100 text-emerald-800"
                                    : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {p.isActive ? "● Live" : "Paused"}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-500 truncate">
                              {p.headline} · Delay {p.delaySeconds}s
                              {p.scheduleStart || p.scheduleEnd
                                ? ` · 📅 ${p.scheduleStart || "Any"} → ${p.scheduleEnd || "Any"}`
                                : ""}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-[11px] font-bold shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              await api.toggleMarketingItem(
                                "popups",
                                p.id,
                                !p.isActive,
                              );
                              notify.success(
                                p.isActive
                                  ? "Popup paused."
                                  : "Popup activated live on storefront!",
                              );
                              await loadOverview();
                            }}
                            className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                              p.isActive
                                ? "bg-amber-50 text-amber-800"
                                : "bg-emerald-50 text-emerald-800"
                            }`}
                          >
                            {p.isActive ? "Deactivate" : "Activate"}
                          </button>
                          <button
                            type="button"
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
                            className="text-slate-600 hover:underline cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              await api.deleteMarketingPopup(p.id);
                              notify.success("Popup deleted.");
                              await loadOverview();
                            }}
                            className="text-rose-600 hover:underline cursor-pointer"
                          >
                            Delete
                          </button>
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
      )}

      {/* TAB 4: NEWSLETTER & BROADCASTS */}
      {tab === "newsletter" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Newsletter Subscribers
                </h3>
                <p className="text-[11px] text-slate-500">
                  Every email or WhatsApp contact captured on your storefront
                  lands here.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    `${vendor.slug}-subscribers.csv`,
                    [
                      "Email",
                      "Name",
                      "Phone",
                      "Source",
                      "Tags",
                      "Subscribed At",
                    ],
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
                disabled={subscribers.length === 0}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Export CSV
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newSubEmail.trim()) return;
                setBusy(true);
                try {
                  await api.addMarketingSubscriber({
                    email: newSubEmail.trim(),
                    name: newSubName.trim() || undefined,
                    tags: newSubTag.trim()
                      ? [newSubTag.trim()]
                      : ["Newsletter"],
                  });
                  setNewSubEmail("");
                  setNewSubName("");
                  notify.success("Subscriber added!");
                  await loadOverview();
                } catch (err) {
                  notify.error(
                    err instanceof Error
                      ? err.message
                      : "Could not add subscriber.",
                  );
                } finally {
                  setBusy(false);
                }
              }}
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
              <button
                type="submit"
                disabled={busy}
                className="sm:col-span-3 px-3 py-2 rounded-xl bg-[#0d5c3a] text-white text-xs font-bold cursor-pointer"
              >
                + Add Contact
              </button>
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
              <form
                onSubmit={async (e) => {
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
                      `Broadcast processed for ${res.sentCount} subscriber(s)!`,
                    );
                    await loadOverview();
                  } catch (err) {
                    notify.error(
                      err instanceof Error
                        ? err.message
                        : "Could not send broadcast.",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
                className="space-y-3"
              >
                <select
                  value={bcTag}
                  onChange={(e) => setBcTag(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  <option value="ALL">
                    All Active Subscribers (
                    {subscribers.filter((s) => s.status === "ACTIVE").length})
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
                <button
                  type="submit"
                  disabled={busy || subscribers.length === 0}
                  className="w-full py-2.5 rounded-xl bg-[#0d5c3a] text-white text-xs font-bold cursor-pointer disabled:opacity-40"
                >
                  Send Broadcast Now →
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: ABANDONED RECOVERY */}
      {tab === "abandoned" && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">
            Abandoned &amp; Unpaid Checkout Recovery
          </h3>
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
                  <div
                    key={ord.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {ord.shortCode} · {ord.customerName} (
                        {ord.customerPhone})
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {ord.quantity}× {ord.productName} ·{" "}
                        <strong>{ord.totalAmountFormatted}</strong> ·{" "}
                        <span className="uppercase font-semibold text-amber-700">
                          {ord.status}
                        </span>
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

      {/* TAB 6: CAMPAIGN UTM LINKS */}
      {tab === "campaigns" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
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
                notify.success("Campaign link created!");
                await loadOverview();
              } catch (err) {
                notify.error(
                  err instanceof Error
                    ? err.message
                    : "Could not create campaign.",
                );
              } finally {
                setBusy(false);
              }
            }}
            className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900">
              Create Trackable UTM Link
            </h3>
            <input
              type="text"
              required
              placeholder="Campaign Name"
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
                <option value="whatsapp">WhatsApp</option>
                <option value="facebook">Facebook</option>
                <option value="influencer">Influencer</option>
              </select>
              <input
                type="text"
                placeholder="Medium"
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
              Generate Link →
            </button>
          </form>

          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              Active Campaign Links ({campaigns.length})
            </h3>
            {campaigns.map((c) => {
              const fullUrl = `${storefrontBaseUrl}?utm_source=${encodeURIComponent(c.utmSource)}&utm_medium=${encodeURIComponent(c.utmMedium)}&utm_campaign=${encodeURIComponent(c.utmCampaign)}`;
              return (
                <div
                  key={c.id}
                  className="p-3.5 rounded-xl border border-slate-200 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-900">
                      {c.name}
                    </div>
                    <div className="flex items-center gap-3 text-xs font-bold">
                      <span className="text-emerald-700">
                        {c.clicks} clicks
                      </span>
                      <span className="text-indigo-700">{c.leads} leads</span>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteMarketingCampaign(c.id);
                          await loadOverview();
                        }}
                        className="text-rose-600 text-[11px] cursor-pointer"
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
        </div>
      )}

      {/* TAB 7: SMART SEGMENTS */}
      {tab === "segments" && segments && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            {
              title: "🔁 Repeat Buyers (2+ Orders)",
              items: segments.repeatBuyers,
              desc: "Your most loyal returning shoppers.",
            },
            {
              title: "💎 High Spenders (₦50,000+)",
              items: segments.highSpenders,
              desc: "VIP customers ideal for early drops.",
            },
            {
              title: "⏳ Inactive (30+ Days)",
              items: segments.inactive30d,
              desc: "Targets for a win-back promo.",
            },
            {
              title: "📬 Newsletter Only",
              items: segments.newsletterOnly,
              desc: "Subscribed leads who haven't ordered yet.",
            },
          ].map((seg) => (
            <div
              key={seg.title}
              className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-4"
            >
              <div>
                <h4 className="text-xs font-bold text-slate-900">
                  {seg.title}
                </h4>
                <p className="text-[11px] text-slate-500 mt-0.5">{seg.desc}</p>
                <div className="text-xl font-black text-[#0d5c3a] mt-2">
                  {seg.items.length}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
