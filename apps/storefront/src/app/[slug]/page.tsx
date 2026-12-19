import { Suspense } from "react";
import { LiveStorefrontPageClient, StorefrontPageSkeleton } from "@/lib/storefront-blocks";
import type { PublicStorefrontPayload } from "@/lib/storefront-blocks";

export const revalidate = 60;

const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.API_BASE_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://caterlog-backend.vercel.app"
    : "http://127.0.0.1:4000")
).replace(/\/+$/, "");

async function getInitialStorefront(slug: string, tierOverride?: string): Promise<PublicStorefrontPayload | null> {
  try {
    const slugSegment = `/${encodeURIComponent(slug)}`;
    const query = tierOverride ? `?tier=${encodeURIComponent(tierOverride)}` : "";
    const res = await fetch(`${API_BASE}/api/v1/public/storefront${slugSegment}${query}`, {
      next: { revalidate: 60 },
      headers: { accept: "application/json" },
    });
    if (!res.ok) return null;
    return (await res.json()) as PublicStorefrontPayload;
  } catch {
    return null;
  }
}

export default async function VendorSlugStorefrontPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tier?: string; page?: string }>;
}) {
  const { slug: rawSlug } = await params;
  const sp = await searchParams;
  const slug = rawSlug ? decodeURIComponent(rawSlug) : "store";
  const tierOverride = sp?.tier;
  const initialPage = sp?.page as any;

  const initialData = await getInitialStorefront(slug, tierOverride);

  return (
    <Suspense fallback={<StorefrontPageSkeleton />}>
      <LiveStorefrontPageClient
        slug={slug}
        tierOverride={tierOverride}
        initialPage={initialPage}
        initialData={initialData}
      />
    </Suspense>
  );
}
