import crypto from "node:crypto";
import { prisma } from "@caterlog/database";

export interface VendorCategoryItem {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  description?: string;
  createdAt: string;
}

export interface AnnouncementBannerItem {
  id: string;
  name: string;
  text: string;
  ctaLabel?: string;
  ctaUrl?: string;
  bgColor: string;
  textColor: string;
  isActive: boolean;
  scheduleStart?: string; // YYYY-MM-DD
  scheduleEnd?: string; // YYYY-MM-DD
  createdAt: string;
}

export interface MarketingPopupItem {
  id: string;
  name: string;
  badgeText?: string;
  headline: string;
  subtitle: string;
  ctaLabel?: string;
  buttonColor?: string;
  imageUrl?: string;
  layout?: "IMAGE_TOP" | "IMAGE_LEFT" | "TEXT_ONLY";
  discountCode?: string;
  delaySeconds: number;
  collectWhatsApp: boolean;
  isActive: boolean;
  scheduleStart?: string; // YYYY-MM-DD
  scheduleEnd?: string; // YYYY-MM-DD
  createdAt: string;
}

export interface MarketingSubscriber {
  id: string;
  email: string;
  phone?: string;
  name?: string;
  source: "STOREFRONT" | "POPUP" | "FORM" | "MANUAL";
  tags: string[];
  status: "ACTIVE" | "UNSUBSCRIBED";
  subscribedAt: string;
}

export interface LeadFormField {
  key: string;
  label: string;
  type: "text" | "email" | "phone" | "number" | "textarea" | "select" | "checkbox";
  required: boolean;
  placeholder?: string;
  options?: string[];
}

export interface LeadCaptureForm {
  id: string;
  slug: string;
  title: string;
  description: string;
  fields: LeadFormField[];
  autoReplyMessage: string;
  active: boolean;
  createdAt: string;
}

export type LeadPipelineStatus =
  | "NEW"
  | "CONTACTED"
  | "QUALIFIED"
  | "CONVERTED"
  | "ARCHIVED";

export interface LeadFormSubmission {
  id: string;
  formId: string;
  formSlug: string;
  formTitle: string;
  name: string;
  phone: string;
  email?: string;
  answers: Record<string, string>;
  status: LeadPipelineStatus;
  submittedAt: string;
}

export interface AnnouncementBarConfig {
  enabled: boolean;
  text: string;
  ctaLabel?: string;
  ctaUrl?: string;
  bgColor: string;
  textColor: string;
}

export interface WelcomePopupConfig {
  enabled: boolean;
  headline: string;
  subtitle: string;
  badgeText?: string;
  ctaLabel?: string;
  buttonColor?: string;
  imageUrl?: string;
  layout?: "IMAGE_TOP" | "IMAGE_LEFT" | "TEXT_ONLY";
  discountCode?: string;
  delaySeconds: number;
  collectWhatsApp: boolean;
}

export interface UpsellOfferItem {
  id: string;
  title: string;
  badgeText?: string;
  triggerProductSkus: string[]; // empty = applies to all products
  upsellProductSku: string;
  offerDiscountPercent: number;
  active: boolean;
  createdAt: string;
}

export interface ProductComboItem {
  id: string;
  title: string;
  description?: string;
  productSkus: string[];
  discountPercent: number;
  active: boolean;
  createdAt: string;
}

export interface AutoQuantityDiscountItem {
  id: string;
  name: string;
  minQuantity: number;
  discountPercent: number;
  category?: string; // empty = all categories
  active: boolean;
  createdAt: string;
}

export interface CampaignLinkItem {
  id: string;
  name: string;
  slug: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  destinationPath: string;
  clicks: number;
  leads: number;
  orders: number;
  revenueNaira: number;
  createdAt: string;
}

export interface MarketingBroadcastLog {
  id: string;
  subject: string;
  tagFilter?: string;
  recipientCount: number;
  sentAt: string;
  deliveryMode: "RESEND_LIVE" | "LOGGED_ONLY";
}

export interface VendorMarketingState {
  subscribers: MarketingSubscriber[];
  forms: LeadCaptureForm[];
  submissions: LeadFormSubmission[];
  announcementBar: AnnouncementBarConfig;
  welcomePopup: WelcomePopupConfig;
  banners: AnnouncementBannerItem[];
  popups: MarketingPopupItem[];
  campaigns: CampaignLinkItem[];
  broadcasts: MarketingBroadcastLog[];
  upsells: UpsellOfferItem[];
  combos: ProductComboItem[];
  quantityDiscounts: AutoQuantityDiscountItem[];
}

export function createDefaultMarketingState(): VendorMarketingState {
  return {
    subscribers: [],
    forms: [],
    submissions: [],
    announcementBar: {
      enabled: false,
      text: "Free nationwide shipping on qualifying orders — Shop now!",
      ctaLabel: "Shop Collection",
      ctaUrl: "",
      bgColor: "#0d5c3a",
      textColor: "#ffffff",
    },
    welcomePopup: {
      enabled: false,
      headline: "Unlock 10% Off Your First Order",
      subtitle: "Join our VIP list for restock drops and exclusive store offers.",
      badgeText: "Exclusive Store Offer",
      ctaLabel: "Unlock Offer →",
      buttonColor: "#0d5c3a",
      imageUrl: "",
      layout: "IMAGE_TOP",
      discountCode: "",
      delaySeconds: 4,
      collectWhatsApp: true,
    },
    banners: [],
    popups: [],
    campaigns: [],
    broadcasts: [],
    upsells: [],
    combos: [],
    quantityDiscounts: [],
  };
}

