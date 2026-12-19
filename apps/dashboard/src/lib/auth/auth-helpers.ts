import type { PlatformRole } from "@/lib/types";

export interface AuthSuccessPayload {
  email: string;
  businessName: string;
  role: PlatformRole;
  isNewUser?: boolean;
  onboardingLanding?: { view: string; subTab?: string };
}

export interface AuthViewProps {
  initialMode?: "login" | "onboarding";
  initialClaimSlug?: string;
  onLoginSuccess: (user: AuthSuccessPayload) => void;
}

export type AuthStep =
  | "LOGIN"
  | "FORGOT_PASSWORD"
  | "RESET_PASSWORD"
  | "SIGNUP_ACCOUNT"
  | "SIGNUP_VERIFY_EMAIL"
  | "SIGNUP_STORE_PATH"
  | "SIGNUP_OPTIONAL_SOCIALS";

export type SocialPlatform = "WHATSAPP" | "INSTAGRAM" | "FACEBOOK";

export interface SignupRoleCard {
  role: PlatformRole;
  badge: string;
  title: string;
  desc: string;
  landingHint: string;
}

export const SIGNUP_ROLE_CARDS: ReadonlyArray<SignupRoleCard> = [
  {
    role: "starter",
    badge: "Solo Creator",
    title: "Solo Brand",
    desc: "Launch your own independent brand storefront, list your products, accept instant transfers & manage orders solo.",
    landingHint: "Opens Products & Solo Storefront setup",
  },
  {
    role: "reseller",
    badge: "Zero Inventory",
    title: "Dropshipper",
    desc: "Mirror verified supplier products & sell on your own storefront with automated split payouts.",
    landingHint: "Opens Find Suppliers directory immediately",
  },
  {
    role: "growth",
    badge: "Full Website",
    title: "Retail Vendor",
    desc: "Scale your brand with team seats, Market Boost visibility, analytics, bookings & multi-channel sync.",
    landingHint: "Opens Products & Storefront setup",
  },
  {
    role: "pro",
    badge: "Wholesale Hub",
    title: "Wholesale Supplier",
    desc: "Publish your catalog to dropshippers, manage wholesale bookings & bulk logistics.",
    landingHint: "Opens Wholesale Directory setup",
  },
];

export const OPTIONAL_SOCIAL_CHANNELS: ReadonlyArray<{
  platform: SocialPlatform;
  title: string;
  subtitle: string;
  icon: string;
}> = [
  {
    platform: "WHATSAPP",
    title: "WhatsApp Business",
    subtitle: "AI Sales Co-Pilot & order alerts",
    icon: "💬",
  },
  {
    platform: "INSTAGRAM",
    title: "Instagram Direct",
    subtitle: "DM & Story inquiry capture",
    icon: "📸",
  },
  {
    platform: "FACEBOOK",
    title: "Facebook Messenger",
    subtitle: "Page inbox & ad lead checkout",
    icon: "🔵",
  },
];

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function slugifyStoreName(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 28);
}

export function sanitizeSlugInput(value: string): string {
  return value.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
}
