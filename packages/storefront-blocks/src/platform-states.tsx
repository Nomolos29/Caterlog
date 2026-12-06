"use client";

import React, { useState } from "react";

export type PlatformStateVariant = "not_found" | "maintenance" | "coming_soon" | "error";

export interface PlatformStateScreenProps {
  variant: PlatformStateVariant;
  storeSlug?: string;
  businessName?: string;
  title?: string;
  message?: string;
  contactPhone?: string;
  dashboardUrl?: string;
  onRetry?: () => void;
  onNavigateToStore?: (slug: string) => void;
  onTrackOrder?: (orderCode: string) => void;
}

function resolveDashboardUrl(explicit?: string): string {
  if (explicit) return explicit.replace(/\/+$/, "");
  const envUrl =
    typeof process !== "undefined"
      ? (process.env.NEXT_PUBLIC_DASHBOARD_URL || "").trim()
      : "";
  if (envUrl) return envUrl.replace(/\/+$/, "");
  if (
    typeof window !== "undefined" &&
    (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
  ) {
    return `http://${window.location.hostname}:3000`;
  }
  return "https://caterlog.vercel.app";
}

function CaterlogWordmark() {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white font-black text-sm flex items-center justify-center shadow-sm">
        C
      </div>
      <span className="text-sm font-black tracking-tight text-slate-900">
        Caterlog<span className="text-emerald-600">.store</span>
      </span>
    </div>
  );
}