export function extractMarketingStateFromConfig(
  storefrontConfig: unknown
): VendorMarketingState {
  const defaults = createDefaultMarketingState();
  if (!storefrontConfig || typeof storefrontConfig !== "object" || Array.isArray(storefrontConfig)) {
    return defaults;
  }
  const ext = (storefrontConfig as Record<string, unknown>).__vendorExtendedState;
  if (!ext || typeof ext !== "object" || Array.isArray(ext)) return defaults;
  const raw = (ext as Record<string, unknown>).marketing;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return defaults;
  const m = raw as Partial<VendorMarketingState>;
  const legacyBar = {
    ...defaults.announcementBar,
    ...(m.announcementBar && typeof m.announcementBar === "object" ? m.announcementBar : {}),
  };
  const legacyPopup = {
    ...defaults.welcomePopup,
    ...(m.welcomePopup && typeof m.welcomePopup === "object" ? m.welcomePopup : {}),
  };
  const banners: AnnouncementBannerItem[] = Array.isArray(m.banners)
    ? m.banners
    : legacyBar.enabled && legacyBar.text
    ? [
        {
          id: "bnr_migrated_default",
          name: "Store Announcement",
          text: legacyBar.text,
          ctaLabel: legacyBar.ctaLabel,
          ctaUrl: legacyBar.ctaUrl,
          bgColor: legacyBar.bgColor,
          textColor: legacyBar.textColor,
          isActive: legacyBar.enabled,
          createdAt: new Date().toISOString(),
        },
      ]
    : [];
  const popups: MarketingPopupItem[] = Array.isArray(m.popups)
    ? m.popups
    : legacyPopup.enabled && legacyPopup.headline
    ? [
        {
          id: "pop_migrated_default",
          name: legacyPopup.headline.slice(0, 36) || "Welcome Offer",
          badgeText: legacyPopup.badgeText,
          headline: legacyPopup.headline,
          subtitle: legacyPopup.subtitle,
          ctaLabel: legacyPopup.ctaLabel,
          buttonColor: legacyPopup.buttonColor,
          imageUrl: legacyPopup.imageUrl,
          layout: legacyPopup.layout,
          discountCode: legacyPopup.discountCode,
          delaySeconds: legacyPopup.delaySeconds,
          collectWhatsApp: legacyPopup.collectWhatsApp,
          isActive: legacyPopup.enabled,
          createdAt: new Date().toISOString(),
        },
      ]
    : [];

  return {
    subscribers: Array.isArray(m.subscribers) ? m.subscribers : [],
    forms: Array.isArray(m.forms) ? m.forms : [],
    submissions: Array.isArray(m.submissions) ? m.submissions : [],
    announcementBar: legacyBar,
    welcomePopup: legacyPopup,
    banners,
    popups,
    campaigns: Array.isArray(m.campaigns) ? m.campaigns : [],
    broadcasts: Array.isArray(m.broadcasts) ? m.broadcasts : [],
    upsells: Array.isArray(m.upsells) ? m.upsells : [],
    combos: Array.isArray(m.combos) ? m.combos : [],
    quantityDiscounts: Array.isArray(m.quantityDiscounts) ? m.quantityDiscounts : [],
  };
}

async function mutateVendorMarketingState(
  vendorId: string,
  mutator: (state: VendorMarketingState) => void
): Promise<VendorMarketingState> {
  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId },
    select: { storefrontConfig: true },
  });
  const existingCfg =
    vendor?.storefrontConfig &&
    typeof vendor.storefrontConfig === "object" &&
    !Array.isArray(vendor.storefrontConfig)
      ? { ...(vendor.storefrontConfig as Record<string, unknown>) }
      : {};
  const existingExt =
    existingCfg.__vendorExtendedState &&
    typeof existingCfg.__vendorExtendedState === "object" &&
    !Array.isArray(existingCfg.__vendorExtendedState)
      ? { ...(existingCfg.__vendorExtendedState as Record<string, unknown>) }
      : {};

  const state = extractMarketingStateFromConfig(existingCfg);
  mutator(state);
  existingExt.marketing = state;
  existingCfg.__vendorExtendedState = existingExt;

  await prisma.vendor.update({
    where: { id: vendorId },
    data: {
      storefrontConfig: existingCfg as unknown as Parameters<
        typeof prisma.vendor.update
      >[0]["data"]["storefrontConfig"],
    },
  });

  return state;
}

export async function getVendorMarketingState(
  vendorId: string
): Promise<VendorMarketingState> {
  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId },
    select: { storefrontConfig: true },
  });
  return extractMarketingStateFromConfig(vendor?.storefrontConfig);
}

export async function addMarketingSubscriber(
  vendorId: string,
  input: {
    email?: string;
    phone?: string;
    name?: string;
    source?: MarketingSubscriber["source"];
    tags?: string[];
  }
): Promise<{ subscriber: MarketingSubscriber; state: VendorMarketingState }> {
  const rawContact = (input.email || input.phone || "").trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawContact);
  const digitsOnly = rawContact.replace(/\D/g, "");
  const isPhone = !isEmail && digitsOnly.length >= 7 && digitsOnly.length <= 15;

  if (!isEmail && !isPhone) {
    throw Object.assign(
      new Error("Please enter a valid email address or WhatsApp phone number."),
      { status: 400 }
    );
  }
  const email = isEmail ? rawContact.toLowerCase() : "";
  const phone = isPhone ? rawContact : input.phone?.trim() || undefined;
  let saved!: MarketingSubscriber;
  const state = await mutateVendorMarketingState(vendorId, (m) => {
    const existing = m.subscribers.find(
      (s) =>
        (email && s.email && s.email.toLowerCase() === email) ||
        (phone && s.phone && s.phone.replace(/\D/g, "") === phone.replace(/\D/g, ""))
    );
    const incomingTags = (input.tags || []).map((t) => t.trim()).filter(Boolean);
    if (existing) {
      existing.status = "ACTIVE";
      if (email) existing.email = email;
      if (phone) existing.phone = phone;
      if (input.name?.trim()) existing.name = input.name.trim();
      existing.tags = Array.from(new Set([...existing.tags, ...incomingTags]));
      saved = existing;
    } else {
      saved = {
        id: `sub_${crypto.randomBytes(6).toString("hex")}`,
        email: email || `${digitsOnly}@whatsapp.lead`,
        phone,
        name: input.name?.trim() || undefined,
        source: input.source || "STOREFRONT",
        tags: incomingTags.length > 0 ? incomingTags : ["Newsletter"],
        status: "ACTIVE",
        subscribedAt: new Date().toISOString(),
      };
      m.subscribers.unshift(saved);
    }
  });
  return { subscriber: saved, state };
}

