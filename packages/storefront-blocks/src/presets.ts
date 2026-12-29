import type React from "react";

export type StorefrontMode = "STOREFRONT_ONLY" | "FULL_WEBSITE";

export type FontPairingId =
  | "editorial-serif"   // Playfair / Georgia + clean sans (Jenahara, Bagkin, Luxora)
  | "modern-sans"       // Inter / Geist clean geometric (Guza, Minim, Ugmonk, Stuffsus)
  | "street-geometric"  // Bold condensed uppercase / geometric (Kylie, Constructor, Drexel)
  | "luxury-warm";      // Soft editorial display + humanist sans (Glowing, Funio, Nyture)

export type SurfaceModeId =
  | "light"             // Crisp white & studio light gray (#FFFFFF / #F6F6F6)
  | "warm-cream"        // Soft alabaster & sand tones (#FAF8F5 / #F3EFEA)
  | "soft-sage"         // Botanical off-white & sage tint (#F7F9F7 / #EBF1EC)
  | "dark-luxury";      // High-contrast obsidian & charcoal (#121316 / #1C1E22)

export type BorderRadiusToken =
  | "sharp"             // 0px — Drexel, Kylie, SA, Nyture
  | "soft"              // 8px — Guza, Glowing, Bagkin
  | "rounded"           // 16px — Constructor, Jenahara
  | "pill";             // 24px — Stuffsus

export type CardToneToken =
  | "studio-gray"       // #F5F5F7 neutral studio backdrop
  | "pure-white"        // #FFFFFF with subtle border/shadow
  | "pastel-tint"       // Cycling soft pastel tints (Constructor Shoppage-03 & Kylie Storefront-04)
  | "warm-sand";        // #F4EFEA warm editorial backdrop

export interface StorefrontThemeTokens {
  fontPairing: FontPairingId;
  surfaceMode: SurfaceModeId;
  accentColor: string;
  secondaryAccentColor: string;
  borderRadius: BorderRadiusToken;
  cardTone: CardToneToken;
}

export type HeaderVariantId =
  | "minimal-inline"      // Guza, Minim, Ugmonk: Logo left, nav center, icons right
  | "centered-editorial"  // Drexel, Glowing, Funio: Nav left, centered logo, icons right + top bar
  | "stacked-boutique"    // SA (Storefront-01): Search left, framed logo center, cart right; nav row below
  | "bordered-editorial"  // Jenahara (Storefront-05): Full-width hairlines dividing Menu | Search | Nav | Cart
  | "service-cta-bar";    // Anti & MediCare+: Logo left, nav center, hotline + Book Appointment CTA right

export type ShopBannerVariantId =
  | "overlap-typographic" // Stuffsus (Shoppage-01): Giant "Shop" over photo + docked floating search bar
  | "curved-arch"         // Constructor (Shoppage-03): Curved arch hero + straddling white pill button
  | "split-breadcrumb"    // Guza (Storefront-06): Warm banner with title/breadcrumb left & product row right
  | "minimal-rack"        // Ugmonk (Storefront-07): Full-bleed studio photography + bottom-left link
  | "promo-box";          // Drexel (Shoppage-02): Clean header + muted promo box at top of catalog

export type HeroVariantId =
  | "split-studio"             // Nyture, Glowing, Luxora: 50/50 split with promo price/tag, title, CTA & model photo
  | "magazine-layered"         // Jenahara (Storefront-05): Giant brand title behind cutout portrait + ribbon curve
  | "product-spotlight"        // Homepage-01 (Palo Santo) & Minim: Watermark 01/02, dual CTAs, specs & stat bubbles
  | "editorial-center-overlay" // Bagkin & Kylie: Full-bleed dark/street-style image with centered headline & CTA
  | "dark-luxury"              // Illuminate & Funio: Charcoal/taupe dark hero transitioning to light body
  | "script-overlap"           // Orgamic (Storefront-13): Script accent word overlapping uppercase display headline
  | "botanical-full-bleed"     // Glowing Skincare A: Sage-olive full-bleed hero with focal product, subtle link & carousel dots
  | "clinical-care-split"      // Dental & Anti Telehealth: Headline, dual CTAs, 3 inline KPI stats & floating-badge portrait
  | "medicare-portrait-stats"; // MediCare+: Trust avatar stack, two-tone headline, circular backdrop portrait & 4-col stats strip

export type ProductCardVariantId =
  | "dual-action-rounded"       // Stuffsus (Shoppage-01): Category pill, stars, price, [Add to Bag] + [Buy Now] buttons
  | "pastel-floating-cart"      // Constructor (Shoppage-03): Pastel background + floating circular white cart button
  | "lookbook-gradient-overlay" // Jenahara (Storefront-05): Tall portrait with bottom gradient overlay holding title/price/cart
  | "minimal-swatch-studio"     // Guza, Ugmonk, Bagkin: Clean studio frame, title, price & interactive color swatches
  | "boutique-badged";          // Drexel, Funio, Glowing: Corner badges (HOT/SALE/-20%), stars, compare-at & full-width/underline CTA

export type CategoryBentoVariantId =
  | "4-tile-left-tall"        // Bagkin (Storefront-02): 1 tall left + 1 wide top-right + 2 square bottom-right
  | "4-tile-right-tall"       // Nyture (Storefront-08) & Illuminate: Left stack + 1 tall right lookbook hero tile
  | "6-tile-editorial-mosaic" // Kylie (Storefront-04): 2 stacked pastel left + 1 big square right + 3 bottom tiles
  | "2-col-split-banners"     // Funio, Glowing, Orgamic: 2 side-by-side landscape collection cards
  | "thumbnail-strip"         // Funio Top Categories & Storefront-10: 3-to-5 clean category thumbnail cards
  | "lifestyle-4col-strip";   // Glowing Skincare A: Centered editorial heading + 4 tall lifestyle category cards

export type FilterLayoutVariantId =
  | "sidebar-full"           // Stuffsus, Drexel, Constructor: Left sidebar with Categories, Price, Colors & Sizes
  | "horizontal-popover-bar" // Guza (Storefront-06): Top filter dropdown pills + Sort + 2/3/4 column density toggle
  | "centered-category-tabs";// SA, Ugmonk, Funio: Centered pill or underline category tabs above grid

export type SectionHeadingStyleId =
  | "clean-centered" // Minim, Glowing, Bagkin
  | "flanking-lines" // Nyture (Storefront-08): ─── OUR MUST HAVE ───
  | "framed-box"     // Orgamic (Storefront-13): [ BEST SELLERS ]
  | "left-with-link";// Illuminate & Stuffsus: Left bold heading + right "Explore all →"

export type TrustStripVariantId =
  | "4-col-horizontal-icons" // Luxora & Glowing: 4 horizontal icon + title + subtitle items
  | "3-col-feature-cards"    // Homepage-01 ("Why Choose Us?") & Orgamic: 3 centered icon feature columns
  | "authentic-stamp-strip"  // Kylie & Homepage-01: Authentic / Verified stamp & partner badges row
  | "3-col-clinic-cards"     // Dental Clinic: 3 rounded light cards with dark icon badge & soft pill CTA
  | "none";

export type PromoDealVariantId =
  | "countdown-banner"         // Bagkin (Storefront-02): Deal of the day with Days : Hours : Mins : Sec glass boxes
  | "split-story-stats"        // Homepage-01 ("About Us"): Split brand story with floating stat badge (5000+ Customers)
  | "collection-split-banner"  // Glowing Skincare A: Full-width light split "Discover Our Autumn Skincare" + flat-lay visual
  | "clinical-highlight-strip" // Dental Clinic: Tinted clinical highlight banner with text left, visual center, dark CTA right
  | "none";

export type TestimonialsVariantId =
  | "single-pull-quote" // Luxora (Websitelinkmockup): 5-star centered editorial pull quote
  | "numbered-3col"     // Minim (Storefront-03): Numbered 1, 2, 3 three-column testimonial cards
  | "press-quote-grid"  // Glowing (Storefront-12 "As seen in"): Brand/press headers with quotes underneath
  | "none";

export type SocialNewsletterVariantId =
  | "dark-rounded-card"            // Stuffsus (Shoppage-01): Dark rounded banner "Ready to Get Our New Stuff?"
  | "instagram-strip-plus-minimal" // Bagkin (Storefront-02): 6-tile edge-to-edge Instagram strip + minimal input
  | "inline-fomo-bar"              // Kylie (Storefront-04): Horizontal "Fear of missing out" bar
  | "service-cta-banner"           // Anti Telehealth: Full-width accent closing CTA banner + portrait cutout
  | "inline-consultation-form";    // MediCare+: Split "Book a Free Consultation" inline quick form + specialist portrait

export type ServicesShowcaseVariantId =
  | "grid-8-cards"    // Anti Telehealth: 4x2 icon service cards + Explore All Services CTA
  | "bento-4-plus-2"; // MediCare+: 4 cards top row + 2 wide cards bottom row

export type WhyChooseUsVariantId =
  | "teal-4-cards"     // Anti Telehealth: Dark accent banner with 4 white highlight cards
  | "dark-video-split";// MediCare+: Dark emerald split with video/photo left & checklist right

