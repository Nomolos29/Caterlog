import React from "react";

export const metadata = {
  title: "Terms of Service — Caterlog",
  description: "Caterlog Commerce OS Terms of Service, Escrow, Payouts, and Merchant Acceptable Use.",
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 p-7 sm:p-10 shadow-xs space-y-6">
        <div className="space-y-1.5 border-b border-slate-100 pb-5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
            Caterlog Commerce OS
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Terms of Service</h1>
          <p className="text-xs text-slate-500">Last updated: December 2026</p>
        </div>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-extrabold text-slate-900">1. Platform Overview</h2>
          <p>
            Caterlog provides online storefronts, inventory &amp; order management, automated
            messaging commerce tools, and payment-link settlement infrastructure for Solo Brands,
            Dropshippers, Retail Vendors, and Wholesale Suppliers. By creating an account or
            completing a purchase through a Caterlog storefront, you agree to these Terms.
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-extrabold text-slate-900">2. Payments, Escrow &amp; Settlements</h2>
          <p>
            Payments processed through Monnify virtual accounts or integrated payment rails are
            settled in accordance with the merchant&apos;s verified Trust Tier and split-settlement
            rules. Shipping fees and supplier pass-through costs are separated from merchant net
            revenue. Caterlog reserves the right to hold or freeze payouts for up to 72 hours during
            bank-account modifications or fraud investigations.
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-extrabold text-slate-900">3. Subscriptions &amp; 1-Week Grace Period</h2>
          <p>
            Paid plans renew according to the chosen billing cycle (Monthly or Annually). Automated
            reminders are sent 1 week, 3 days, and 1 day before renewal. If a subscription is not
            renewed, a 7-day grace period applies, after which premium features pause while all
            merchant data remains safely preserved until reactivation.
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-extrabold text-slate-900">4. Account Security &amp; Acceptable Use</h2>
          <p>
            Merchants must safeguard their login credentials and 6-digit security passcode. Sale of
            illegal, counterfeit, or prohibited goods is strictly forbidden and results in immediate
            account suspension.
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-extrabold text-slate-900">5. Contact</h2>
          <p>
            For legal, compliance, or dispute inquiries, contact{" "}
            <a href="mailto:support@caterlog.store" className="text-emerald-700 font-bold underline">
              support@caterlog.store
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