export async function removeMarketingSubscriber(
  vendorId: string,
  subscriberId: string
): Promise<VendorMarketingState> {
  return mutateVendorMarketingState(vendorId, (m) => {
    m.subscribers = m.subscribers.filter((s) => s.id !== subscriberId);
  });
}

export async function sendMarketingBroadcast(
  vendorId: string,
  vendorBusinessName: string,
  input: { subject: string; message: string; tagFilter?: string }
): Promise<{
  sentCount: number;
  deliveryMode: "RESEND_LIVE" | "LOGGED_ONLY";
  broadcast: MarketingBroadcastLog;
  state: VendorMarketingState;
}> {
  const subject = input.subject?.trim();
  const message = input.message?.trim();
  if (!subject || !message) {
    throw Object.assign(new Error("Broadcast subject and message are required."), { status: 400 });
  }

  const current = await getVendorMarketingState(vendorId);
  const tagFilter = input.tagFilter?.trim();
  const recipients = current.subscribers.filter(
    (s) =>
      s.status === "ACTIVE" &&
      (!tagFilter ||
        tagFilter === "ALL" ||
        s.tags.some((t) => t.toLowerCase() === tagFilter.toLowerCase()))
  );

  if (recipients.length === 0) {
    throw Object.assign(
      new Error("No active subscribers matched this audience."),
      { status: 400 }
    );
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  const fromEmail =
    process.env.EMAIL_FROM?.trim() ||
    `${vendorBusinessName.replace(/[^a-zA-Z0-9 ]/g, "") || "Caterlog Store"} <no-reply@caterlog.store>`;
  let sentCount = 0;
  let deliveryMode: "RESEND_LIVE" | "LOGGED_ONLY" = "LOGGED_ONLY";

  if (resendKey) {
    deliveryMode = "RESEND_LIVE";
    const safeHtml = message
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\n/g, "<br/>");
    for (const sub of recipients.slice(0, 100)) {
      try {
        const resp = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [sub.email],
            subject,
            html: `<div style="font-family:sans-serif;max-width:560px;margin:0 auto;padding:24px;"><h2 style="color:#0d5c3a;">${vendorBusinessName}</h2><p style="line-height:1.6;color:#1f2937;">${safeHtml}</p><hr style="margin-top:24px;border:none;border-top:1px solid #e5e7eb;"/><p style="font-size:11px;color:#6b7280;">You received this message because you subscribed to ${vendorBusinessName} on Caterlog.</p></div>`,
          }),
        });
        if (resp.ok) sentCount += 1;
      } catch {
        // Continue sending to remaining recipients
      }
    }
  } else {
    sentCount = recipients.length;
  }

  const broadcast: MarketingBroadcastLog = {
    id: `bc_${crypto.randomBytes(6).toString("hex")}`,
    subject,
    tagFilter: tagFilter && tagFilter !== "ALL" ? tagFilter : undefined,
    recipientCount: sentCount,
    sentAt: new Date().toISOString(),
    deliveryMode,
  };

  const state = await mutateVendorMarketingState(vendorId, (m) => {
    m.broadcasts.unshift(broadcast);
    if (m.broadcasts.length > 30) m.broadcasts = m.broadcasts.slice(0, 30);
  });

  return { sentCount, deliveryMode, broadcast, state };
}

