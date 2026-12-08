import React from "react";

export const metadata = {
  title: "Privacy Policy — Caterlog",
  description: "How Caterlog collects, protects, and processes merchant and shopper data.",
};

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 py-12 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto bg-white rounded-3xl border border-slate-200 p-7 sm:p-10 shadow-xs space-y-6">
        <div className="space-y-1.5 border-b border-slate-100 pb-5">
          <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
            Caterlog Commerce OS
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Privacy Policy</h1>
          <p className="text-xs text-slate-500">Last updated: December 2026</p>
        </div>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-extrabold text-slate-900">1. Information We Collect</h2>
          <p>
            We collect only the information required to operate your storefront and fulfill orders:
            merchant business identity, email address, phone number, payout bank details, product
            catalog data, and shopper checkout details (name, phone number, delivery address, and
            order records).
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-extrabold text-slate-900">2. Data Isolation &amp; Security</h2>
          <p>
            Every merchant store runs with strict tenant isolation. Passwords and 6-digit security
            passcodes are protected with memory-hard scrypt hashing, session tokens use SHA3-512
            digests with 15-minute inactivity standby locking and 8-hour hard session expiry, and
            all data in transit is encrypted over HTTPS/TLS.
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-extrabold text-slate-900">3. Third-Party Processors</h2>
          <p>
            We share only minimal transaction or messaging metadata with verified infrastructure
            partners (Monnify for payment settlement, Meta WhatsApp Cloud API for messaging, and
            dispatch couriers for order delivery). We never sell merchant or shopper data.
          </p>
        </section>

        <section className="space-y-2 text-sm text-slate-700 leading-relaxed">
          <h2 className="text-base font-extrabold text-slate-900">4. Your Rights &amp; Data Deletion</h2>
          <p>
            You may request export or deletion of your account data at any time by emailing{" "}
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
