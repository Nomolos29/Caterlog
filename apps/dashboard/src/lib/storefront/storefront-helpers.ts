import type { PlatformRole, VendorState } from "@/lib/types";
import type {
  FontPairingId,
  SectionHeadingStyleId,
  StorefrontActivePage,
  StorefrontConfig,
  StudioSectionId,
  SurfaceModeId,
} from "@/lib/storefront-presets";

export interface StorefrontViewProps {
  state: VendorState;
  activeWorkspace: PlatformRole;
  onStateChange: (nextState: VendorState) => void;
  onNavigateToPlans?: () => void;
}

export type StudioTab = "sections" | "presets" | "theme" | "domain-policies";
export type ViewportMode = "desktop" | "tablet" | "mobile";
export type MobileStudioPane = "editor" | "preview";
export type SyncState = "synced" | "syncing" | "saved";

export interface VendorCategoryOption {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  description?: string;
}

export interface SectionTreeItem {
  id: StudioSectionId;
  title: string;
  badge: string;
  visibilityKey?: keyof StorefrontConfig["visibility"];
  fullWebsiteOnly?: boolean;
  pages: StorefrontActivePage[];
}

export const ACCENT_COLOR_SWATCHES = [
  { label: "Obsidian", hex: "#111827" },
  { label: "Botanical Sage", hex: "#4D6B53" },
  { label: "Saddle Leather", hex: "#B87D5B" },
  { label: "Couture Wine", hex: "#5B2333" },
  { label: "Indigo Lab", hex: "#4F46E5" },
  { label: "Street Slate", hex: "#5F7A7B" },
  { label: "Luxury Amber", hex: "#D97706" },
  { label: "Terracotta", hex: "#7C523E" },
] as const;

export const PAGE_DISPLAY_NAME: Record<StorefrontActivePage, string> = {
  home: "Home Page",
  shop: "Shop / Catalog Page",
  collections: "Lookbook & Collections",
  about: "Our Story & About",
  checkout: "Checkout Page",
  track: "Order Tracker",
  book: "Booking & Scheduling",
};

export const FULL_WEBSITE_PAGES: ReadonlyArray<{ id: StorefrontActivePage; label: string }> = [
  { id: "home", label: "Home" },
  { id: "shop", label: "Shop" },
  { id: "collections", label: "Lookbook" },
  { id: "about", label: "Story" },
  { id: "book", label: "Book" },
  { id: "checkout", label: "Checkout" },
  { id: "track", label: "Tracker" },
];

export const STOREFRONT_ONLY_PAGES: ReadonlyArray<{ id: StorefrontActivePage; label: string }> = [
  { id: "shop", label: "Catalog" },
  { id: "book", label: "Book" },
  { id: "checkout", label: "Checkout" },
  { id: "track", label: "Tracker" },
];

export const STUDIO_TABS: ReadonlyArray<{ id: StudioTab; label: string }> = [
  { id: "sections", label: "🧩 Sections" },
  { id: "presets", label: "🎨 Presets" },
  { id: "theme", label: "✨ Theme" },
  { id: "domain-policies", label: "🌐 Domain" },
];

export const VIEWPORT_OPTIONS: ReadonlyArray<{
  id: ViewportMode;
  icon: string;
  label: string;
}> = [
  { id: "desktop", icon: "💻", label: "Desktop" },
  { id: "tablet", icon: "📟", label: "Tablet" },
  { id: "mobile", icon: "📱", label: "Mobile" },
];

export const FONT_PAIRING_OPTIONS: ReadonlyArray<{
  id: FontPairingId;
  label: string;
  sub: string;
}> = [
  { id: "editorial-serif", label: "Editorial Serif", sub: "Playfair / Georgia" },
  { id: "modern-sans", label: "Modern Clean Sans", sub: "Inter / Geometric" },
  { id: "street-geometric", label: "Street Uppercase", sub: "Bold Display" },
  { id: "luxury-warm", label: "Warm Botanical", sub: "Soft Humanist" },
];

export const SURFACE_MODE_OPTIONS: ReadonlyArray<{
  id: SurfaceModeId;
  label: string;
  sub: string;
}> = [
  { id: "light", label: "Crisp White", sub: "#FFFFFF Studio" },
  { id: "warm-cream", label: "Warm Alabaster", sub: "#FAF8F5 Cream" },
  { id: "soft-sage", label: "Botanical Sage", sub: "#F8FAF8 Mist" },
  { id: "dark-luxury", label: "Obsidian Dark", sub: "#111215 Luxury" },
];

export const HEADING_STYLE_OPTIONS: ReadonlyArray<{
  id: SectionHeadingStyleId;
  label: string;
  sub: string;
}> = [
  { id: "clean-centered", label: "Clean Centered", sub: "Classic minimal" },
  { id: "flanking-lines", label: "Flanking Lines", sub: "─── TITLE ───" },
  { id: "framed-box", label: "Framed Box", sub: "[ BEST SELLERS ]" },
  { id: "left-with-link", label: "Left + Action Link", sub: "Title + View All →" },
];