export async function upsertLeadCaptureForm(
  vendorId: string,
  input: {
    id?: string;
    title: string;
    description?: string;
    slug?: string;
    fields?: LeadFormField[];
    autoReplyMessage?: string;
    active?: boolean;
  }
): Promise<{ form: LeadCaptureForm; state: VendorMarketingState }> {
  const title = input.title?.trim();
  if (!title) {
    throw Object.assign(new Error("Form title is required."), { status: 400 });
  }
  const cleanSlug =
    (input.slug || title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || `form-${crypto.randomBytes(2).toString("hex")}`;

  const defaultFields: LeadFormField[] = [
    { key: "budget", label: "Estimated Budget / Quantity", type: "text", required: false },
    { key: "notes", label: "How can we help you?", type: "textarea", required: true },
  ];

  let saved!: LeadCaptureForm;
  const state = await mutateVendorMarketingState(vendorId, (m) => {
    const existing = input.id ? m.forms.find((f) => f.id === input.id) : undefined;
    if (existing) {
      existing.title = title;
      existing.description = input.description?.trim() ?? existing.description;
      existing.slug = cleanSlug;
      if (Array.isArray(input.fields) && input.fields.length > 0) {
        existing.fields = input.fields;
      }
      if (input.autoReplyMessage !== undefined) {
        existing.autoReplyMessage = input.autoReplyMessage.trim();
      }
      if (typeof input.active === "boolean") {
        existing.active = input.active;
      }
      saved = existing;
    } else {
      const uniqueSlug = m.forms.some((f) => f.slug === cleanSlug)
        ? `${cleanSlug}-${crypto.randomBytes(2).toString("hex")}`
        : cleanSlug;
      saved = {
        id: `frm_${crypto.randomBytes(6).toString("hex")}`,
        slug: uniqueSlug,
        title,
        description:
          input.description?.trim() ||
          "Fill out your details below and our team will reach out shortly.",
        fields:
          Array.isArray(input.fields) && input.fields.length > 0
            ? input.fields
            : defaultFields,
        autoReplyMessage:
          input.autoReplyMessage?.trim() ||
          "Thank you! We received your inquiry and will follow up on WhatsApp shortly.",
        active: input.active ?? true,
        createdAt: new Date().toISOString(),
      };
      m.forms.unshift(saved);
    }
  });
  return { form: saved, state };
}

export async function deleteLeadCaptureForm(
  vendorId: string,
  formId: string
): Promise<VendorMarketingState> {
  return mutateVendorMarketingState(vendorId, (m) => {
    m.forms = m.forms.filter((f) => f.id !== formId);
  });
}

export async function getPublicLeadCaptureForm(
  vendorSlug: string,
  formSlug: string
): Promise<{
  vendor: { slug: string; businessName: string; whatsappPhone: string | null };
  form: LeadCaptureForm;
} | null> {
  const vendor = await prisma.vendor.findUnique({
    where: { slug: vendorSlug.trim().toLowerCase() },
    select: { slug: true, businessName: true, whatsappPhone: true, storefrontConfig: true },
  });
  if (!vendor) return null;
  const state = extractMarketingStateFromConfig(vendor.storefrontConfig);
  const form = state.forms.find(
    (f) => f.slug.toLowerCase() === formSlug.trim().toLowerCase() && f.active
  );
  if (!form) return null;
  return {
    vendor: {
      slug: vendor.slug,
      businessName: vendor.businessName,
      whatsappPhone: vendor.whatsappPhone,
    },
    form,
  };
}

export async function submitPublicLeadCaptureForm(
  vendorSlug: string,
  formSlug: string,
  input: {
    name: string;
    phone: string;
    email?: string;
    answers?: Record<string, string>;
    utmCampaign?: string;
  }
): Promise<{ submission: LeadFormSubmission; autoReplyMessage: string }> {
  const name = input.name?.trim();
  const phone = input.phone?.trim();
  if (!name || !phone) {
    throw Object.assign(new Error("Your name and WhatsApp phone number are required."), {
      status: 400,
    });
  }
  const vendor = await prisma.vendor.findUnique({
    where: { slug: vendorSlug.trim().toLowerCase() },
    select: { id: true, businessName: true, storefrontConfig: true },
  });
  if (!vendor) {
    throw Object.assign(new Error("Store not found."), { status: 404 });
  }
  const existingState = extractMarketingStateFromConfig(vendor.storefrontConfig);
  const form = existingState.forms.find(
    (f) => f.slug.toLowerCase() === formSlug.trim().toLowerCase() && f.active
  );
  if (!form) {
    throw Object.assign(new Error("This form is no longer accepting submissions."), {
      status: 404,
    });
  }

  const submission: LeadFormSubmission = {
    id: `lead_${crypto.randomBytes(6).toString("hex")}`,
    formId: form.id,
    formSlug: form.slug,
    formTitle: form.title,
    name,
    phone,
    email: input.email?.trim().toLowerCase() || undefined,
    answers: input.answers || {},
    status: "NEW",
    submittedAt: new Date().toISOString(),
  };

  await mutateVendorMarketingState(vendor.id, (m) => {
    m.submissions.unshift(submission);
    if (submission.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(submission.email)) {
      const hasSub = m.subscribers.some(
        (s) => s.email.toLowerCase() === submission.email
      );
      if (!hasSub) {
        m.subscribers.unshift({
          id: `sub_${crypto.randomBytes(6).toString("hex")}`,
          email: submission.email,
          phone: submission.phone,
          name: submission.name,
          source: "FORM",
          tags: ["Lead Form", form.title],
          status: "ACTIVE",
          subscribedAt: submission.submittedAt,
        });
      }
    }
    if (input.utmCampaign) {
      const camp = m.campaigns.find(
        (c) => c.utmCampaign.toLowerCase() === input.utmCampaign!.toLowerCase()
      );
      if (camp) camp.leads += 1;
    }
  });

  // Push real-time VendorNotification into merchant's inbox
  await prisma.vendorNotification
    .create({
      data: {
        vendorId: vendor.id,
        notificationKey: `lead-${submission.id}`,
        title: `New Lead: ${form.title}`,
        message: `${name} (${phone}) submitted "${form.title}". Open Marketing & Funnels to follow up on WhatsApp.`,
        category: "ACCOUNT",
        targetView: "marketing",
        targetRef: submission.id,
        linkText: "Open Leads Inbox",
        isRead: false,
        isDismissed: false,
      },
    })
    .catch(() => {});

  return { submission, autoReplyMessage: form.autoReplyMessage };
}

export async function updateLeadSubmissionStatus(
  vendorId: string,
  submissionId: string,
  status: LeadPipelineStatus
): Promise<VendorMarketingState> {
  return mutateVendorMarketingState(vendorId, (m) => {
    const sub = m.submissions.find((s) => s.id === submissionId);
    if (sub) sub.status = status;
  });
}

export async function saveBarAndPopupConfig(
  vendorId: string,
  input: {
    announcementBar?: Partial<AnnouncementBarConfig>;
    welcomePopup?: Partial<WelcomePopupConfig>;
  }
): Promise<VendorMarketingState> {
  return mutateVendorMarketingState(vendorId, (m) => {
    if (input.announcementBar) {
      m.announcementBar = { ...m.announcementBar, ...input.announcementBar };
    }
    if (input.welcomePopup) {
      m.welcomePopup = { ...m.welcomePopup, ...input.welcomePopup };
    }
  });
}

export async function createCampaignLink(
  vendorId: string,
  input: {
    name: string;
    utmSource: string;
    utmMedium?: string;
    utmCampaign: string;
    destinationPath?: string;
  }
): Promise<{ campaign: CampaignLinkItem; state: VendorMarketingState }> {
  const name = input.name?.trim();
  const utmSource = input.utmSource?.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "") || "instagram";
  const utmCampaign =
    input.utmCampaign?.trim().toLowerCase().replace(/[^a-z0-9_-]/g, "") ||
    `camp-${crypto.randomBytes(2).toString("hex")}`;
  if (!name) {
    throw Object.assign(new Error("Campaign name is required."), { status: 400 });
  }
  const campaign: CampaignLinkItem = {
    id: `cmp_${crypto.randomBytes(6).toString("hex")}`,
    name,
    slug: utmCampaign,
    utmSource,
    utmMedium: input.utmMedium?.trim().toLowerCase() || "social",
    utmCampaign,
    destinationPath: input.destinationPath?.trim() || "",
    clicks: 0,
    leads: 0,
    orders: 0,
    revenueNaira: 0,
    createdAt: new Date().toISOString(),
  };
  const state = await mutateVendorMarketingState(vendorId, (m) => {
    m.campaigns.unshift(campaign);
  });
  return { campaign, state };
}

