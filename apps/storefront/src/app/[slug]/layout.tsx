import type { Metadata } from "next";
import type { ReactNode } from "react";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.API_BASE_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://caterlog-backend.vercel.app"
    : "http://127.0.0.1:4000")
).replace(/\/+$/, "");

const STOREFRONT_BASE = (
  process.env.NEXT_PUBLIC_STOREFRONT_URL ||
  process.env.STOREFRONT_URL ||
  "https://caterlog-storefront.vercel.app"
).replace(/\/+$/, "");

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cleanSlug = decodeURIComponent(slug || "").trim();

  try {
    const res = await fetch(
      `${API_BASE}/api/v1/public/storefront/${encodeURIComponent(cleanSlug)}`,
      { next: { revalidate: 180 } }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        vendor?: { businessName?: string; slug?: string; baseCity?: string; baseState?: string };
        storefrontConfig?: { hero?: { headline?: string; subheadline?: string } };
        products?: Array<unknown>;
      };
      const name = data.vendor?.businessName || cleanSlug;
      const headline = data.storefrontConfig?.hero?.headline || `Shop ${name} Online`;
      const desc =
        data.storefrontConfig?.hero?.subheadline ||
        `Browse ${data.products?.length ?? 0} verified items from ${name} (${data.vendor?.baseCity || "Lagos"}, ${data.vendor?.baseState || "Nigeria"}) with instant checkout & live delivery tracking.`;
      const ogImageUrl = `${STOREFRONT_BASE}/${encodeURIComponent(cleanSlug)}/opengraph-image`;

      return {
        title: `${name} — ${headline}`,
        description: desc,
        openGraph: {
          title: `${name} — ${headline}`,
          description: desc,
          url: `${STOREFRONT_BASE}/${encodeURIComponent(cleanSlug)}`,
          siteName: name,
          type: "website",
          images: [
            {
              url: ogImageUrl,
              width: 1200,
              height: 630,
              alt: `${name} Storefront Preview`,
            },
          ],
        },
        twitter: {
          card: "summary_large_image",
          title: `${name} — ${headline}`,
          description: desc,
          images: [ogImageUrl],
        },
      };
    }
  } catch {
    // Fallback metadata below
  }

  return {
    title: `${cleanSlug || "Caterlog"} — Online Storefront`,
    description: "Shop verified products with instant checkout and live delivery tracking on Caterlog.",
  };
}

export default function VendorStorefrontLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
