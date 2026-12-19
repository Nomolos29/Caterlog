import { Suspense } from "react";
import { ProductPageSkeleton } from "@/lib/storefront-blocks";
import type { PublicStorefrontPayload } from "@/lib/storefront-blocks";
import ProductPageClient from "./product-client";

export const revalidate = 60;

const API_BASE = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.API_BASE_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://caterlog-backend.vercel.app"
    : "http://127.0.0.1:4000")
).replace(/\/+$/, "");

async function getInitialStorefront(slug: string): Promise<PublicStorefrontPayload | null> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/public/storefront/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
      headers: { accept: "application/json" },
    });
    if (!res.ok) return null;
    return (await res.json()) as PublicStorefrontPayload;
  } catch {
    return null;
  }
}

export default async function SingleProductFunnelPage({
  params,
}: {
  params: Promise<{ slug: string; sku: string }>;
}) {
  const { slug: rawSlug, sku: rawSku } = await params;
  const slug = rawSlug ? decodeURIComponent(rawSlug) : "";
  const sku = rawSku ? decodeURIComponent(rawSku) : "";
  const initialPayload = slug ? await getInitialStorefront(slug) : null;

  return (
    <Suspense fallback={<ProductPageSkeleton />}>
      <ProductPageClient slug={slug} sku={sku} initialPayload={initialPayload} />
    </Suspense>
  );
}
