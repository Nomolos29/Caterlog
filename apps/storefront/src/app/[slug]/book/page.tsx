"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { LiveStorefrontPageClient } from "@/lib/storefront-blocks";

function VendorBookInner() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug ? decodeURIComponent(params.slug) : "store";
  return <LiveStorefrontPageClient slug={slug} initialPage="book" />;
}

export default function VendorBookPage() {
  return (
    <Suspense fallback={null}>
      <VendorBookInner />
    </Suspense>
  );
}