export type TeamSpecialistsVariantId =
  | "4-col-bookable-cards"  // Anti & MediCare+: 4 specialist portrait cards with rating & Book Now CTA
  | "split-clinic-spotlight";// Dental Clinic: Left portrait, center bio & CTA, right large specialist photo

export type FooterVariantId =
  | "clean-4col"          // Guza, Drexel, Bagkin: 4-column links + payment icons
  | "dark-instagram-grid" // SA (Storefront-01) & Illuminate: Dark charcoal footer with 6-tile Instagram grid
  | "minimal-single-row"; // Minim (Storefront-03): Single compact row with logo, newsletter & payment icons

export interface StorefrontCopyConfig {
  announcementText: string;
  heroSubtitle: string;
  heroTitle: string;
  heroScriptAccent?: string;
  heroDescription: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroImageUrl?: string;
  heroPromoPrice?: string;
  heroComparePrice?: string;
  dealHeadline: string;
  dealSubcopy: string;
  dealDiscountLabel: string;
  storyHeadline: string;
  storyDescription: string;
  storyStatNumber: string;
  storyStatLabel: string;
  storyImageUrl?: string;
  shopBannerTitle?: string;
  shopBannerSubtitle?: string;
  shopBannerImageUrl?: string;
  lookbookHeadline?: string;
  lookbookSubtitle?: string;
  newsletterHeadline: string;
  newsletterSubcopy: string;
}

export interface StorefrontSectionVisibility {
  showAnnouncementBar: boolean;
  showTrustStrip: boolean;
  showCategoryBento: boolean;
  showFeaturedCarousel: boolean;
  showPromoDeal: boolean;
  showBrandStory: boolean;
  showTestimonials: boolean;
  showSocialNewsletter: boolean;
  showPartnerLogos?: boolean;
  showServicesGrid?: boolean;
  showHowItWorks?: boolean;
  showWhyChooseUs?: boolean;
  showTeamSpecialists?: boolean;
  showPricingPackages?: boolean;
  showBlogUpdates?: boolean;
}

export interface StorefrontPoliciesAndPixels {
  metaPixelId?: string;
  tiktokPixelId?: string;
  googleAnalyticsId?: string;
  returnPolicyText?: string;
  shippingSlaText?: string;
  pickupInstructionsText?: string;
  termsOfSaleText?: string;
}

export interface StorefrontConfig {
  presetId: string;
  mode: StorefrontMode;
  theme: StorefrontThemeTokens;
  headerVariant: HeaderVariantId;
  shopBannerVariant: ShopBannerVariantId;
  heroVariant: HeroVariantId;
  productCardVariant: ProductCardVariantId;
  categoryBentoVariant: CategoryBentoVariantId;
  filterLayoutVariant: FilterLayoutVariantId;
  sectionHeadingStyle: SectionHeadingStyleId;
  trustStripVariant: TrustStripVariantId;
  promoDealVariant: PromoDealVariantId;
  testimonialsVariant: TestimonialsVariantId;
  socialNewsletterVariant: SocialNewsletterVariantId;
  footerVariant: FooterVariantId;
  servicesShowcaseVariant?: ServicesShowcaseVariantId;
  whyChooseUsVariant?: WhyChooseUsVariantId;
  teamSpecialistsVariant?: TeamSpecialistsVariantId;
  gridColumns: 2 | 3 | 4;
  visibility: StorefrontSectionVisibility;
  copy: StorefrontCopyConfig;
  customDomain?: string;
  policiesAndPixels?: StorefrontPoliciesAndPixels;
}

export type StorefrontThemeCategoryId =
  | "beauty-skincare"
  | "clinics-services"
  | "fashion-lookbook"
  | "home-luxury"
  | "retail-catalog";

export const STOREFRONT_THEME_CATEGORIES: ReadonlyArray<{
  id: StorefrontThemeCategoryId | "ALL";
  label: string;
}> = [
  { id: "ALL", label: "All Themes" },
  { id: "clinics-services", label: "Clinics & Services" },
  { id: "beauty-skincare", label: "Beauty & Skincare" },
  { id: "fashion-lookbook", label: "Fashion & Lookbook" },
  { id: "home-luxury", label: "Home & Luxury" },
  { id: "retail-catalog", label: "Retail & Catalogs" },
];

export interface StorefrontPresetDefinition {
  id: string;
  name: string;
  tagline: string;
  mockupReference: string;
  recommendedTier: "STARTER_RESELLER" | "GROWTH_PRO";
  themeCategory?: StorefrontThemeCategoryId;
  categoryFocus: string;
  previewBadgeColor: string;
  config: StorefrontConfig;
}

export function resolvePresetThemeCategory(
  preset: StorefrontPresetDefinition
): StorefrontThemeCategoryId {
  if (preset.themeCategory) return preset.themeCategory;
  const hay = `${preset.id} ${preset.categoryFocus} ${preset.name}`.toLowerCase();
  if (
    hay.includes("clinic") ||
    hay.includes("dental") ||
    hay.includes("telehealth") ||
    hay.includes("health") ||
    hay.includes("medicare")
  ) {
    return "clinics-services";
  }
  if (
    hay.includes("skincare") ||
    hay.includes("beauty") ||
    hay.includes("cosmetic") ||
    hay.includes("botanical") ||
    hay.includes("organic")
  ) {
    return "beauty-skincare";
  }
  if (
    hay.includes("fashion") ||
    hay.includes("lookbook") ||
    hay.includes("street") ||
    hay.includes("couture") ||
    hay.includes("leather") ||
    hay.includes("boutique")
  ) {
    return "fashion-lookbook";
  }
  if (
    hay.includes("furniture") ||
    hay.includes("home") ||
    hay.includes("luxury") ||
    hay.includes("decor") ||
    hay.includes("scandi") ||
    hay.includes("desk")
  ) {
    return "home-luxury";
  }
  return "retail-catalog";
}

export function canUseFullWebsiteMode(roleOrPlan?: string): boolean {
  if (!roleOrPlan) return false;
  const normalized = roleOrPlan.trim().toUpperCase();
  // Drop-shippers/resellers are storefront-only.
  if (
    normalized === "RESELLER" ||
    normalized === "DROPSHIPPER" ||
    normalized === "DROP_SHIPPER" ||
    normalized === "FREE"
  ) {
    return false;
  }
  // Every other vendor can configure a full website.
  return (
    normalized === "STARTER" ||
    normalized === "SOLO" ||
    normalized === "BRAND" ||
    normalized === "VENDOR" ||
    normalized === "GROWTH" ||
    normalized === "PRO" ||
    normalized === "SCALE" ||
    normalized === "ENTERPRISE" ||
    normalized === "SUPPLIER" ||
    normalized === "CONCIERGE"
  );
}

export function isResellerStorefrontOnly(roleOrPlan?: string): boolean {
  const normalized = (roleOrPlan || "").trim().toUpperCase();
  return (
    normalized === "RESELLER" ||
    normalized === "DROPSHIPPER" ||
    normalized === "DROP_SHIPPER" ||
    normalized === "FREE"
  );
}

export function resolveRadiusClass(
  token: BorderRadiusToken,
  target: "card" | "button" | "badge" | "input" = "card"
): string {
  switch (token) {
    case "sharp":
      return "rounded-none";
    case "soft":
      return target === "card" ? "rounded-lg" : "rounded-md";
    case "rounded":
      return target === "card" ? "rounded-2xl" : target === "button" ? "rounded-xl" : "rounded-lg";
    case "pill":
      return target === "card" ? "rounded-3xl" : "rounded-full";
  }
}

export function resolveHeadingFontStyle(pairing: FontPairingId): React.CSSProperties {
  switch (pairing) {
    case "editorial-serif":
      return {
        fontFamily: "'Playfair Display', 'Cormorant Garamond', Georgia, serif",
        letterSpacing: "-0.02em",
      };
    case "luxury-warm":
      return {
        fontFamily: "'Georgia', 'Times New Roman', serif",
        letterSpacing: "-0.015em",
      };
    case "street-geometric":
      return {
        fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
        letterSpacing: "0.03em",
        textTransform: "uppercase" as const,
      };
    case "modern-sans":
    default:
      return {
        fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
        letterSpacing: "-0.025em",
      };
  }
}

export function resolveSurfacePalette(mode: SurfaceModeId): {
  pageBg: string;
  sectionAltBg: string;
  cardSurfaceBg: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  borderSubtle: string;
  isDark: boolean;
} {
  switch (mode) {
    case "warm-cream":
      return {
        pageBg: "#FAF8F5",
        sectionAltBg: "#F3EFEA",
        cardSurfaceBg: "#FFFFFF",
        textPrimary: "#18181B",
        textSecondary: "#52525B",
        textMuted: "#71717A",
        borderSubtle: "#E7E2DA",
        isDark: false,
      };
    case "soft-sage":
      return {
        pageBg: "#F8FAF8",
        sectionAltBg: "#EDF3EE",
        cardSurfaceBg: "#FFFFFF",
        textPrimary: "#142218",
        textSecondary: "#3F5244",
        textMuted: "#657A6B",
        borderSubtle: "#DCE6DE",
        isDark: false,
      };
    case "dark-luxury":
      return {
        pageBg: "#111215",
        sectionAltBg: "#181A1F",
        cardSurfaceBg: "#1E2026",
        textPrimary: "#F9FAFB",
        textSecondary: "#D1D5DB",
        textMuted: "#9CA3AF",
        borderSubtle: "#2D3039",
        isDark: true,
      };
    case "light":
    default:
      return {
        pageBg: "#FFFFFF",
        sectionAltBg: "#F7F7F8",
        cardSurfaceBg: "#FFFFFF",
        textPrimary: "#111827",
        textSecondary: "#4B5563",
        textMuted: "#6B7280",
        borderSubtle: "#E5E7EB",
        isDark: false,
      };
  }
}