export async function deleteCampaignLink(
  vendorId: string,
  campaignId: string
): Promise<VendorMarketingState> {
  return mutateVendorMarketingState(vendorId, (m) => {
    m.campaigns = m.campaigns.filter((c) => c.id !== campaignId);
  });
}

export async function recordPublicCampaignHit(
  vendorSlug: string,
  utmCampaign: string
): Promise<void> {
  const cleanCamp = utmCampaign.trim().toLowerCase();
  if (!cleanCamp) return;
  const vendor = await prisma.vendor.findUnique({
    where: { slug: vendorSlug.trim().toLowerCase() },
    select: { id: true },
  });
  if (!vendor) return;
  await mutateVendorMarketingState(vendor.id, (m) => {
    const camp = m.campaigns.find(
      (c) => c.utmCampaign.toLowerCase() === cleanCamp
    );
    if (camp) camp.clicks += 1;
  }).catch(() => {});
}

export async function recordCampaignOrderConversion(
  vendorId: string,
  utmCampaign: string,
  orderTotalNaira: number
): Promise<void> {
  const cleanCamp = utmCampaign.trim().toLowerCase();
  if (!cleanCamp) return;
  await mutateVendorMarketingState(vendorId, (m) => {
    const camp = m.campaigns.find(
      (c) => c.utmCampaign.toLowerCase() === cleanCamp
    );
    if (camp) {
      camp.orders += 1;
      camp.revenueNaira += Math.max(0, Math.round(orderTotalNaira));
    }
  }).catch(() => {});
}

/**
 * Computes automatic CartFlows-style funnel savings for a storefront cart:
 * 1) Product Combo / Bundle discounts (when all SKUs in an active combo are in cart)
 * 2) Automatic Quantity / Volume discounts (storewide or category-specific)
 * 3) Upsell / Order Bump discounts (when an active upsell product is in cart alongside a trigger or any item)
 */
export function computeMarketingCartDiscountKobo(
  marketing: VendorMarketingState,
  cartLines: Array<{
    skuCode: string;
    category: string;
    quantity: number;
    unitPriceKobo: bigint;
  }>
): { discountKobo: bigint; appliedLabel: string | null } {
  if (!cartLines.length) return { discountKobo: 0n, appliedLabel: null };

  const totalUnits = cartLines.reduce((sum, l) => sum + l.quantity, 0);
  const subtotalKobo = cartLines.reduce(
    (sum, l) => sum + l.unitPriceKobo * BigInt(l.quantity),
    0n
  );
  if (subtotalKobo <= 0n) return { discountKobo: 0n, appliedLabel: null };

  let bestDiscountKobo = 0n;
  let bestLabel: string | null = null;

  // 1. Product Combos / Bundles
  const cartSkuSet = new Set(cartLines.map((l) => l.skuCode.toUpperCase()));
  for (const combo of marketing.combos) {
    if (!combo.active || combo.productSkus.length < 2) continue;
    const allPresent = combo.productSkus.every((s) =>
      cartSkuSet.has(s.toUpperCase())
    );
    if (!allPresent) continue;
    const comboSkusUpper = new Set(combo.productSkus.map((s) => s.toUpperCase()));
    const bundleSubtotal = cartLines
      .filter((l) => comboSkusUpper.has(l.skuCode.toUpperCase()))
      .reduce((sum, l) => sum + l.unitPriceKobo, 0n);
    const disc = (bundleSubtotal * BigInt(combo.discountPercent)) / 100n;
    if (disc > bestDiscountKobo) {
      bestDiscountKobo = disc;
      bestLabel = `Bundle: ${combo.title} (${combo.discountPercent}% off)`;
    }
  }

  // 2. Automatic Quantity / Volume Discounts
  for (const rule of marketing.quantityDiscounts) {
    if (!rule.active) continue;
    const matchingLines = rule.category
      ? cartLines.filter(
          (l) => l.category.toLowerCase() === rule.category!.toLowerCase()
        )
      : cartLines;
    const matchingUnits = matchingLines.reduce((sum, l) => sum + l.quantity, 0);
    if (matchingUnits < rule.minQuantity) continue;
    const matchingSub = matchingLines.reduce(
      (sum, l) => sum + l.unitPriceKobo * BigInt(l.quantity),
      0n
    );
    const disc = (matchingSub * BigInt(rule.discountPercent)) / 100n;
    if (disc > bestDiscountKobo) {
      bestDiscountKobo = disc;
      bestLabel = `${rule.name} (${rule.discountPercent}% off ${totalUnits}+ items)`;
    }
  }

  // 3. Upsell / Order Bump Add-On Discount
  if (cartLines.length >= 2) {
    for (const upsell of marketing.upsells) {
      if (!upsell.active || upsell.offerDiscountPercent <= 0) continue;
      const targetLine = cartLines.find(
        (l) => l.skuCode.toUpperCase() === upsell.upsellProductSku.toUpperCase()
      );
      if (!targetLine) continue;
      const triggerOk =
        upsell.triggerProductSkus.length === 0 ||
        upsell.triggerProductSkus.some((t) => cartSkuSet.has(t.toUpperCase()));
      if (!triggerOk) continue;
      const disc =
        (targetLine.unitPriceKobo * BigInt(upsell.offerDiscountPercent)) / 100n;
      if (disc > bestDiscountKobo) {
        bestDiscountKobo = disc;
        bestLabel = `Add-On: ${upsell.title} (${upsell.offerDiscountPercent}% off)`;
      }
    }
  }

  return {
    discountKobo: bestDiscountKobo > subtotalKobo ? subtotalKobo : bestDiscountKobo,
    appliedLabel: bestLabel,
  };
}

function isWithinOptionalSchedule(start?: string, end?: string, nowDate = new Date()): boolean {
  const today = nowDate.toISOString().slice(0, 10);
  if (start && start.trim() && today < start.trim()) return false;
  if (end && end.trim() && today > end.trim()) return false;
  return true;
}

