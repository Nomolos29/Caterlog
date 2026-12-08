import React from "react";

export const metadata = {
  title: "Privacy Policy — Caterlog Storefronts",
  description: "How shopper checkout and delivery information is protected on Caterlog storefronts.",
};

export default function StorefrontPrivacyPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 p-7 sm:p-10 shadow-xs space-y-6">
        <div className="space-y-1.5 border-b border-slate-100 pb-5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
            Caterlog Verified Storefronts
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Privacy Policy</h1>
          <p className="text-xs text-slate-500">Last updated: December 2026</p>
        </div>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-extrabold text-slate-900">1. Shopper Information</h2>
          <p>
            Information you provide at checkout (name, phone number, email, and delivery address)
            is used strictly to process your payment, confirm your order, and coordinate doorstep
            delivery with the merchant and dispatch courier.
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-extrabold text-slate-900">2. Security &amp; Retention</h2>
          <p>
            All storefront connections are encrypted via HTTPS/TLS. We never sell shopper personal
            information to third-party advertisers.
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-extrabold text-slate-900">3. Contact</h2>
          <p>
            For privacy or data deletion requests, contact{" "}
            <a href="mailto:privacy@caterlog.store" className="text-emerald-700 font-bold underline">
              privacy@caterlog.store
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