const PASTEL_PALETTE = [
  "#D8E2DC",
  "#BCE0EA",
  "#B8B8D1",
  "#C5D1DF",
  "#E2DCE0",
  "#C8D6CE",
  "#E5ECD2",
  "#DDD2C2",
  "#EAC5C8",
];

export function resolveCardImageBackdrop(
  tone: CardToneToken,
  index: number,
  isDarkSurface = false
): string {
  if (isDarkSurface && tone !== "pastel-tint") {
    return "#252830";
  }
  switch (tone) {
    case "pastel-tint":
      return PASTEL_PALETTE[index % PASTEL_PALETTE.length]!;
    case "pure-white":
      return "#FFFFFF";
    case "warm-sand":
      return "#F4EFEA";
    case "studio-gray":
    default:
      return "#F4F4F6";
  }
}

export const STOREFRONT_PRESETS: StorefrontPresetDefinition[] = [
  {
    id: "stuffsus-shop",
    name: "Stuffsus Modern Shop",
    tagline: "Bold typographic banner with docked search bar, category sidebar & dual Buy Now buttons",
    mockupReference: "Shoppage-01.jpg",
    recommendedTier: "STARTER_RESELLER",
    categoryFocus: "Multi-Category / Gadgets / Everyday Retail",
    previewBadgeColor: "#111827",
    config: {
      presetId: "stuffsus-shop",
      mode: "STOREFRONT_ONLY",
      theme: {
        fontPairing: "modern-sans",
        surfaceMode: "light",
        accentColor: "#111827",
        secondaryAccentColor: "#F3F4F6",
        borderRadius: "pill",
        cardTone: "studio-gray",
      },
      headerVariant: "minimal-inline",
      shopBannerVariant: "overlap-typographic",
      heroVariant: "split-studio",
      productCardVariant: "dual-action-rounded",
      categoryBentoVariant: "thumbnail-strip",
      filterLayoutVariant: "sidebar-full",
      sectionHeadingStyle: "left-with-link",
      trustStripVariant: "4-col-horizontal-icons",
      promoDealVariant: "none",
      testimonialsVariant: "none",
      socialNewsletterVariant: "dark-rounded-card",
      footerVariant: "clean-4col",
      gridColumns: 3,
      visibility: {
        showAnnouncementBar: false,
        showTrustStrip: true,
        showCategoryBento: false,
        showFeaturedCarousel: true,
        showPromoDeal: false,
        showBrandStory: false,
        showTestimonials: false,
        showSocialNewsletter: true,
      },
      copy: {
        announcementText: "Complimentary Express Dispatch on Eligible Orders · Protected Escrow Checkout",
        heroSubtitle: "Give All You Need",
        heroTitle: "Shop",
        heroDescription: "Browse verified inventory with instant stock reservation and fast doorway delivery.",
        heroPrimaryCta: "Shop Now",
        heroSecondaryCta: "View Lookbook",
        heroImageUrl: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1400&q=80",
        dealHeadline: "Flash Drop — Limited Pieces",
        dealSubcopy: "Reserve your piece before the timer expires.",
        dealDiscountLabel: "Up to 30% Off",
        storyHeadline: "Built for Fast, Trusted Commerce",
        storyDescription: "Every order is backed by verified inventory reservation and instant payment confirmation.",
        storyStatNumber: "5,000+",
        storyStatLabel: "Fulfilled Orders",
        newsletterHeadline: "Ready to Get Our New Stuff?",
        newsletterSubcopy: "Subscribe for new arrival alerts and exclusive seasonal discount codes.",
      },
    },
  },
  {
    id: "constructor-kicks",
    name: "Constructor Sneaker Lab",
    tagline: "Curved arch hero, pastel product cards with floating cart buttons & size/color matrix sidebar",
    mockupReference: "Shoppage-03.jpg",
    recommendedTier: "STARTER_RESELLER",
    categoryFocus: "Footwear / Sneakers / Streetwear",
    previewBadgeColor: "#4F46E5",
    config: {
      presetId: "constructor-kicks",
      mode: "STOREFRONT_ONLY",
      theme: {
        fontPairing: "street-geometric",
        surfaceMode: "light",
        accentColor: "#4F46E5",
        secondaryAccentColor: "#EEF2FF",
        borderRadius: "rounded",
        cardTone: "pastel-tint",
      },
      headerVariant: "minimal-inline",
      shopBannerVariant: "curved-arch",
      heroVariant: "editorial-center-overlay",
      productCardVariant: "pastel-floating-cart",
      categoryBentoVariant: "4-tile-left-tall",
      filterLayoutVariant: "sidebar-full",
      sectionHeadingStyle: "left-with-link",
      trustStripVariant: "4-col-horizontal-icons",
      promoDealVariant: "none",
      testimonialsVariant: "none",
      socialNewsletterVariant: "inline-fomo-bar",
      footerVariant: "clean-4col",
      gridColumns: 3,
      visibility: {
        showAnnouncementBar: true,
        showTrustStrip: false,
        showCategoryBento: false,
        showFeaturedCarousel: true,
        showPromoDeal: false,
        showBrandStory: false,
        showTestimonials: false,
        showSocialNewsletter: true,
      },
      copy: {
        announcementText: "Same-Day Dispatch in Lagos · Nationwide Courier Delivery",
        heroSubtitle: "New Season Footwear & Apparel",
        heroTitle: "Signature Kicks & Drops",
        heroDescription: "Authentic pairs and limited runs with live size availability.",
        heroPrimaryCta: "Shop Now",
        heroSecondaryCta: "Size Guide",
        heroImageUrl: "https://images.unsplash.com/photo-1552346154-21d32810aba3?w=1400&q=80",
        dealHeadline: "Weekend Drop Special",
        dealSubcopy: "Use your promo code at checkout for instant savings.",
        dealDiscountLabel: "20% Off Selected Pairs",
        storyHeadline: "Curated Footwear & Street Culture",
        storyDescription: "Every pair is inspected, verified, and shipped in protective double-box packaging.",
        storyStatNumber: "100%",
        storyStatLabel: "Verified Stock",
        newsletterHeadline: "Never Miss a Limited Size Drop",
        newsletterSubcopy: "Enter your email to get notified 1 hour before public restocks.",
      },
    },
  },
  {
    id: "guza-atelier",
    name: "Guza Minimal Atelier",
    tagline: "Warm cream shop banner, horizontal popover filters with 2/3/4 column toggle & color swatch cards",
    mockupReference: "Storefront-06.jpg",
    recommendedTier: "STARTER_RESELLER",
    categoryFocus: "Clothing / Ready-to-Wear / Fashion Boutiques",
    previewBadgeColor: "#1F2937",
    config: {
      presetId: "guza-atelier",
      mode: "STOREFRONT_ONLY",
      theme: {
        fontPairing: "modern-sans",
        surfaceMode: "warm-cream",
        accentColor: "#18181B",
        secondaryAccentColor: "#F4EFEA",
        borderRadius: "soft",
        cardTone: "studio-gray",
      },
      headerVariant: "minimal-inline",
      shopBannerVariant: "split-breadcrumb",
      heroVariant: "split-studio",
      productCardVariant: "minimal-swatch-studio",
      categoryBentoVariant: "2-col-split-banners",
      filterLayoutVariant: "horizontal-popover-bar",
      sectionHeadingStyle: "clean-centered",
      trustStripVariant: "4-col-horizontal-icons",
      promoDealVariant: "none",
      testimonialsVariant: "none",
      socialNewsletterVariant: "dark-rounded-card",
      footerVariant: "dark-instagram-grid",
      gridColumns: 4,
      visibility: {
        showAnnouncementBar: false,
        showTrustStrip: true,
        showCategoryBento: false,
        showFeaturedCarousel: false,
        showPromoDeal: false,
        showBrandStory: false,
        showTestimonials: false,
        showSocialNewsletter: true,
      },
      copy: {
        announcementText: "Complimentary signature packaging on all orders",
        heroSubtitle: "Home › Shop Collection",
        heroTitle: "Shop",
        heroDescription: "Elevated everyday wardrobe essentials crafted in small batches.",
        heroPrimaryCta: "Explore Collection",
        heroSecondaryCta: "Lookbook",
        heroImageUrl: "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?w=1400&q=80",
        dealHeadline: "Archive Sale",
        dealSubcopy: "End-of-season pieces at special studio prices.",
        dealDiscountLabel: "Receive an exclusive 20% discount",
        storyHeadline: "Modern Wardrobe Staples",
        storyDescription: "Designed for effortless layering and tailored comfort.",
        storyStatNumber: "4.9★",
        storyStatLabel: "Buyer Rating",
        newsletterHeadline: "Receive an exclusive 20% discount code when you signup.",
        newsletterSubcopy: "Be the first to shop seasonal capsules.",
      },
    },
  },
  {
    id: "ugmonk-essentials",
    name: "Ugmonk Clean Essentials",
    tagline: "Warm terracotta full-bleed rack banner, centered underline tabs & ultra-clean 4-column studio grid",
    mockupReference: "Storefront-07.jpg",
    recommendedTier: "STARTER_RESELLER",
    categoryFocus: "Apparel Basics / Tees / Lifestyle Objects",
    previewBadgeColor: "#9A6B53",
    config: {
      presetId: "ugmonk-essentials",
      mode: "STOREFRONT_ONLY",
      theme: {
        fontPairing: "modern-sans",
        surfaceMode: "light",
        accentColor: "#7C523E",
        secondaryAccentColor: "#F5EBE6",
        borderRadius: "sharp",
        cardTone: "studio-gray",
      },
      headerVariant: "minimal-inline",
      shopBannerVariant: "minimal-rack",
      heroVariant: "editorial-center-overlay",
      productCardVariant: "minimal-swatch-studio",
      categoryBentoVariant: "thumbnail-strip",
      filterLayoutVariant: "centered-category-tabs",
      sectionHeadingStyle: "clean-centered",
      trustStripVariant: "none",
      promoDealVariant: "none",
      testimonialsVariant: "none",
      socialNewsletterVariant: "inline-fomo-bar",
      footerVariant: "minimal-single-row",
      gridColumns: 4,
      visibility: {
        showAnnouncementBar: false,
        showTrustStrip: false,
        showCategoryBento: false,
        showFeaturedCarousel: false,
        showPromoDeal: false,
        showBrandStory: false,
        showTestimonials: false,
        showSocialNewsletter: true,
      },
      copy: {
        announcementText: "New Essential Capsule Now Live",
        heroSubtitle: "Small Batch Production",
        heroTitle: "New Essential Collection",
        heroDescription: "Thoughtfully designed essentials with zero clutter.",
        heroPrimaryCta: "Learn more →",
        heroSecondaryCta: "Browse All",
        heroImageUrl: "https://images.unsplash.com/photo-1523381210434-271e8be1f52b?w=1400&q=80",
        dealHeadline: "Bundle & Save",
        dealSubcopy: "Pick any 3 essentials for an automatic discount.",
        dealDiscountLabel: "Save 15%",
        storyHeadline: "Simplicity in Every Stitch",
        storyDescription: "We focus on heavyweight fabrics, clean lines, and timeless tones.",
        storyStatNumber: "15m",
        storyStatLabel: "Instant Reservation",
        newsletterHeadline: "Join the Studio Dispatch",
        newsletterSubcopy: "Occasional notes on new releases and restocks.",
      },
    },
  },
  {
    id: "drexel-catalog",
    name: "Drexel Architectural Catalog",
    tagline: "Centered editorial header, rich sidebar filter with promo header box & sharp badged studio cards",
    mockupReference: "Shoppage-02.jpg",
    recommendedTier: "STARTER_RESELLER",
    categoryFocus: "Home / Accessories / Minimal Fashion",
    previewBadgeColor: "#171717",
    config: {
      presetId: "drexel-catalog",
      mode: "STOREFRONT_ONLY",
      theme: {
        fontPairing: "street-geometric",
        surfaceMode: "light",
        accentColor: "#171717",
        secondaryAccentColor: "#F5F5F5",
        borderRadius: "sharp",
        cardTone: "studio-gray",
      },
      headerVariant: "centered-editorial",
      shopBannerVariant: "promo-box",
      heroVariant: "split-studio",
      productCardVariant: "boutique-badged",
      categoryBentoVariant: "thumbnail-strip",
      filterLayoutVariant: "sidebar-full",
      sectionHeadingStyle: "framed-box",
      trustStripVariant: "4-col-horizontal-icons",
      promoDealVariant: "none",
      testimonialsVariant: "none",
      socialNewsletterVariant: "inline-fomo-bar",
      footerVariant: "clean-4col",
      gridColumns: 3,
      visibility: {
        showAnnouncementBar: false,
        showTrustStrip: false,
        showCategoryBento: false,
        showFeaturedCarousel: false,
        showPromoDeal: false,
        showBrandStory: false,
        showTestimonials: false,
        showSocialNewsletter: false,
      },
      copy: {
        announcementText: "Verified Merchant Storefront",
        heroSubtitle: "NEW STYLE COLLECTION",
        heroTitle: "BLACK & MONOCHROME",
        heroDescription: "Curated contemporary pieces with architectural precision and enduring quality.",
        heroPrimaryCta: "Shop Collection",
        heroSecondaryCta: "Filter Catalog",
        heroImageUrl: "https://images.unsplash.com/photo-1513519245088-0e12902e5a38?w=1400&q=80",
        dealHeadline: "Seasonal Selection",
        dealSubcopy: "Limited quantities available for immediate dispatch.",
        dealDiscountLabel: "HOT & SALE",
        storyHeadline: "Design-Driven Objects",
        storyDescription: "Every item in our catalog is selected for form, utility, and longevity.",
        storyStatNumber: "24h",
        storyStatLabel: "Dispatch Turnaround",
        newsletterHeadline: "Stay Updated on New Arrivals",
        newsletterSubcopy: "Subscribe for private sale access.",
      },
    },
  },
  {
    id: "jenahara-editorial",
    name: "Jenahara Magazine Couture",
    tagline: "Magazine-cover layered serif hero, bordered editorial header & gradient-overlay portrait lookbook cards",
    mockupReference: "Storefront-05.jpg",
    recommendedTier: "GROWTH_PRO",
    categoryFocus: "Luxury Fashion / Modest Couture / Womenswear",
    previewBadgeColor: "#5B2333",
    config: {
      presetId: "jenahara-editorial",
      mode: "FULL_WEBSITE",
      theme: {
        fontPairing: "editorial-serif",
        surfaceMode: "light",
        accentColor: "#111111",
        secondaryAccentColor: "#5B2333",
        borderRadius: "rounded",
        cardTone: "studio-gray",
      },
      headerVariant: "bordered-editorial",
      shopBannerVariant: "split-breadcrumb",
      heroVariant: "magazine-layered",
      productCardVariant: "lookbook-gradient-overlay",
      categoryBentoVariant: "4-tile-right-tall",
      filterLayoutVariant: "horizontal-popover-bar",
      sectionHeadingStyle: "clean-centered",
      trustStripVariant: "4-col-horizontal-icons",
      promoDealVariant: "split-story-stats",
      testimonialsVariant: "single-pull-quote",
      socialNewsletterVariant: "instagram-strip-plus-minimal",
      footerVariant: "clean-4col",
      gridColumns: 3,
      visibility: {
        showAnnouncementBar: false,
        showTrustStrip: true,
        showCategoryBento: true,
        showFeaturedCarousel: true,
        showPromoDeal: true,
        showBrandStory: true,
        showTestimonials: true,
        showSocialNewsletter: true,
      },
      copy: {
        announcementText: "Complimentary Express Delivery on Couture Orders",
        heroSubtitle: "Step Into Effortless Elegance",
        heroTitle: "NEW SEASON ATELIER",
        heroDescription: "Our new arrivals are tailored to withstand your busiest days while keeping you looking your absolute best.",
        heroPrimaryCta: "Shop Now",
        heroSecondaryCta: "Explore Lookbook",
        heroImageUrl: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=1200&q=80",
        dealHeadline: "The Signature Capsule",
        dealSubcopy: "Hand-finished silhouettes crafted in small runs for discerning wardrobes.",
        dealDiscountLabel: "Limited Edition",
        storyHeadline: "Craftsmanship Meets Contemporary Poise",
        storyDescription: "Every garment is cut from breathable premium textiles and finished by master tailors in our studio.",
        storyStatNumber: "5,000+",
        storyStatLabel: "Private Clients",
        newsletterHeadline: "Join Our Private Lookbook List",
        newsletterSubcopy: "Receive first access to runway drops and trunk show invitations.",
      },
    },
  },
  {
    id: "bagkin-lookbook",
    name: "Bagkin Leather & Lookbook",
    tagline: "Editorial centered hero, 4-tile left-tall category bento, deal of the day countdown & 6-tile Instagram strip",
    mockupReference: "Storefront-02.jpg",
    recommendedTier: "GROWTH_PRO",
    categoryFocus: "Handbags / Footwear / Fashion Accessories",
    previewBadgeColor: "#C89D7C",
    config: {
      presetId: "bagkin-lookbook",
      mode: "FULL_WEBSITE",
      theme: {
        fontPairing: "editorial-serif",
        surfaceMode: "light",
        accentColor: "#B87D5B",
        secondaryAccentColor: "#F9F5F1",
        borderRadius: "soft",
        cardTone: "studio-gray",
      },
      headerVariant: "centered-editorial",
      shopBannerVariant: "split-breadcrumb",
      heroVariant: "editorial-center-overlay",
      productCardVariant: "minimal-swatch-studio",
      categoryBentoVariant: "4-tile-left-tall",
      filterLayoutVariant: "centered-category-tabs",
      sectionHeadingStyle: "clean-centered",
      trustStripVariant: "4-col-horizontal-icons",
      promoDealVariant: "countdown-banner",
      testimonialsVariant: "single-pull-quote",
      socialNewsletterVariant: "instagram-strip-plus-minimal",
      footerVariant: "clean-4col",
      gridColumns: 4,
      visibility: {
        showAnnouncementBar: true,
        showTrustStrip: true,
        showCategoryBento: true,
        showFeaturedCarousel: true,
        showPromoDeal: true,
        showBrandStory: false,
        showTestimonials: true,
        showSocialNewsletter: true,
      },
      copy: {
        announcementText: "All items in Season Collection up to 30% Off · Protected Escrow Checkout",
        heroSubtitle: "Curated Leather & Accessories",
        heroTitle: "Lookbook Inspiration",
        heroDescription: "Timeless silhouettes, supple textures, and everyday versatility.",
        heroPrimaryCta: "Shop All Collection",
        heroSecondaryCta: "Our Best Sellers",
        heroImageUrl: "https://images.unsplash.com/photo-1584917865442-de89df76afd3?w=1400&q=80",
        dealHeadline: "Nature Deal of the Day — 50% Off",
        dealSubcopy: "Limited-time flash offer on our most-requested pieces before the timer hits zero.",
        dealDiscountLabel: "Flash Deal",
        storyHeadline: "Designed to Carry Your World",
        storyDescription: "From structured satchels to relaxed totes, every piece balances form and function.",
        storyStatNumber: "4.9★",
        storyStatLabel: "Verified Reviews",
        newsletterHeadline: "Sign Up For Newsletter",
        newsletterSubcopy: "Subscribe to receive restock updates and private voucher codes.",
      },
    },
  },
  {
    id: "kylie-street-mosaic",
    name: "Kylie Street Editorial",
    tagline: "Street-style hero, 3-col icon trust bar, 6-tile pastel editorial bento mosaic & vintage authenticity stamps",
    mockupReference: "Storefront-04.jpg & Storefront-08.jpg",
    recommendedTier: "GROWTH_PRO",
    categoryFocus: "Streetwear / Contemporary Fashion / Multi-Brand",
    previewBadgeColor: "#5F7A7B",
    config: {
      presetId: "kylie-street-mosaic",
      mode: "FULL_WEBSITE",
      theme: {
        fontPairing: "street-geometric",
        surfaceMode: "light",
        accentColor: "#5F7A7B",
        secondaryAccentColor: "#F2ECE9",
        borderRadius: "sharp",
        cardTone: "pastel-tint",
      },
      headerVariant: "centered-editorial",
      shopBannerVariant: "overlap-typographic",
      heroVariant: "editorial-center-overlay",
      productCardVariant: "boutique-badged",
      categoryBentoVariant: "6-tile-editorial-mosaic",
      filterLayoutVariant: "horizontal-popover-bar",
      sectionHeadingStyle: "flanking-lines",
      trustStripVariant: "authentic-stamp-strip",
      promoDealVariant: "countdown-banner",
      testimonialsVariant: "numbered-3col",
      socialNewsletterVariant: "inline-fomo-bar",
      footerVariant: "clean-4col",
      gridColumns: 4,
      visibility: {
        showAnnouncementBar: true,
        showTrustStrip: true,
        showCategoryBento: true,
        showFeaturedCarousel: true,
        showPromoDeal: false,
        showBrandStory: false,
        showTestimonials: true,
        showSocialNewsletter: true,
      },
      copy: {
        announcementText: "Express Nationwide Delivery · Live Order & Courier Tracking",
        heroSubtitle: "New Streetwear Capsule",
        heroTitle: "Wear What Defines Your Rhythm",
        heroDescription: "Unapologetic silhouettes, statement sneakers, and seasonal essentials.",
        heroPrimaryCta: "Discover Now",
        heroSecondaryCta: "Must Haves",
        heroImageUrl: "https://images.unsplash.com/photo-1509631179647-0177331693ae?w=1400&q=80",
        dealHeadline: "Essentials of the Season",
        dealSubcopy: "Hot prices on our fastest-moving streetwear pieces.",
        dealDiscountLabel: "Up to 29% Off",
        storyHeadline: "Authentic Urban Aesthetics",
        storyDescription: "Curated drops for bold self-expression.",
        storyStatNumber: "10k+",
        storyStatLabel: "Community Members",
        newsletterHeadline: "Fear of missing out?",
        newsletterSubcopy: "Drop your email to unlock secret drops.",
      },
    },
  },
  {
    id: "glowing-botanical",
    name: "Glowing Clean Beauty & Organics",
    tagline: "Botanical spotlight hero with stat callouts, 'Why Choose Us' icons, 2-col promos & 'As Seen In' press quotes",
    mockupReference: "Storefront-12.jpg, Homepage-01.jpg & Websitelinkmockup.jpg",
    recommendedTier: "GROWTH_PRO",
    categoryFocus: "Beauty / Skincare / Perfumes / Wellness",
    previewBadgeColor: "#4D6B53",
    config: {
      presetId: "glowing-botanical",
      mode: "FULL_WEBSITE",
      theme: {
        fontPairing: "luxury-warm",
        surfaceMode: "soft-sage",
        accentColor: "#4D6B53",
        secondaryAccentColor: "#E9F0EA",
        borderRadius: "soft",
        cardTone: "pure-white",
      },
      headerVariant: "centered-editorial",
      shopBannerVariant: "split-breadcrumb",
      heroVariant: "product-spotlight",
      productCardVariant: "boutique-badged",
      categoryBentoVariant: "2-col-split-banners",
      filterLayoutVariant: "centered-category-tabs",
      sectionHeadingStyle: "clean-centered",
      trustStripVariant: "3-col-feature-cards",
      promoDealVariant: "split-story-stats",
      testimonialsVariant: "press-quote-grid",
      socialNewsletterVariant: "instagram-strip-plus-minimal",
      footerVariant: "clean-4col",
      gridColumns: 4,
      visibility: {
        showAnnouncementBar: true,
        showTrustStrip: true,
        showCategoryBento: true,
        showFeaturedCarousel: true,
        showPromoDeal: true,
        showBrandStory: true,
        showTestimonials: true,
        showSocialNewsletter: true,
      },
      copy: {
        announcementText: "Free shipping on orders over ₦35,000 · 100% Pure & Authentic Formulations",
        heroSubtitle: "ESSENTIAL ITEMS · 01",
        heroTitle: "Beauty Inspired by Real Life",
        heroDescription: "Made using clean, skin-loving ingredients formulated for radiant everyday confidence.",
        heroPrimaryCta: "Buy Now",
        heroSecondaryCta: "Explore Rituals",
        heroImageUrl: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=1200&q=80",
        dealHeadline: "25% Off Everything — Seasonal Glow Event",
        dealSubcopy: "Replenish your daily skincare and fragrance favorites while stocks last.",
        dealDiscountLabel: "25% Off",
        storyHeadline: "Why Choose Us? 100% Authentic & Dermatologist Tested",
        storyDescription: "Our formulations are crafted from ethically sourced botanicals with zero harsh additives.",
        storyStatNumber: "5,000+",
        storyStatLabel: "Monthly Clients",
        newsletterHeadline: "Elevate Your Everyday Ritual",
        newsletterSubcopy: "Join our skincare journal for routine tips and VIP launch offers.",
      },
    },
  },
  {
    id: "illuminate-dark",
    name: "Illuminate Obsidian Luxury",
    tagline: "High-contrast dark luxury hero, 4-tile asymmetric category bento, badged product cards & dark Instagram footer",
    mockupReference: "Storefront-11.jpg & Storefront-09.jpg",
    recommendedTier: "GROWTH_PRO",
    categoryFocus: "Luxury Goods / Watches / Interior Decor / High-End Fashion",
    previewBadgeColor: "#18181B",
    config: {
      presetId: "illuminate-dark",
      mode: "FULL_WEBSITE",
      theme: {
        fontPairing: "modern-sans",
        surfaceMode: "dark-luxury",
        accentColor: "#D97706",
        secondaryAccentColor: "#27272A",
        borderRadius: "sharp",
        cardTone: "studio-gray",
      },
      headerVariant: "centered-editorial",
      shopBannerVariant: "overlap-typographic",
      heroVariant: "dark-luxury",
      productCardVariant: "boutique-badged",
      categoryBentoVariant: "4-tile-right-tall",
      filterLayoutVariant: "centered-category-tabs",
      sectionHeadingStyle: "left-with-link",
      trustStripVariant: "4-col-horizontal-icons",
      promoDealVariant: "countdown-banner",
      testimonialsVariant: "numbered-3col",
      socialNewsletterVariant: "inline-fomo-bar",
      footerVariant: "dark-instagram-grid",
      gridColumns: 4,
      visibility: {
        showAnnouncementBar: true,
        showTrustStrip: true,
        showCategoryBento: true,
        showFeaturedCarousel: true,
        showPromoDeal: true,
        showBrandStory: true,
        showTestimonials: true,
        showSocialNewsletter: true,
      },
      copy: {
        announcementText: "VIP Concierge Delivery · Verified CAC & Monnify Escrow Protected",
        heroSubtitle: "SIGNATURE EDITION",
        heroTitle: "TIMELESS CRAFTSMANSHIP",
        heroDescription: "Precision-crafted statement pieces designed to command attention.",
        heroPrimaryCta: "Shop Collection →",
        heroSecondaryCta: "View Lookbook",
        heroImageUrl: "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?w=1400&q=80",
        dealHeadline: "Private Collector's Release",
        dealSubcopy: "Exclusive pricing for early collectors before public allocation closes.",
        dealDiscountLabel: "10% Off All Items",
        storyHeadline: "Engineered for Distinction",
        storyDescription: "Combining bold architectural proportions with uncompromising materials.",
        storyStatNumber: "99.8%",
        storyStatLabel: "On-Time Fulfillment",
        newsletterHeadline: "Join Our Private Collector List",
        newsletterSubcopy: "Get a 10% voucher on your first order and priority access to limited editions.",
      },
    },
  },
  // ── 11. GLOWING AUTUMN OIL & SKINCARE (Pasted Mockup 1) ──────────────────
  {
    id: "glowing-autumn-oil",
    name: "Glowing Botanical Oil & Rituals",
    tagline: "Full-bleed sage-olive botanical hero, bestsellers carousel, split collection banner & 4-col lifestyle categories",
    mockupReference: "Glowing Skincare Oil Mockup",
    recommendedTier: "GROWTH_PRO",
    categoryFocus: "Skincare / Body Oil / Clean Beauty / Wellness",
    previewBadgeColor: "#6B7C67",
    config: {
      presetId: "glowing-autumn-oil",
      mode: "FULL_WEBSITE",
      theme: {
        fontPairing: "luxury-warm",
        surfaceMode: "light",
        accentColor: "#5E715A",
        secondaryAccentColor: "#EBF0EA",
        borderRadius: "soft",
        cardTone: "studio-gray",
      },
      headerVariant: "centered-editorial",
      shopBannerVariant: "split-breadcrumb",
      heroVariant: "botanical-full-bleed",
      productCardVariant: "boutique-badged",
      categoryBentoVariant: "lifestyle-4col-strip",
      filterLayoutVariant: "centered-category-tabs",
      sectionHeadingStyle: "left-with-link",
      trustStripVariant: "4-col-horizontal-icons",
      promoDealVariant: "collection-split-banner",
      testimonialsVariant: "press-quote-grid",
      socialNewsletterVariant: "instagram-strip-plus-minimal",
      footerVariant: "clean-4col",
      gridColumns: 4,
      visibility: {
        showAnnouncementBar: true,
        showTrustStrip: true,
        showCategoryBento: true,
        showFeaturedCarousel: true,
        showPromoDeal: true,
        showBrandStory: false,
        showTestimonials: true,
        showSocialNewsletter: true,
      },
      copy: {
        announcementText: "FREE SHIPPING ON ORDERS OVER ₦50,000 · CLEAN BOTANICAL FORMULAS",
        heroSubtitle: "Find Inspiration",
        heroTitle: "Body Daily Oil Wash",
        heroDescription: "Cold-pressed botanical oils crafted for luminous, deeply hydrated everyday skin.",
        heroPrimaryCta: "Discover Now →",
        heroSecondaryCta: "Browse Collection",
        heroImageUrl: "https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?w=1400&q=80",
        dealHeadline: "Discover Our Autumn Skincare",
        dealSubcopy: "Made using clean, non-toxic ingredients, our products are designed for everyone.",
        dealDiscountLabel: "NEW COLLECTION",
        storyHeadline: "Because You Need Time for Yourself",
        storyDescription: "Blend beauty in you with gentle, dermatologically tested formulas.",
        storyStatNumber: "100%",
        storyStatLabel: "Clean Botanicals",
        newsletterHeadline: "Stay Glowing Every Season",
        newsletterSubcopy: "Subscribe for early access to limited botanical drops and ritual guides.",
      },
    },
  },
  // ── 12. DENTAL & CLINICAL MINIMALIST (Pasted Mockup 3) ───────────────────
  {
    id: "dental-clinic-minimal",
    name: "Mint Clinical & Dental Practice",
    tagline: "Calming mint-teal clinic hero, tinted clinical highlight strip, 3-card clinic overview & split specialist spotlight",
    mockupReference: "Dental Clinic Mockup",
    recommendedTier: "GROWTH_PRO",
    categoryFocus: "Dental Clinic / Aesthetics / Dermatology / MedSpa",
    previewBadgeColor: "#0D7A6F",
    config: {
      presetId: "dental-clinic-minimal",
      mode: "FULL_WEBSITE",
      theme: {
        fontPairing: "modern-sans",
        surfaceMode: "light",
        accentColor: "#0D7A6F",
        secondaryAccentColor: "#DDF4F1",
        borderRadius: "rounded",
        cardTone: "pure-white",
      },
      headerVariant: "service-cta-bar",
      shopBannerVariant: "split-breadcrumb",
      heroVariant: "clinical-care-split",
      productCardVariant: "minimal-swatch-studio",
      categoryBentoVariant: "thumbnail-strip",
      filterLayoutVariant: "centered-category-tabs",
      sectionHeadingStyle: "clean-centered",
      trustStripVariant: "3-col-clinic-cards",
      promoDealVariant: "clinical-highlight-strip",
      testimonialsVariant: "single-pull-quote",
      socialNewsletterVariant: "service-cta-banner",
      footerVariant: "clean-4col",
      servicesShowcaseVariant: "grid-8-cards",
      teamSpecialistsVariant: "split-clinic-spotlight",
      gridColumns: 3,
      visibility: {
        showAnnouncementBar: false,
        showTrustStrip: true,
        showCategoryBento: false,
        showFeaturedCarousel: false,
        showPromoDeal: true,
        showBrandStory: false,
        showTestimonials: true,
        showSocialNewsletter: true,
        showServicesGrid: true,
        showTeamSpecialists: true,
      },
      copy: {
        announcementText: "Book Your Visit Online · Same-Day Clinical Consultations Available",
        heroSubtitle: "Compassionate Modern Dentistry",
        heroTitle: "Your Smile, Our Priority",
        heroDescription: "Gentle, modern treatments and preventive care tailored for every member of your family.",
        heroPrimaryCta: "Book Appointment",
        heroSecondaryCta: "Our Services",
        heroImageUrl: "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=1200&q=80",
        dealHeadline: "Gentle Preventive & Cosmetic Care",
        dealSubcopy: "Digital diagnostics, painless cleanings, and personalized treatment plans in a calm studio.",
        dealDiscountLabel: "NEW PATIENTS WELCOME",
        storyHeadline: "About the Clinic",
        storyDescription: "Combining evidence-based clinical expertise with a warm, stress-free patient experience.",
        storyStatNumber: "98%",
        storyStatLabel: "Patient Satisfaction",
        newsletterHeadline: "Ready for Your Next Visit?",
        newsletterSubcopy: "Schedule an in-clinic or online consultation in under 60 seconds.",
      },
    },
  },
  // ── 13. ANTI TELEHEALTH & SPECIALIST PRACTICE (Pasted Mockup 4) ──────────
  {
    id: "anti-telehealth-care",
    name: "Anti Telehealth & Care Studio",
    tagline: "Teal telehealth hero with floating badges, 8-card services grid, 4-step How It Works, specialists, pricing plans & blog",
    mockupReference: "Anti Telehealth Mockup",
    recommendedTier: "GROWTH_PRO",
    categoryFocus: "Telehealth / Clinics / Consulting / Wellness Services",
    previewBadgeColor: "#0E7C7B",
    config: {
      presetId: "anti-telehealth-care",
      mode: "FULL_WEBSITE",
      theme: {
        fontPairing: "modern-sans",
        surfaceMode: "light",
        accentColor: "#0E7C7B",
        secondaryAccentColor: "#E6F4F4",
        borderRadius: "rounded",
        cardTone: "pure-white",
      },
      headerVariant: "service-cta-bar",
      shopBannerVariant: "split-breadcrumb",
      heroVariant: "clinical-care-split",
      productCardVariant: "dual-action-rounded",
      categoryBentoVariant: "thumbnail-strip",
      filterLayoutVariant: "centered-category-tabs",
      sectionHeadingStyle: "clean-centered",
      trustStripVariant: "none",
      promoDealVariant: "none",
      testimonialsVariant: "numbered-3col",
      socialNewsletterVariant: "service-cta-banner",
      footerVariant: "clean-4col",
      servicesShowcaseVariant: "grid-8-cards",
      whyChooseUsVariant: "teal-4-cards",
      teamSpecialistsVariant: "4-col-bookable-cards",
      gridColumns: 4,
      visibility: {
        showAnnouncementBar: false,
        showTrustStrip: false,
        showCategoryBento: false,
        showFeaturedCarousel: false,
        showPromoDeal: false,
        showBrandStory: false,
        showTestimonials: true,
        showSocialNewsletter: true,
        showServicesGrid: true,
        showHowItWorks: true,
        showWhyChooseUs: true,
        showTeamSpecialists: true,
        showPartnerLogos: true,
        showPricingPackages: true,
        showBlogUpdates: true,
      },
      copy: {
        announcementText: "24/7 Video & In-Clinic Consultations · Verified Specialists",
        heroSubtitle: "Verified Care Platform",
        heroTitle: "Quality Care, Anytime Anywhere.",
        heroDescription: "Connect with certified specialists, get expert advice, and book instant appointments from the comfort of your home.",
        heroPrimaryCta: "Book an Appointment",
        heroSecondaryCta: "How It Works",
        heroImageUrl: "https://images.unsplash.com/photo-1594824476967-48c8b964273f?w=1200&q=80",
        dealHeadline: "Comprehensive Care Solutions",
        dealSubcopy: "Book video consultations, lab tests, and specialist follow-ups with transparent pricing.",
        dealDiscountLabel: "24/7 AVAILABLE",
        storyHeadline: "Your Health, Our Priority",
        storyDescription: "Every session is private, verified, and backed by instant calendar reminders.",
        storyStatNumber: "15K+",
        storyStatLabel: "Happy Clients",
        newsletterHeadline: "Take the First Step Towards Better Health",
        newsletterSubcopy: "Book an appointment now and connect directly with our expert team.",
      },
    },
  },
  // ── 14. MEDICARE+ MODERN CLINIC & WELLNESS (Pasted Mockup 5) ─────────────
  {
    id: "medicare-plus-clinic",
    name: "MediCare+ Modern Clinic",
    tagline: "Emerald clinic hero with 4-stat bar, partner logos, bento 4+2 services, dark video split, experts & inline consultation form",
    mockupReference: "MediCare+ Healthcare Mockup",
    recommendedTier: "GROWTH_PRO",
    categoryFocus: "Hospitals / Clinics / Therapy / Executive Wellness",
    previewBadgeColor: "#0F5D4E",
    config: {
      presetId: "medicare-plus-clinic",
      mode: "FULL_WEBSITE",
      theme: {
        fontPairing: "modern-sans",
        surfaceMode: "soft-sage",
        accentColor: "#0F5D4E",
        secondaryAccentColor: "#E4F2EE",
        borderRadius: "rounded",
        cardTone: "pure-white",
      },
      headerVariant: "service-cta-bar",
      shopBannerVariant: "split-breadcrumb",
      heroVariant: "medicare-portrait-stats",
      productCardVariant: "minimal-swatch-studio",
      categoryBentoVariant: "thumbnail-strip",
      filterLayoutVariant: "centered-category-tabs",
      sectionHeadingStyle: "clean-centered",
      trustStripVariant: "none",
      promoDealVariant: "none",
      testimonialsVariant: "single-pull-quote",
      socialNewsletterVariant: "inline-consultation-form",
      footerVariant: "clean-4col",
      servicesShowcaseVariant: "bento-4-plus-2",
      whyChooseUsVariant: "dark-video-split",
      teamSpecialistsVariant: "4-col-bookable-cards",
      gridColumns: 4,
      visibility: {
        showAnnouncementBar: false,
        showTrustStrip: false,
        showCategoryBento: false,
        showFeaturedCarousel: false,
        showPromoDeal: false,
        showBrandStory: false,
        showTestimonials: true,
        showSocialNewsletter: true,
        showPartnerLogos: true,
        showServicesGrid: true,
        showWhyChooseUs: true,
        showTeamSpecialists: true,
      },
      copy: {
        announcementText: "Trusted by 100K+ Clients · 24/7 Support & Instant Scheduling",
        heroSubtitle: "Trusted by 100K+ Patients",
        heroTitle: "Advanced Healthcare for Every Stage of Life",
        heroDescription: "Experience world-class care with expert specialists, modern diagnostics, and compassionate service all in one place.",
        heroPrimaryCta: "Book an Appointment",
        heroSecondaryCta: "Explore Services",
        heroImageUrl: "https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=1200&q=80",
        dealHeadline: "Schedule Your Visit Today",
        dealSubcopy: "Choose your preferred specialist and lock in your slot in seconds.",
        dealDiscountLabel: "INSTANT BOOKING",
        storyHeadline: "Why Trust Us for Your Care?",
        storyDescription: "We provide comprehensive care with modern facilities and a patient-first approach.",
        storyStatNumber: "99%",
        storyStatLabel: "Patient Satisfaction",
        newsletterHeadline: "Book a Free Consultation",
        newsletterSubcopy: "Leave your details and our care coordinator will confirm your preferred slot.",
      },
    },
  },
  // ── 15. SA BOUTIQUE CLASSIC (design/Storefront/Storefront-01.jpg) ────────
  {
    id: "sa-boutique-classic",
    name: "SA Classic Boutique",
    tagline: "Stacked framed-logo header, dark editorial banner, centered category tabs & dark 6-tile Instagram footer",
    mockupReference: "Storefront-01.jpg",
    recommendedTier: "GROWTH_PRO",
    categoryFocus: "Fashion Accessories / Hats / Bags / Lifestyle",
    previewBadgeColor: "#1F2937",
    config: {
      presetId: "sa-boutique-classic",
      mode: "FULL_WEBSITE",
      theme: {
        fontPairing: "modern-sans",
        surfaceMode: "light",
        accentColor: "#111827",
        secondaryAccentColor: "#F3F4F6",
        borderRadius: "sharp",
        cardTone: "studio-gray",
      },
      headerVariant: "stacked-boutique",
      shopBannerVariant: "minimal-rack",
      heroVariant: "editorial-center-overlay",
      productCardVariant: "boutique-badged",
      categoryBentoVariant: "4-tile-left-tall",
      filterLayoutVariant: "centered-category-tabs",
      sectionHeadingStyle: "clean-centered",
      trustStripVariant: "none",
      promoDealVariant: "none",
      testimonialsVariant: "none",
      socialNewsletterVariant: "instagram-strip-plus-minimal",
      footerVariant: "dark-instagram-grid",
      gridColumns: 3,
      visibility: {
        showAnnouncementBar: false,
        showTrustStrip: false,
        showCategoryBento: true,
        showFeaturedCarousel: true,
        showPromoDeal: false,
        showBrandStory: false,
        showTestimonials: false,
        showSocialNewsletter: true,
      },
      copy: {
        announcementText: "NEW SEASON ACCESSORIES · NATIONWIDE EXPRESS SHIPPING",
        heroSubtitle: "BEST CHOICE THIS SEASON",
        heroTitle: "SIMPLE PRODUCTS",
        heroDescription: "Curated accessories, bags, and everyday studio pieces.",
        heroPrimaryCta: "Shop Now",
        heroSecondaryCta: "View Lookbook",
        dealHeadline: "Season Highlights",
        dealSubcopy: "Save up to 40% on selected boutique collections.",
        dealDiscountLabel: "UP TO 40% OFF",
        storyHeadline: "Timeless Simplicity",
        storyDescription: "Designed for versatility and everyday polish.",
        storyStatNumber: "3,500+",
        storyStatLabel: "Orders Delivered",
        newsletterHeadline: "Join the Newsletter",
        newsletterSubcopy: "Be the first to know about new arrivals and private sales.",
      },
    },
  },
  // ── 16. MINIM SCANDI STUDIO (design/Storefront/Storefront-03.jpg) ────────
  {
    id: "minim-scandi-studio",
    name: "Minim Scandi Object Studio",
    tagline: "Ultra-clean Scandinavian product spotlight hero, 4-col studio grid, numbered 3-col reviews & single-row footer",
    mockupReference: "Storefront-03.jpg",
    recommendedTier: "GROWTH_PRO",
    categoryFocus: "Home Objects / Furniture / Minimalist Electronics",
    previewBadgeColor: "#3F5145",
    config: {
      presetId: "minim-scandi-studio",
      mode: "FULL_WEBSITE",
      theme: {
        fontPairing: "modern-sans",
        surfaceMode: "light",
        accentColor: "#3F5145",
        secondaryAccentColor: "#F4F5F4",
        borderRadius: "sharp",
        cardTone: "studio-gray",
      },
      headerVariant: "minimal-inline",
      shopBannerVariant: "minimal-rack",
      heroVariant: "product-spotlight",
      productCardVariant: "minimal-swatch-studio",
      categoryBentoVariant: "thumbnail-strip",
      filterLayoutVariant: "centered-category-tabs",
      sectionHeadingStyle: "clean-centered",
      trustStripVariant: "none",
      promoDealVariant: "none",
      testimonialsVariant: "numbered-3col",
      socialNewsletterVariant: "inline-fomo-bar",
      footerVariant: "minimal-single-row",
      gridColumns: 4,
      visibility: {
        showAnnouncementBar: false,
        showTrustStrip: false,
        showCategoryBento: false,
        showFeaturedCarousel: true,
        showPromoDeal: false,
        showBrandStory: false,
        showTestimonials: true,
        showSocialNewsletter: false,
      },
      copy: {
        announcementText: "MINIMAL OBJECTS FOR MODERN LIVING",
        heroSubtitle: "DESIGN OBJECT 01",
        heroTitle: "Crafted Studio Essentials",
        heroDescription: "Quiet, functional objects made with honest timber and matte steel.",
        heroPrimaryCta: "Shop This Product →",
        heroSecondaryCta: "All Objects",
        dealHeadline: "Studio Edition",
        dealSubcopy: "Small-batch production runs made to order.",
        dealDiscountLabel: "LIMITED RUN",
        storyHeadline: "Form Follows Calm",
        storyDescription: "Every object is designed to age gracefully in your space.",
        storyStatNumber: "4.9★",
        storyStatLabel: "Verified Rating",
        newsletterHeadline: "Stay in the Loop",
        newsletterSubcopy: "Quarterly dispatches on new object releases.",
      },
    },
  },
  // ── 17. FUNIO HOME & LIVING (design/Storefront/Storefront-09 & 10.jpg) ───
  {
    id: "funio-home-living",
    name: "Funio Scandinavian Living",
    tagline: "Warm taupe editorial hero, 5-col top categories strip, 2-col split collection banners & badged countdown cards",
    mockupReference: "Storefront-09.jpg & Storefront-10.jpg",
    recommendedTier: "GROWTH_PRO",
    categoryFocus: "Furniture / Lighting / Home & Living",
    previewBadgeColor: "#7A7068",
    config: {
      presetId: "funio-home-living",
      mode: "FULL_WEBSITE",
      theme: {
        fontPairing: "luxury-warm",
        surfaceMode: "warm-cream",
        accentColor: "#5C534B",
        secondaryAccentColor: "#EFEAE4",
        borderRadius: "soft",
        cardTone: "studio-gray",
      },
      headerVariant: "centered-editorial",
      shopBannerVariant: "split-breadcrumb",
      heroVariant: "dark-luxury",
      productCardVariant: "boutique-badged",
      categoryBentoVariant: "thumbnail-strip",
      filterLayoutVariant: "centered-category-tabs",
      sectionHeadingStyle: "clean-centered",
      trustStripVariant: "3-col-feature-cards",
      promoDealVariant: "collection-split-banner",
      testimonialsVariant: "single-pull-quote",
      socialNewsletterVariant: "inline-fomo-bar",
      footerVariant: "clean-4col",
      gridColumns: 4,
      visibility: {
        showAnnouncementBar: true,
        showTrustStrip: true,
        showCategoryBento: true,
        showFeaturedCarousel: true,
        showPromoDeal: true,
        showBrandStory: false,
        showTestimonials: false,
        showSocialNewsletter: true,
      },
      copy: {
        announcementText: "10% OFF ALL HOME & LIGHTING COLLECTIONS · NATIONWIDE DELIVERY",
        heroSubtitle: "10% OFF ALL ITEMS",
        heroTitle: "Scandinavian Style Living",
        heroDescription: "Warm architectural furniture, pendant lighting, and tactile home accents.",
        heroPrimaryCta: "Shop Collection →",
        heroSecondaryCta: "Explore Categories",
        heroImageUrl: "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=1400&q=80",
        dealHeadline: "Comfy Lounging Essentials",
        dealSubcopy: "From loveseats to sculptural dining chairs crafted for everyday comfort.",
        dealDiscountLabel: "SAVE UP TO 20%",
        storyHeadline: "Designed for Warm Spaces",
        storyDescription: "Honest craftsmanship built for modern African homes.",
        storyStatNumber: "2,400+",
        storyStatLabel: "Homes Furnished",
        newsletterHeadline: "Design Notes & Private Sales",
        newsletterSubcopy: "Get interior inspiration and early access to seasonal markdowns.",
      },
    },
  },
  // ── 18. ORGAMIC CLEAN COSMETICS (design/Storefront/Storefront-13.jpg) ────
  {
    id: "orgamic-clean-cosmetics",
    name: "Orgamic Botanical Cosmetics",
    tagline: "Script-overlap botanical hero, 3-col category highlights, 2-col split banners & framed [ BEST SELLERS ] grid",
    mockupReference: "Storefront-13.jpg",
    recommendedTier: "GROWTH_PRO",
    categoryFocus: "Cosmetics / Skincare / Organic Beauty",
    previewBadgeColor: "#65A30D",
    config: {
      presetId: "orgamic-clean-cosmetics",
      mode: "FULL_WEBSITE",
      theme: {
        fontPairing: "editorial-serif",
        surfaceMode: "light",
        accentColor: "#65A30D",
        secondaryAccentColor: "#F2F8E8",
        borderRadius: "sharp",
        cardTone: "studio-gray",
      },
      headerVariant: "minimal-inline",
      shopBannerVariant: "promo-box",
      heroVariant: "script-overlap",
      productCardVariant: "boutique-badged",
      categoryBentoVariant: "2-col-split-banners",
      filterLayoutVariant: "centered-category-tabs",
      sectionHeadingStyle: "framed-box",
      trustStripVariant: "3-col-feature-cards",
      promoDealVariant: "none",
      testimonialsVariant: "press-quote-grid",
      socialNewsletterVariant: "inline-fomo-bar",
      footerVariant: "clean-4col",
      gridColumns: 4,
      visibility: {
        showAnnouncementBar: true,
        showTrustStrip: true,
        showCategoryBento: true,
        showFeaturedCarousel: true,
        showPromoDeal: false,
        showBrandStory: false,
        showTestimonials: true,
        showSocialNewsletter: true,
      },
      copy: {
        announcementText: "ORGANIC SKINCARE & CLEAN COSMETICS · CRUELTY-FREE FORMULAS",
        heroSubtitle: "CLEAN BEAUTY",
        heroTitle: "SUMMER LOOK",
        heroScriptAccent: "Cosmetics",
        heroDescription: "To make you more luminous and give a little love to our planet with plant-derived essentials.",
        heroPrimaryCta: "SHOP NOW",
        heroSecondaryCta: "Explore Rituals",
        heroImageUrl: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=1400&q=80",
        dealHeadline: "Cream & Skincare Collections",
        dealSubcopy: "Small-batch botanical serums, cleansers, and daily creams.",
        dealDiscountLabel: "BOTANICAL EDIT",
        storyHeadline: "Pure Botanicals, Zero Compromise",
        storyDescription: "Every bottle is cold-blended and batch-tested for sensitive skin.",
        storyStatNumber: "100%",
        storyStatLabel: "Plant-Derived",
        newsletterHeadline: "Join the Clean Beauty Club",
        newsletterSubcopy: "Receive skincare routines and 10% off your first order.",
      },
    },
  },
];

