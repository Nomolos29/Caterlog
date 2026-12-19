"use client";

import { useCallback, useEffect, useState } from "react";
import type {
  PublicStorefrontPayload,
  StorefrontActivePage,
  StorefrontDiscount,
  StorefrontProduct,
  StorefrontShippingZone,
  StorefrontVendorSummary,
} from "./types";
import {
  resolveVendorStorefrontConfig,
  type StorefrontConfig,
} from "./presets";
import { StorefrontRenderer } from "./storefront-renderer";
import { PlatformStateScreen } from "./platform-states";
import { StorefrontPageSkeleton } from "./storefront-skeleton";
import { resolveStorefrontApiBase } from "./primitives";

export interface LiveStorefrontPageClientProps {
  slug?: string;
  tierOverride?: string;
  initialPage?: StorefrontActivePage;
  initialData?: PublicStorefrontPayload | null;
}

function resolveInitialConfig(
  initialData: PublicStorefrontPayload | null | undefined,
  slug: string,
  tierOverride?: string,
): StorefrontConfig | null {
  if (!initialData) return null;
  const roleOrPlan =
    (initialData.vendor.role || "").toUpperCase() === "RESELLER"
      ? "RESELLER"
      : tierOverride || initialData.vendor.subscriptionPlanId || initialData.vendor.role;
  return resolveVendorStorefrontConfig(
    initialData.storefrontConfig,
    roleOrPlan,
    initialData.vendor.businessName,
  );
}