export function resolveActiveStorefrontBannerAndPopup(marketing: VendorMarketingState) {
  const now = new Date();
  const activeBanner =
    marketing.banners.find(
      (b) => b.isActive && isWithinOptionalSchedule(b.scheduleStart, b.scheduleEnd, now)
    ) ?? null;
  const activePopup =
    marketing.popups.find(
      (p) => p.isActive && isWithinOptionalSchedule(p.scheduleStart, p.scheduleEnd, now)
    ) ?? null;

  return {
    announcementBar: activeBanner
      ? {
          id: activeBanner.id,
          enabled: true,
          text: activeBanner.text,
          ctaLabel: activeBanner.ctaLabel,
          ctaUrl: activeBanner.ctaUrl,
          bgColor: activeBanner.bgColor,
          textColor: activeBanner.textColor,
        }
      : { ...marketing.announcementBar, enabled: false },
    welcomePopup: activePopup
      ? {
          id: activePopup.id,
          enabled: true,
          badgeText: activePopup.badgeText,
          headline: activePopup.headline,
          subtitle: activePopup.subtitle,
          ctaLabel: activePopup.ctaLabel,
          buttonColor: activePopup.buttonColor,
          imageUrl: activePopup.imageUrl,
          layout: activePopup.layout,
          discountCode: activePopup.discountCode,
          delaySeconds: activePopup.delaySeconds,
          collectWhatsApp: activePopup.collectWhatsApp,
        }
      : { ...marketing.welcomePopup, enabled: false },
  };
}

export async function upsertMarketingBanner(
  vendorId: string,
  input: Partial<AnnouncementBannerItem> & { name: string; text: string }
): Promise<{ banner: AnnouncementBannerItem; state: VendorMarketingState }> {
  const name = input.name?.trim();
  const text = input.text?.trim();
  if (!name || !text) {
    throw Object.assign(new Error("Banner name and announcement text are required."), { status: 400 });
  }
  let saved!: AnnouncementBannerItem;
  const state = await mutateVendorMarketingState(vendorId, (m) => {
    const existing = input.id ? m.banners.find((b) => b.id === input.id) : undefined;
    if (existing) {
      existing.name = name;
      existing.text = text;
      existing.ctaLabel = input.ctaLabel?.trim() || "";
      existing.ctaUrl = input.ctaUrl?.trim() || "";
      existing.bgColor = input.bgColor || existing.bgColor || "#0d5c3a";
      existing.textColor = input.textColor || existing.textColor || "#ffffff";
      if (typeof input.isActive === "boolean") existing.isActive = input.isActive;
      existing.scheduleStart = input.scheduleStart?.trim() || undefined;
      existing.scheduleEnd = input.scheduleEnd?.trim() || undefined;
      saved = existing;
    } else {
      saved = {
        id: `bnr_${crypto.randomBytes(6).toString("hex")}`,
        name,
        text,
        ctaLabel: input.ctaLabel?.trim() || "",
        ctaUrl: input.ctaUrl?.trim() || "",
        bgColor: input.bgColor || "#0d5c3a",
        textColor: input.textColor || "#ffffff",
        isActive: input.isActive ?? true,
        scheduleStart: input.scheduleStart?.trim() || undefined,
        scheduleEnd: input.scheduleEnd?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      m.banners.unshift(saved);
    }
  });
  return { banner: saved, state };
}

export async function deleteMarketingBanner(
  vendorId: string,
  bannerId: string
): Promise<VendorMarketingState> {
  return mutateVendorMarketingState(vendorId, (m) => {
    m.banners = m.banners.filter((b) => b.id !== bannerId);
  });
}

export async function upsertMarketingPopup(
  vendorId: string,
  input: Partial<MarketingPopupItem> & { name: string; headline: string }
): Promise<{ popup: MarketingPopupItem; state: VendorMarketingState }> {
  const name = input.name?.trim();
  const headline = input.headline?.trim();
  if (!name || !headline) {
    throw Object.assign(new Error("Popup campaign name and headline are required."), { status: 400 });
  }
  let saved!: MarketingPopupItem;
  const state = await mutateVendorMarketingState(vendorId, (m) => {
    const existing = input.id ? m.popups.find((p) => p.id === input.id) : undefined;
    if (existing) {
      existing.name = name;
      existing.badgeText = input.badgeText?.trim() || "";
      existing.headline = headline;
      existing.subtitle = input.subtitle?.trim() || "";
      existing.ctaLabel = input.ctaLabel?.trim() || "Unlock Offer →";
      existing.buttonColor = input.buttonColor || existing.buttonColor || "#0d5c3a";
      existing.imageUrl = input.imageUrl?.trim() || "";
      existing.layout = input.layout || existing.layout || "IMAGE_TOP";
      existing.discountCode = input.discountCode?.trim() || "";
      existing.delaySeconds = Math.max(0, Number(input.delaySeconds ?? existing.delaySeconds ?? 3));
      existing.collectWhatsApp = input.collectWhatsApp ?? existing.collectWhatsApp ?? true;
      if (typeof input.isActive === "boolean") existing.isActive = input.isActive;
      existing.scheduleStart = input.scheduleStart?.trim() || undefined;
      existing.scheduleEnd = input.scheduleEnd?.trim() || undefined;
      saved = existing;
    } else {
      saved = {
        id: `pop_${crypto.randomBytes(6).toString("hex")}`,
        name,
        badgeText: input.badgeText?.trim() || "Special Offer",
        headline,
        subtitle: input.subtitle?.trim() || "",
        ctaLabel: input.ctaLabel?.trim() || "Unlock Offer →",
        buttonColor: input.buttonColor || "#0d5c3a",
        imageUrl: input.imageUrl?.trim() || "",
        layout: input.layout || "IMAGE_TOP",
        discountCode: input.discountCode?.trim() || "",
        delaySeconds: Math.max(0, Number(input.delaySeconds ?? 3)),
        collectWhatsApp: input.collectWhatsApp ?? true,
        isActive: input.isActive ?? true,
        scheduleStart: input.scheduleStart?.trim() || undefined,
        scheduleEnd: input.scheduleEnd?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      m.popups.unshift(saved);
    }
  });
  return { popup: saved, state };
}

export async function deleteMarketingPopup(
  vendorId: string,
  popupId: string
): Promise<VendorMarketingState> {
  return mutateVendorMarketingState(vendorId, (m) => {
    m.popups = m.popups.filter((p) => p.id !== popupId);
  });
}

export async function toggleMarketingItemActive(
  vendorId: string,
  kind: "banners" | "popups" | "upsells" | "combos" | "quantityDiscounts" | "forms",
  id: string,
  active?: boolean
): Promise<VendorMarketingState> {
  return mutateVendorMarketingState(vendorId, (m) => {
    if (kind === "banners") {
      const item = m.banners.find((b) => b.id === id);
      if (item) item.isActive = active !== undefined ? active : !item.isActive;
    } else if (kind === "popups") {
      const item = m.popups.find((p) => p.id === id);
      if (item) item.isActive = active !== undefined ? active : !item.isActive;
    } else if (kind === "upsells") {
      const item = m.upsells.find((u) => u.id === id);
      if (item) item.active = active !== undefined ? active : !item.active;
    } else if (kind === "combos") {
      const item = m.combos.find((c) => c.id === id);
      if (item) item.active = active !== undefined ? active : !item.active;
    } else if (kind === "quantityDiscounts") {
      const item = m.quantityDiscounts.find((q) => q.id === id);
      if (item) item.active = active !== undefined ? active : !item.active;
    } else if (kind === "forms") {
      const item = m.forms.find((f) => f.id === id);
      if (item) item.active = active !== undefined ? active : !item.active;
    }
  });
}

/* -------------------------------------------------------------------------- */
/* WooCommerce-Style Hierarchical Vendor Categories (Parent & Child Tree)     */
/* -------------------------------------------------------------------------- */

export async function getVendorCategories(vendorId: string): Promise<VendorCategoryItem[]> {
  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId },
    select: { storefrontConfig: true },
  });
  const cfg = vendor?.storefrontConfig;
  if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) return [];
  const ext = (cfg as Record<string, unknown>).__vendorExtendedState;
  if (!ext || typeof ext !== "object" || Array.isArray(ext)) return [];
  const cats = (ext as Record<string, unknown>).categories;
  return Array.isArray(cats) ? (cats as VendorCategoryItem[]) : [];
}

