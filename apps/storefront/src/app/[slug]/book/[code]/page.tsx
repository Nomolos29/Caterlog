"use client";

import { Suspense } from "react";
import { useParams, useRouter } from "next/navigation";
import { PublicAppointmentStatusCard } from "@/lib/storefront-blocks";

function StoreAppointmentTrackerInner() {
  const params = useParams<{ slug: string; code: string }>();
  const router = useRouter();
  const slug = params?.slug ? decodeURIComponent(params.slug) : "";
  const code = params?.code ? decodeURIComponent(params.code) : "";

  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <PublicAppointmentStatusCard
          bookingCode={code}
          onBack={slug ? () => router.push(`/${encodeURIComponent(slug)}/book`) : undefined}
        />
      </div>
    </main>
  );
}

export default function StoreAppointmentStatusPage() {
  return (
    <Suspense fallback={null}>
      <StoreAppointmentTrackerInner />
    </Suspense>
  );
}
