"use client";

import Link from "next/link";

export default function DashboardNotFoundPage() {
  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-emerald-50/40 text-slate-900 flex flex-col items-center justify-center px-4 py-12">
      <div className="max-w-lg w-full bg-white rounded-3xl border border-slate-200/80 shadow-[0_24px_70px_-15px_rgba(15,23,42,0.12)] p-8 sm:p-10 text-center space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-slate-900 text-white flex items-center justify-center mx-auto shadow-md text-2xl font-black">
          404
        </div>
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
            Page Not Found
          </span>
          <h1 className="text-2xl font-black tracking-tight text-slate-900">
            This dashboard route doesn&apos;t exist
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            The link you followed may have moved or been mistyped. Jump back to your Caterlog
            Command Dashboard to manage your products, orders, and storefront.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="px-6 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition-colors"
          >
            ← Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