export function PlatformStateScreen({
  variant,
  storeSlug,
  businessName,
  title,
  message,
  contactPhone,
  dashboardUrl,
  onRetry,
  onNavigateToStore,
  onTrackOrder,
}: PlatformStateScreenProps) {
  const [storeInput, setStoreInput] = useState("");
  const [orderInput, setOrderInput] = useState("");
  const [copiedNotice, setCopiedNotice] = useState(false);

  const dashUrl = resolveDashboardUrl(dashboardUrl);

  const handleFindStore = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = storeInput.trim().toLowerCase().replace(/^@/, "").replace(/[^a-z0-9-]/g, "");
    if (!clean) return;
    if (onNavigateToStore) {
      onNavigateToStore(clean);
    } else if (typeof window !== "undefined") {
      window.location.href = `/${encodeURIComponent(clean)}`;
    }
  };

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = orderInput.trim().toUpperCase();
    if (!clean) return;
    if (onTrackOrder) {
      onTrackOrder(clean);
    } else if (typeof window !== "undefined") {
      window.location.href = `/track/${encodeURIComponent(clean)}`;
    }
  };

  const defaults: Record<
    PlatformStateVariant,
    {
      badge: string;
      badgeCls: string;
      iconBg: string;
      icon: React.ReactNode;
      heading: string;
      body: string;
    }
  > = {
    not_found: {
      badge: "404 · Storefront Not Found",
      badgeCls: "bg-slate-100 text-slate-700 border-slate-200",
      iconBg: "bg-slate-900 text-white",
      icon: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-5.2-5.2m0 0A7.5 7.5 0 105.2 5.2a7.5 7.5 0 0010.6 10.6z"
          />
        </svg>
      ),
      heading: storeSlug
        ? `We couldn't find "@${storeSlug}"`
        : "This storefront link doesn't exist",
      body: storeSlug
        ? `The store handle "${storeSlug}" isn't active on Caterlog yet — it may have been renamed, mistyped, or is still available to claim.`
        : "The link you followed may be outdated or mistyped. Search for a verified store below or track an existing order.",
    },
    maintenance: {
      badge: "Scheduled Maintenance",
      badgeCls: "bg-amber-50 text-amber-800 border-amber-200",
      iconBg: "bg-amber-500 text-white",
      icon: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M11.42 15.17L17.25 21A2.652 2.652 0 0021 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.384.74-.626 1.208-.766M11.42 15.17l-4.655 5.653a2.548 2.548 0 11-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 004.486-6.336l-3.276 3.277a3.004 3.004 0 01-2.25-2.25l3.276-3.276a4.5 4.5 0 00-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085"
          />
        </svg>
      ),
      heading: businessName
        ? `${businessName} is taking a short break`
        : "Storefront Under Maintenance",
      body: "We're refreshing our catalog and restocking inventory. Check back shortly — your orders and tracking links remain active.",
    },
    coming_soon: {
      badge: "Launching Soon",
      badgeCls: "bg-emerald-50 text-emerald-800 border-emerald-200",
      iconBg: "bg-emerald-600 text-white",
      icon: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15.59 14.37a6 6 0 01-5.84 7.38v-4.8m5.84-2.58a14.98 14.98 0 006.16-12.12A14.98 14.98 0 009.631 8.41m5.96 5.96a14.926 14.926 0 01-5.841 2.58m-.119-8.54a6 6 0 00-7.381 5.84h4.8m2.581-5.84a14.927 14.927 0 00-2.58 5.84m2.699 2.7c-.103.021-.207.041-.311.06a15.09 15.09 0 01-2.448-2.448 14.9 14.9 0 01.06-.312m-2.24 2.39a4.493 4.493 0 00-1.757 4.306 4.493 4.493 0 004.306-1.758M16.5 9a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z"
          />
        </svg>
      ),
      heading: businessName ? `${businessName} is launching soon` : "Something great is coming soon",
      body: "This storefront is getting its final touches. Bookmark this link and check back soon for the grand opening.",
    },
    error: {
      badge: "Temporary Connection Issue",
      badgeCls: "bg-rose-50 text-rose-700 border-rose-200",
      iconBg: "bg-rose-600 text-white",
      icon: (
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
          />
        </svg>
      ),
      heading: "We couldn't reach this storefront right now",
      body: "Please check your internet connection and try again. If the issue persists, the store may be updating.",
    },
  };

  const meta = defaults[variant];
  const cleanPhone = contactPhone ? contactPhone.replace(/[^0-9]/g, "") : "";

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-emerald-50/40 text-slate-900 flex flex-col">
      {/* Top Bar */}
      <header className="w-full max-w-5xl mx-auto px-5 py-5 flex items-center justify-between">
        <a href="/" className="hover:opacity-90 transition-opacity">
          <CaterlogWordmark />
        </a>
        <a
          href={dashUrl}
          className="px-4 py-2 rounded-full text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors"
        >
          Open Vendor Dashboard →
        </a>
      </header>

      {/* Main Centered Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="max-w-xl w-full bg-white rounded-3xl border border-slate-200/80 shadow-[0_24px_70px_-15px_rgba(15,23,42,0.12)] p-7 sm:p-10 text-center space-y-6">
          <div className="flex flex-col items-center gap-4">
            <div className={`w-16 h-16 rounded-2xl ${meta.iconBg} flex items-center justify-center shadow-md`}>
              {meta.icon}
            </div>
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${meta.badgeCls}`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              {meta.badge}
            </span>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
              {title || meta.heading}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
              {message || meta.body}
            </p>
          </div>

          {/* Interactive Actions by Variant */}
          {variant === "not_found" && (
            <div className="space-y-4 pt-2">
              <form onSubmit={handleFindStore} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={storeInput}
                  onChange={(e) => setStoreInput(e.target.value)}
                  placeholder="Enter a store handle (e.g. my-brand)..."
                  className="flex-1 px-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition-colors cursor-pointer shrink-0"
                >
                  Visit Storefront
                </button>
              </form>

              <form onSubmit={handleTrack} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={orderInput}
                  onChange={(e) => setOrderInput(e.target.value)}
                  placeholder="Track an order code (e.g. ORD-1001)..."
                  className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/15"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors cursor-pointer shrink-0"
                >
                  Track Order
                </button>
              </form>

              <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="/"
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
                >
                  ← Back to Caterlog Hub
                </a>
                <a
                  href={dashUrl}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 transition-colors"
                >
                  {storeSlug ? `Claim "@${storeSlug}" Free →` : "Launch Your Free Store →"}
                </a>
              </div>
            </div>
          )}

          {variant === "maintenance" && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => (onRetry ? onRetry() : window.location.reload())}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Check Store Status
              </button>
              {cleanPhone && (
                <a
                  href={`https://wa.me/${cleanPhone}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors"
                >
                  Contact Store on WhatsApp
                </a>
              )}
              <a
                href="/"
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors"
              >
                Explore Caterlog
              </a>
            </div>
          )}

          {variant === "coming_soon" && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    void navigator.clipboard?.writeText(window.location.href);
                    setCopiedNotice(true);
                    window.setTimeout(() => setCopiedNotice(false), 3000);
                  }
                }}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
              >
                {copiedNotice ? "✓ Store Link Copied" : "Copy Store Link"}
              </button>
              <a
                href={dashUrl}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors"
              >
                Build Your Own Store
              </a>
            </div>
          )}

          {variant === "error" && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => (onRetry ? onRetry() : window.location.reload())}
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Try Again
              </button>
              <a
                href="/"
                className="px-5 py-2.5 rounded-xl text-xs font-bold bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors"
              >
                Go to Caterlog Hub
              </a>
            </div>
          )}
        </div>
      </main>

      <footer className="py-6 text-center text-[11px] text-slate-400">
        Powered by <strong className="text-slate-600">Caterlog Commerce</strong> · Instant Storefronts, Escrow Checkout &amp; Supplier Sync
      </footer>
    </div>
  );
}

/**
 * Engaging Portal Home rendered when someone visits the Storefront base URL (`/`).
 */
export function StorefrontPortalHome({ dashboardUrl }: { dashboardUrl?: string }) {
  const [storeHandle, setStoreHandle] = useState("");
  const [orderCode, setOrderCode] = useState("");
  const [formHint, setFormHint] = useState<string | null>(null);
  const dashUrl = resolveDashboardUrl(dashboardUrl);

  const handleOpenStore = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = storeHandle.trim().toLowerCase().replace(/^@/, "").replace(/[^a-z0-9-]/g, "");
    if (!clean) {
      setFormHint("Enter a store handle (e.g. my-brand) to open that storefront.");
      return;
    }
    setFormHint(null);
    window.location.href = `/${encodeURIComponent(clean)}`;
  };

  const handleTrackOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = orderCode.trim().toUpperCase();
    if (!clean) {
      setFormHint("Enter an order code (e.g. ORD-1001) to view your live receipt.");
      return;
    }
    setFormHint(null);
    window.location.href = `/track/${encodeURIComponent(clean)}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-emerald-50/40 text-slate-900 flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-5 py-5 flex items-center justify-between">
        <CaterlogWordmark />
        <div className="flex items-center gap-2.5">
          <a
            href={dashUrl}
            className="px-4 py-2 rounded-full text-xs font-bold text-slate-700 hover:bg-slate-100 transition-colors"
          >
            Vendor Sign In
          </a>
          <a
            href={dashUrl}
            className="px-4 py-2 rounded-full text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-xs transition-colors"
          >
            Launch Free Store →
          </a>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="max-w-3xl w-full text-center space-y-6">
          <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Verified Storefronts · Instant Escrow Checkout · Live Delivery Tracking
          </span>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 leading-[1.1]">
            Shop Verified Stores or Launch Your Own in Minutes
          </h1>

          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
            Every Caterlog merchant gets a fast, mobile-ready online storefront with real-time
            inventory, automated bank transfer &amp; card checkout, and live order tracking.
          </p>

          {formHint && (
            <div className="max-w-lg mx-auto px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
              {formHint}
            </div>
          )}

          {/* Two Interactive Engagement Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 text-left">
            <form
              onSubmit={handleOpenStore}
              className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-3.5"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-black text-sm">
                  🛍️
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Find a Storefront</h2>
                  <p className="text-[11px] text-slate-500">Jump straight to any merchant&apos;s catalog</p>
                </div>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={storeHandle}
                  onChange={(e) => setStoreHandle(e.target.value)}
                  placeholder="Store handle (e.g. my-brand)"
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                >
                  Open
                </button>
              </div>
            </form>

            <form
              onSubmit={handleTrackOrder}
              className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-3.5"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center font-black text-sm">
                  📦
                </div>
                <div>
                  <h2 className="text-sm font-extrabold text-slate-900">Track Your Order</h2>
                  <p className="text-[11px] text-slate-500">View live payment status &amp; courier receipt</p>
                </div>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={orderCode}
                  onChange={(e) => setOrderCode(e.target.value)}
                  placeholder="Order code (e.g. ORD-1001)"
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
                >
                  Track
                </button>
              </div>
            </form>
          </div>

          {/* Merchant Conversion Banner */}
          <div className="mt-6 bg-slate-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-left shadow-lg">
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-400">
                For Vendors &amp; Dropshippers
              </p>
              <h3 className="text-lg font-black">Ready to get your own branded storefront?</h3>
              <p className="text-xs text-slate-300">
                Real-time inventory, supplier dropshipping network, and automated payment splits.
              </p>
            </div>
            <a
              href={dashUrl}
              className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black transition-colors shrink-0"
            >
              Create Your Store Free →
            </a>
          </div>
        </div>
      </main>

      <footer className="py-6 text-center text-[11px] text-slate-400">
        © {new Date().getFullYear()} Caterlog Commerce · All rights reserved.
      </footer>
    </div>
  );
}