export function LiveStorefrontPageClient({
  slug = "store",
  tierOverride,
  initialPage,
  initialData = null,
}: LiveStorefrontPageClientProps) {
  const [vendor, setVendor] = useState<StorefrontVendorSummary | null>(initialData?.vendor ?? null);
  const [config, setConfig] = useState<StorefrontConfig | null>(() => resolveInitialConfig(initialData, slug, tierOverride));
  const [products, setProducts] = useState<StorefrontProduct[]>(initialData?.products ?? []);
  const [shippingZones, setShippingZones] = useState<StorefrontShippingZone[]>(
    initialData?.shippingZones ?? [],
  );
  const [discounts, setDiscounts] = useState<StorefrontDiscount[]>(initialData?.discounts ?? []);
  const [categories, setCategories] = useState<PublicStorefrontPayload["categories"]>(initialData?.categories ?? []);
  const [marketing, setMarketing] = useState<PublicStorefrontPayload["marketing"]>(initialData?.marketing);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);
  const [errorStatus, setErrorStatus] = useState<
    "not_found" | "server_error" | "network_error" | null
  >(null);
  const [liveConnected, setLiveConnected] = useState(false);

  const getApiHost = useCallback(() => resolveStorefrontApiBase(), []);

  const loadStorefront = useCallback(
    async (showSpinner = false) => {
      if (showSpinner) setLoading(true);
      const slugSegment = slug ? `/${encodeURIComponent(slug)}` : "";
      const query = tierOverride
        ? `?tier=${encodeURIComponent(tierOverride)}`
        : "";
      const relativeUrl = `/api/v1/public/storefront${slugSegment}${query}`;
      const directUrl = `${getApiHost()}${relativeUrl}`;

      try {
        const sid =
          typeof window !== "undefined"
            ? window.localStorage.getItem("caterlog_shopper_sid") || ""
            : "";
        const fetchOpts: RequestInit = {
          cache: "no-store",
          ...(sid ? { headers: { "x-shopper-sid": sid } } : {}),
        };
        let res: Response | null = null;
        try {
          res = await fetch(directUrl, fetchOpts);
        } catch {
          // Only fall back to same-origin proxy on genuine network failure (never on HTTP 404/500)
          res = await fetch(relativeUrl, fetchOpts);
        }

        if (res.status === 404) {
          setErrorStatus("not_found");
          setError(
            `Storefront "${slug}" does not exist or the link is incorrect.`,
          );
          return;
        }
        if (res.status >= 500) {
          setErrorStatus("server_error");
          setError(
            "Our servers hit a temporary snag loading this storefront. Please retry in a moment.",
          );
          return;
        }
        if (!res.ok) {
          let apiMsg = `Could not load storefront (HTTP ${res.status}).`;
          try {
            const errBody = await res.json();
            if (errBody?.error) apiMsg = String(errBody.error);
          } catch {}
          setErrorStatus("server_error");
          setError(apiMsg);
          return;
        }
        setErrorStatus(null);
        const data = (await res.json()) as PublicStorefrontPayload;
        const roleOrPlan =
          (data.vendor.role || "").toUpperCase() === "RESELLER"
            ? "RESELLER"
            : tierOverride || data.vendor.subscriptionPlanId || data.vendor.role;
        const resolvedConfig = resolveVendorStorefrontConfig(
          data.storefrontConfig,
          roleOrPlan,
          data.vendor.businessName,
        );
        setVendor((prev) =>
          JSON.stringify(prev) === JSON.stringify(data.vendor)
            ? prev
            : data.vendor,
        );
        setConfig((prev) =>
          JSON.stringify(prev) === JSON.stringify(resolvedConfig)
            ? prev
            : resolvedConfig,
        );
        const nextProducts = data.products ?? [];
        setProducts((prev) =>
          JSON.stringify(prev) === JSON.stringify(nextProducts)
            ? prev
            : nextProducts,
        );
        const nextZones = data.shippingZones ?? [];
        setShippingZones((prev) =>
          JSON.stringify(prev) === JSON.stringify(nextZones) ? prev : nextZones,
        );
        const nextDiscounts = data.discounts ?? [];
        setDiscounts((prev) =>
          JSON.stringify(prev) === JSON.stringify(nextDiscounts)
            ? prev
            : nextDiscounts,
        );
        if (Array.isArray(data.categories)) {
          setCategories((prev) =>
            JSON.stringify(prev) === JSON.stringify(data.categories)
              ? prev
              : data.categories,
          );
        }
        if (data.marketing) {
          setMarketing((prev) =>
            JSON.stringify(prev) === JSON.stringify(data.marketing)
              ? prev
              : data.marketing,
          );
        }
        setError(null);
      } catch (err) {
        setErrorStatus("network_error");
        setError(
          err instanceof Error && err.message
            ? "Could not reach Caterlog right now. Please check your internet connection and try again."
            : "Network connection error. Please try again.",
        );
      } finally {
        if (showSpinner) setLoading(false);
      }
    },
    [slug, tierOverride, getApiHost],
  );

  useEffect(() => {
    // If server provided initial data, we already have first paint.
    // Skip immediate duplicate fetch; realtime/order events will refresh as needed.
    if (initialData) return;
    void loadStorefront(true);
  }, [loadStorefront]);

  // Real-Time Synchronization via Slug-Scoped BroadcastChannel + Silent Stock-Only Patching
  // Never reloads the page or resets forms/cart; ONLY updates changed stock numbers in place.
  useEffect(() => {
    if (typeof window === "undefined") return;
    setLiveConnected(true);

    let cancelled = false;
    const syncStockOnly = async () => {
      if (cancelled || document.visibilityState !== "visible" || !slug) return;
      try {
        const stockUrl = `${getApiHost()}/api/v1/public/storefront/${encodeURIComponent(slug)}/stock`;
        const res = await fetch(stockUrl, { cache: "no-store" });
        if (!res.ok) return;
        const payload = (await res.json()) as {
          stock?: Record<
            string,
            {
              stockAvailable: number;
              stockTotal: number;
              stockReserved: number;
              variants?: Record<string, { stockAvailable: number }>;
            }
          >;
        };
        const stockMap = payload?.stock;
        if (!stockMap || cancelled) return;

        setProducts((prev) => {
          let changed = false;
          const next = prev.map((prod) => {
            const entry = stockMap[prod.id];
            if (!entry) return prod;
            let prodChanged =
              prod.availableStock !== entry.stockAvailable ||
              prod.stockTotal !== entry.stockTotal ||
              prod.stockReserved !== entry.stockReserved;
            let nextVariants = prod.variants;
            if (prod.variants && prod.variants.length > 0 && entry.variants) {
              nextVariants = prod.variants.map((v) => {
                const vEntry = entry.variants?.[v.id];
                const currAvail = v.availableStock ?? v.stock;
                if (vEntry && currAvail !== vEntry.stockAvailable) {
                  prodChanged = true;
                  return {
                    ...v,
                    stock: vEntry.stockAvailable,
                    availableStock: vEntry.stockAvailable,
                  };
                }
                return v;
              });
            }
            if (!prodChanged) return prod;
            changed = true;
            return {
              ...prod,
              availableStock: entry.stockAvailable,
              stockTotal: entry.stockTotal,
              stockReserved: entry.stockReserved,
              variants: nextVariants,
            };
          });
          return changed ? next : prev;
        });
      } catch {
        // Silent background stock sync — never disrupt shopper UX
      }
    };

    // Zero polling spam: only sync stock on explicit cross-tab commerce actions (ORDER_CREATED / ORDER_PAID)
    // and cart actions inside StorefrontRenderer.
    let bc: BroadcastChannel | null = null;
    if ("BroadcastChannel" in window) {
      bc = new BroadcastChannel("caterlog_realtime_sync");
      bc.onmessage = (ev) => {
        if (
          ev.data?.type === "STOREFRONT_CONFIG_DRAFT" &&
          ev.data?.config &&
          (!ev.data?.slug || ev.data.slug === slug)
        ) {
          setConfig(ev.data.config);
        } else if (
          ev.data?.type === "ORDER_CREATED" ||
          ev.data?.type === "ORDER_PAID"
        ) {
          void syncStockOnly();
        } else if (!ev.data?.slug || ev.data.slug === slug) {
          void loadStorefront(false);
        }
      };
    }

    return () => {
      cancelled = true;
      if (bc) bc.close();
    };
  }, [getApiHost, loadStorefront, slug]);

  if (loading) {
    return <StorefrontPageSkeleton />;
  }

  if (error || !vendor || !config) {
    return (
      <PlatformStateScreen
        variant={errorStatus === "not_found" ? "not_found" : "error"}
        storeSlug={slug}
        title={
          errorStatus === "server_error"
            ? "Temporary Server Error"
            : errorStatus === "network_error"
              ? "Unable to Connect to Caterlog"
              : undefined
        }
        message={errorStatus === "not_found" ? undefined : error || undefined}
        onRetry={() => void loadStorefront(true)}
      />
    );
  }

  return (
    <div className="relative">
      <StorefrontRenderer
        vendor={vendor}
        products={products}
        shippingZones={shippingZones}
        discounts={discounts}
        categories={categories}
        config={config}
        initialPage={initialPage}
        apiBaseUrl={getApiHost()}
        marketing={marketing}
        onOrderCompleted={() => void loadStorefront(false)}
      />
      {liveConnected && (
        <div
          title="Realtime Storefront Sync Active"
          className="fixed bottom-3 left-3 z-40 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md text-white text-[10px] font-semibold flex items-center gap-1.5 pointer-events-none select-none opacity-65"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Live Sync</span>
        </div>
      )}
    </div>
  );
}
