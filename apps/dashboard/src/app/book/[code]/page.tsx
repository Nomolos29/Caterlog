"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { PublicAppointmentStatusCard } from "@/lib/storefront-presets";

function DashboardBookTrackerInner() {
  const params = useParams<{ code: string }>();
  const code = params?.code ? decodeURIComponent(params.code) : "";

  return (
    <main className="min-h-screen bg-gray-50 py-10 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-emerald-700">
            Caterlog Booking Tracker
          </p>
          <h1 className="text-2xl sm:text-3xl font-black text-gray-900 mt-1">
            Manage Your Appointment
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-1">
            View real-time confirmation status, reschedule to a new open slot, or
            cancel your booking.
          </p>
        </div>

        <PublicAppointmentStatusCard bookingCode={code} />
      </div>
    </main>
  );
}

export default function DashboardBookStatusPage() {
  return (
    <Suspense fallback={null}>
      <DashboardBookTrackerInner />
    </Suspense>
  );
}