export function getStorefrontPresetById(presetId?: string): StorefrontPresetDefinition {
  if (presetId) {
    const found = STOREFRONT_PRESETS.find((p) => p.id === presetId);
    if (found) return found;
  }
  return STOREFRONT_PRESETS[0]!;
}

export function resolveVendorStorefrontConfig(
  rawConfig?: Partial<StorefrontConfig> | Record<string, unknown> | null,
  roleOrPlan?: string,
  businessName?: string
): StorefrontConfig {
  const isFullWebsiteAllowed = canUseFullWebsiteMode(roleOrPlan);
  const defaultPresetId = isFullWebsiteAllowed ? "jenahara-editorial" : "stuffsus-shop";
  const requestedPresetId =
    rawConfig && typeof rawConfig === "object" && "presetId" in rawConfig && typeof rawConfig.presetId === "string"
      ? rawConfig.presetId
      : defaultPresetId;

  const basePreset = getStorefrontPresetById(requestedPresetId).config;
  const incoming = (rawConfig && typeof rawConfig === "object" ? rawConfig : {}) as Partial<StorefrontConfig>;

  const requestedMode: StorefrontMode =
    incoming.mode ?? (isFullWebsiteAllowed ? "FULL_WEBSITE" : "STOREFRONT_ONLY");

  const effectiveMode: StorefrontMode = isFullWebsiteAllowed ? requestedMode : "STOREFRONT_ONLY";

  return {
    ...basePreset,
    ...incoming,
    presetId: basePreset.presetId,
    mode: effectiveMode,
    theme: {
      ...basePreset.theme,
      ...(incoming.theme ?? {}),
    },
    visibility: {
      ...basePreset.visibility,
      ...(incoming.visibility ?? {}),
    },
    copy: {
      ...basePreset.copy,
      ...(businessName && !incoming.copy?.heroTitle && effectiveMode === "STOREFRONT_ONLY"
        ? { heroSubtitle: `Welcome to ${businessName}` }
        : {}),
      ...(incoming.copy ?? {}),
    },
    customDomain: incoming.customDomain ?? basePreset.customDomain,
    policiesAndPixels: {
      returnPolicyText:
        "7-day hassle-free exchange or refund on unworn items in original packaging.",
      shippingSlaText:
        "Same-day dispatch in Lagos for orders paid before 3:00 PM WAT; 24–72 hrs nationwide.",
      pickupInstructionsText:
        "Free in-store pickup available Monday–Saturday (10:00 AM – 5:30 PM).",
      ...(basePreset.policiesAndPixels ?? {}),
      ...(incoming.policiesAndPixels ?? {}),
    },
  };
}
