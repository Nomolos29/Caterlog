import React from "react";

export const metadata = {
  title: "Terms of Service — Caterlog Storefronts",
  description: "Terms of Service and Buyer Protection for Caterlog-powered online stores.",
};

export default function StorefrontTermsPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 p-7 sm:p-10 shadow-xs space-y-6">
        <div className="space-y-1.5 border-b border-slate-100 pb-5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
            Caterlog Verified Storefronts
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Terms of Service</h1>
          <p className="text-xs text-slate-500">Last updated: December 2026</p>
        </div>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-extrabold text-slate-900">1. Purchases &amp; Stock Reservation</h2>
          <p>
            When you place an order on a Caterlog-powered storefront, inventory is reserved for the
            checkout payment window shown on your invoice. Unpaid reservations expire automatically
            so items return to live stock.
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-extrabold text-slate-900">2. Payments &amp; Fulfillment</h2>
          <p>
            Each merchant is responsible for accurately describing products, pricing, and shipping
            zones. Orders are fulfilled directly by the merchant or their verified wholesale
            supplier, with live status updates sent to your contact number.
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-extrabold text-slate-900">3. Disputes &amp; Support</h2>
          <p>
            For order issues or buyer protection inquiries, reach out to the merchant directly or
            email{" "}
            <a href="mailto:support@caterlog.store" className="text-emerald-700 font-bold underline">
              support@caterlog.store
            </a>{" "}
            with your order code.
          </p>
        </section>
      </div>
    </main>
  );
}