export async function upsertVendorCategory(
  vendorId: string,
  input: {
    id?: string;
    name: string;
    slug?: string;
    parentId?: string | null;
    description?: string;
  }
): Promise<{ category: VendorCategoryItem; categories: VendorCategoryItem[] }> {
  const name = input.name?.trim();
  if (!name) {
    throw Object.assign(new Error("Category name is required."), { status: 400 });
  }
  const cleanSlug =
    (input.slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || `cat-${crypto.randomBytes(2).toString("hex")}`;

  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId },
    select: { storefrontConfig: true },
  });
  const existingCfg =
    vendor?.storefrontConfig &&
    typeof vendor.storefrontConfig === "object" &&
    !Array.isArray(vendor.storefrontConfig)
      ? { ...(vendor.storefrontConfig as Record<string, unknown>) }
      : {};
  const existingExt =
    existingCfg.__vendorExtendedState &&
    typeof existingCfg.__vendorExtendedState === "object" &&
    !Array.isArray(existingCfg.__vendorExtendedState)
      ? { ...(existingCfg.__vendorExtendedState as Record<string, unknown>) }
      : {};

  const categories: VendorCategoryItem[] = Array.isArray(existingExt.categories)
    ? [...(existingExt.categories as VendorCategoryItem[])]
    : [];

  let saved!: VendorCategoryItem;
  const existing = input.id ? categories.find((c) => c.id === input.id) : undefined;
  const safeParentId =
    input.parentId && input.parentId !== input.id && categories.some((c) => c.id === input.parentId)
      ? input.parentId
      : null;

  if (existing) {
    existing.name = name;
    existing.slug = cleanSlug;
    existing.parentId = safeParentId;
    existing.description = input.description?.trim() || "";
    saved = existing;
  } else {
    const uniqueSlug = categories.some((c) => c.slug === cleanSlug)
      ? `${cleanSlug}-${crypto.randomBytes(2).toString("hex")}`
      : cleanSlug;
    saved = {
      id: `cat_${crypto.randomBytes(6).toString("hex")}`,
      name,
      slug: uniqueSlug,
      parentId: safeParentId,
      description: input.description?.trim() || "",
      createdAt: new Date().toISOString(),
    };
    categories.push(saved);
  }

  existingExt.categories = categories;
  existingCfg.__vendorExtendedState = existingExt;
  await prisma.vendor.update({
    where: { id: vendorId },
    data: {
      storefrontConfig: existingCfg as unknown as Parameters<
        typeof prisma.vendor.update
      >[0]["data"]["storefrontConfig"],
    },
  });

  return { category: saved, categories };
}

export async function deleteVendorCategory(
  vendorId: string,
  categoryId: string
): Promise<VendorCategoryItem[]> {
  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId },
    select: { storefrontConfig: true },
  });
  const existingCfg =
    vendor?.storefrontConfig &&
    typeof vendor.storefrontConfig === "object" &&
    !Array.isArray(vendor.storefrontConfig)
      ? { ...(vendor.storefrontConfig as Record<string, unknown>) }
      : {};
  const existingExt =
    existingCfg.__vendorExtendedState &&
    typeof existingCfg.__vendorExtendedState === "object" &&
    !Array.isArray(existingCfg.__vendorExtendedState)
      ? { ...(existingCfg.__vendorExtendedState as Record<string, unknown>) }
      : {};

  const prevCats: VendorCategoryItem[] = Array.isArray(existingExt.categories)
    ? (existingExt.categories as VendorCategoryItem[])
    : [];
  const nextCats = prevCats
    .filter((c) => c.id !== categoryId)
    .map((c) => (c.parentId === categoryId ? { ...c, parentId: null } : c));

  existingExt.categories = nextCats;
  existingCfg.__vendorExtendedState = existingExt;
  await prisma.vendor.update({
    where: { id: vendorId },
    data: {
      storefrontConfig: existingCfg as unknown as Parameters<
        typeof prisma.vendor.update
      >[0]["data"]["storefrontConfig"],
    },
  });

  return nextCats;
}

