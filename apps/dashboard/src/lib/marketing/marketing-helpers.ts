import type { api } from "@/lib/api";
import type {
  DiscountItem,
  PlatformRole,
  ProductItem,
  VendorProfile,
} from "@/lib/types";

export type MarketingTab =
  | "funnels"
  | "forms"
  | "bar-popup"
  | "newsletter"
  | "abandoned"
  | "campaigns"
  | "segments";

export type MarketingOverviewData = Awaited<
  ReturnType<typeof api.getMarketingOverview>
>;

export type MarketingToggleKind =
  | "banners"
  | "popups"
  | "upsells"
  | "combos"
  | "quantity-discounts"
  | "forms";

export type LeadSubmissionStatus =
  | "NEW"
  | "CONTACTED"
  | "QUALIFIED"
  | "CONVERTED"
  | "ARCHIVED";

export type PopupLayout = "IMAGE_TOP" | "IMAGE_LEFT" | "TEXT_ONLY";

export interface DynamicFieldDraft {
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

export interface MarketingViewProps {
  vendor: VendorProfile;
  products: ProductItem[];
  discounts: DiscountItem[];
  activeWorkspace?: PlatformRole;
}

export const DEFAULT_FORM_AUTO_REPLY =
  "Thank you! We received your request and will message you on WhatsApp shortly.";

export const DEFAULT_FORM_FIELDS: DynamicFieldDraft[] = [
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
];

export const FORM_TEMPLATES: Record<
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

export function normalizeLeadFormFields(fields: DynamicFieldDraft[]) {
  return fields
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
}

export function exportMarketingCsv(
  filename: string,
  headers: string[],
  rows: string[][],
) {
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
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read file."));
    reader.readAsDataURL(file);
  });
}

export function sanitizeMarketingOverview(
  raw: MarketingOverviewData,
): MarketingOverviewData {
  const marketing = raw?.marketing;
  return {
    marketing: {
      subscribers: Array.isArray(marketing?.subscribers)
        ? marketing.subscribers
        : [],
      forms: Array.isArray(marketing?.forms) ? marketing.forms : [],
      submissions: Array.isArray(marketing?.submissions)
        ? marketing.submissions
        : [],
      announcementBar: marketing?.announcementBar ?? {
        enabled: false,
        text: "",
        bgColor: "#0d5c3a",
        textColor: "#ffffff",
      },
      welcomePopup: marketing?.welcomePopup ?? {
        enabled: false,
        headline: "",
        subtitle: "",
        delaySeconds: 4,
        collectWhatsApp: true,
      },
      banners: Array.isArray(marketing?.banners) ? marketing.banners : [],
      popups: Array.isArray(marketing?.popups) ? marketing.popups : [],
      upsells: Array.isArray(marketing?.upsells) ? marketing.upsells : [],
      combos: Array.isArray(marketing?.combos) ? marketing.combos : [],
      quantityDiscounts: Array.isArray(marketing?.quantityDiscounts)
        ? marketing.quantityDiscounts
        : [],
      campaigns: Array.isArray(marketing?.campaigns) ? marketing.campaigns : [],
      broadcasts: Array.isArray(marketing?.broadcasts)
        ? marketing.broadcasts
        : [],
    },
    abandonedOrders: Array.isArray(raw?.abandonedOrders)
      ? raw.abandonedOrders
      : [],
    segments: {
      repeatBuyers: Array.isArray(raw?.segments?.repeatBuyers)
        ? raw.segments.repeatBuyers
        : [],
      highSpenders: Array.isArray(raw?.segments?.highSpenders)
        ? raw.segments.highSpenders
        : [],
      inactive30d: Array.isArray(raw?.segments?.inactive30d)
        ? raw.segments.inactive30d
        : [],
      newsletterOnly: Array.isArray(raw?.segments?.newsletterOnly)
        ? raw.segments.newsletterOnly
        : [],
    },
  };
}