export function buildSectionTree(
  draftConfig: StorefrontConfig,
  effectiveMode: StorefrontConfig["mode"]
): SectionTreeItem[] {
  return [
    {
      id: "header",
      title: "Navigation Header",
      badge: draftConfig.headerVariant,
      pages: ["home", "shop", "collections", "about", "checkout", "track"],
    },
    ...(effectiveMode === "FULL_WEBSITE"
      ? [
          {
            id: "hero" as StudioSectionId,
            title: "Brand Hero Header",
            badge: draftConfig.heroVariant,
            pages: ["home"] as StorefrontActivePage[],
          },
        ]
      : []),
    {
      id: "shop-banner",
      title: "Shop / Catalog Banner",
      badge: draftConfig.shopBannerVariant,
      pages: ["shop"],
    },
    {
      id: "catalog",
      title: "Product Grid & Sidebar Filters",
      badge: draftConfig.productCardVariant,
      pages: ["shop", "collections"],
    },
    {
      id: "trust-strip",
      title: "Trust & Value Strip",
      badge: draftConfig.trustStripVariant,
      visibilityKey: "showTrustStrip",
      pages: ["home", "shop", "about"],
    },
    ...(effectiveMode === "FULL_WEBSITE"
      ? [
          {
            id: "category-bento" as StudioSectionId,
            title: "Lookbook & Category Mosaic",
            badge: draftConfig.categoryBentoVariant,
            visibilityKey: "showCategoryBento" as const,
            fullWebsiteOnly: true,
            pages: ["home", "collections"] as StorefrontActivePage[],
          },
          {
            id: "featured-products" as StudioSectionId,
            title: "Featured Products (Home Collection)",
            badge: `${draftConfig.gridColumns} cols`,
            visibilityKey: "showFeaturedCarousel" as const,
            fullWebsiteOnly: true,
            pages: ["home"] as StorefrontActivePage[],
          },
          {
            id: "promo-deal" as StudioSectionId,
            title: "Flash Deal & Countdown",
            badge: draftConfig.promoDealVariant,
            visibilityKey: "showPromoDeal" as const,
            fullWebsiteOnly: true,
            pages: ["home"] as StorefrontActivePage[],
          },
          {
            id: "brand-story" as StudioSectionId,
            title: "Brand Story & Stats",
            badge: "split-story",
            visibilityKey: "showBrandStory" as const,
            fullWebsiteOnly: true,
            pages: ["home", "about"] as StorefrontActivePage[],
          },
          {
            id: "testimonials" as StudioSectionId,
            title: "Reviews & Press Quotes",
            badge: draftConfig.testimonialsVariant,
            visibilityKey: "showTestimonials" as const,
            fullWebsiteOnly: true,
            pages: ["home", "about"] as StorefrontActivePage[],
          },
          {
            id: "partner-logos" as StudioSectionId,
            title: "Partner & Trust Logos",
            badge: "strip",
            visibilityKey: "showPartnerLogos" as const,
            fullWebsiteOnly: true,
            pages: ["home"] as StorefrontActivePage[],
          },
          {
            id: "services-grid" as StudioSectionId,
            title: "Bookable Services Grid",
            badge: draftConfig.servicesShowcaseVariant ?? "grid-8-cards",
            visibilityKey: "showServicesGrid" as const,
            fullWebsiteOnly: true,
            pages: ["home"] as StorefrontActivePage[],
          },
          {
            id: "how-it-works" as StudioSectionId,
            title: "How It Works (4-Step)",
            badge: "4-steps",
            visibilityKey: "showHowItWorks" as const,
            fullWebsiteOnly: true,
            pages: ["home"] as StorefrontActivePage[],
          },
          {
            id: "why-choose-us" as StudioSectionId,
            title: "Why Choose Us Banner",
            badge: draftConfig.whyChooseUsVariant ?? "teal-4-cards",
            visibilityKey: "showWhyChooseUs" as const,
            fullWebsiteOnly: true,
            pages: ["home"] as StorefrontActivePage[],
          },
          {
            id: "team-specialists" as StudioSectionId,
            title: "Specialists & Team",
            badge: draftConfig.teamSpecialistsVariant ?? "4-col-bookable-cards",
            visibilityKey: "showTeamSpecialists" as const,
            fullWebsiteOnly: true,
            pages: ["home"] as StorefrontActivePage[],
          },
          {
            id: "pricing-packages" as StudioSectionId,
            title: "Service Plans & Pricing",
            badge: "3-tier",
            visibilityKey: "showPricingPackages" as const,
            fullWebsiteOnly: true,
            pages: ["home"] as StorefrontActivePage[],
          },
          {
            id: "blog-updates" as StudioSectionId,
            title: "Tips & Editorial Updates",
            badge: "3-col",
            visibilityKey: "showBlogUpdates" as const,
            fullWebsiteOnly: true,
            pages: ["home"] as StorefrontActivePage[],
          },
        ]
      : []),
    {
      id: "newsletter",
      title: "Instagram & Newsletter",
      badge: draftConfig.socialNewsletterVariant,
      visibilityKey: "showSocialNewsletter",
      pages: ["home", "shop"],
    },
    {
      id: "footer",
      title: "Website Footer",
      badge: draftConfig.footerVariant,
      pages: ["home", "shop", "collections", "about", "checkout", "track"],
    },
  ];
}

export function getDefaultSectionForPage(
  page: StorefrontActivePage,
  effectiveMode: StorefrontConfig["mode"]
): StudioSectionId {
  const defaultSectionByPage: Record<StorefrontActivePage, StudioSectionId> = {
    home: effectiveMode === "FULL_WEBSITE" ? "hero" : "shop-banner",
    shop: "shop-banner",
    collections: "category-bento",
    about: "brand-story",
    checkout: "header",
    track: "header",
    book: "header",
  };
  return defaultSectionByPage[page] ?? "header";
}