export async function saveUpsellOffer(
  vendorId: string,
  input: {
    id?: string;
    title: string;
    badgeText?: string;
    triggerProductSkus?: string[];
    upsellProductSku: string;
    offerDiscountPercent?: number;
    active?: boolean;
  }
): Promise<{ upsell: UpsellOfferItem; state: VendorMarketingState }> {
  const title = input.title?.trim();
  const upsellProductSku = input.upsellProductSku?.trim();
  if (!title || !upsellProductSku) {
    throw Object.assign(new Error("Upsell title and upsell product are required."), { status: 400 });
  }
  const offerDiscountPercent = Math.min(80, Math.max(0, Number(input.offerDiscountPercent) || 0));
  let saved!: UpsellOfferItem;
  const state = await mutateVendorMarketingState(vendorId, (m) => {
    const existing = input.id ? m.upsells.find((u) => u.id === input.id) : undefined;
    if (existing) {
      existing.title = title;
      existing.badgeText = input.badgeText?.trim() || "Special Add-On";
      existing.triggerProductSkus = (input.triggerProductSkus || []).filter(Boolean);
      existing.upsellProductSku = upsellProductSku;
      existing.offerDiscountPercent = offerDiscountPercent;
      if (typeof input.active === "boolean") existing.active = input.active;
      saved = existing;
    } else {
      saved = {
        id: `ups_${crypto.randomBytes(6).toString("hex")}`,
        title,
        badgeText: input.badgeText?.trim() || "One-Time Add-On",
        triggerProductSkus: (input.triggerProductSkus || []).filter(Boolean),
        upsellProductSku,
        offerDiscountPercent,
        active: input.active ?? true,
        createdAt: new Date().toISOString(),
      };
      m.upsells.unshift(saved);
    }
  });
  return { upsell: saved, state };
}

export async function deleteUpsellOffer(
  vendorId: string,
  id: string
): Promise<VendorMarketingState> {
  return mutateVendorMarketingState(vendorId, (m) => {
    m.upsells = m.upsells.filter((u) => u.id !== id);
  });
}

export async function saveProductCombo(
  vendorId: string,
  input: {
    id?: string;
    title: string;
    description?: string;
    productSkus: string[];
    discountPercent: number;
    active?: boolean;
  }
): Promise<{ combo: ProductComboItem; state: VendorMarketingState }> {
  const title = input.title?.trim();
  const productSkus = Array.from(new Set((input.productSkus || []).map((s) => s.trim()).filter(Boolean)));
  if (!title || productSkus.length < 2) {
    throw Object.assign(new Error("Combo title and at least 2 products are required."), { status: 400 });
  }
  const discountPercent = Math.min(70, Math.max(1, Number(input.discountPercent) || 10));
  let saved!: ProductComboItem;
  const state = await mutateVendorMarketingState(vendorId, (m) => {
    const existing = input.id ? m.combos.find((c) => c.id === input.id) : undefined;
    if (existing) {
      existing.title = title;
      existing.description = input.description?.trim() || "";
      existing.productSkus = productSkus;
      existing.discountPercent = discountPercent;
      if (typeof input.active === "boolean") existing.active = input.active;
      saved = existing;
    } else {
      saved = {
        id: `cmb_${crypto.randomBytes(6).toString("hex")}`,
        title,
        description: input.description?.trim() || `Bundle & save ${discountPercent}%`,
        productSkus,
        discountPercent,
        active: input.active ?? true,
        createdAt: new Date().toISOString(),
      };
      m.combos.unshift(saved);
    }
  });
  return { combo: saved, state };
}

export async function deleteProductCombo(
  vendorId: string,
  id: string
): Promise<VendorMarketingState> {
  return mutateVendorMarketingState(vendorId, (m) => {
    m.combos = m.combos.filter((c) => c.id !== id);
  });
}

export async function saveAutoQuantityDiscount(
  vendorId: string,
  input: {
    id?: string;
    name: string;
    minQuantity: number;
    discountPercent: number;
    category?: string;
    active?: boolean;
  }
): Promise<{ rule: AutoQuantityDiscountItem; state: VendorMarketingState }> {
  const name = input.name?.trim();
  const minQuantity = Math.max(2, Number(input.minQuantity) || 2);
  const discountPercent = Math.min(70, Math.max(1, Number(input.discountPercent) || 5));
  if (!name) {
    throw Object.assign(new Error("Discount rule name is required."), { status: 400 });
  }
  let saved!: AutoQuantityDiscountItem;
  const state = await mutateVendorMarketingState(vendorId, (m) => {
    const existing = input.id ? m.quantityDiscounts.find((q) => q.id === input.id) : undefined;
    if (existing) {
      existing.name = name;
      existing.minQuantity = minQuantity;
      existing.discountPercent = discountPercent;
      existing.category = input.category?.trim() || undefined;
      if (typeof input.active === "boolean") existing.active = input.active;
      saved = existing;
    } else {
      saved = {
        id: `qty_${crypto.randomBytes(6).toString("hex")}`,
        name,
        minQuantity,
        discountPercent,
        category: input.category?.trim() || undefined,
        active: input.active ?? true,
        createdAt: new Date().toISOString(),
      };
      m.quantityDiscounts.unshift(saved);
    }
  });
  return { rule: saved, state };
}

export async function deleteAutoQuantityDiscount(
  vendorId: string,
  id: string
): Promise<VendorMarketingState> {
  return mutateVendorMarketingState(vendorId, (m) => {
    m.quantityDiscounts = m.quantityDiscounts.filter((q) => q.id !== id);
  });
}
