"use client";

import React, { useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { resolveStorefrontApiBase } from "@caterlog/storefront-blocks";

interface PublicLeadFormPayload {
  vendor: { slug: string; businessName: string; whatsappPhone: string | null };
  form: {
    id: string;
    slug: string;
    title: string;
    description: string;
    fields: Array<{
      key: string;
      label: string;
      type: "text" | "email" | "phone" | "number" | "textarea" | "select" | "checkbox";
      required: boolean;
      placeholder?: string;
      options?: string[];
    }>;
    autoReplyMessage: string;
  };
}

export default function PublicLeadCaptureFormPage() {
  const params = useParams<{ slug: string; formSlug: string }>();
  const searchParams = useSearchParams();
  const slug = params?.slug ? decodeURIComponent(params.slug) : "";
  const formSlug = params?.formSlug ? decodeURIComponent(params.formSlug) : "";

  const [payload, setPayload] = useState<PublicLeadFormPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [autoReply, setAutoReply] = useState<string | null>(null);

  const fetchWithFallback = async (relPath: string, init?: RequestInit) => {
    const apiHost = resolveStorefrontApiBase();
    try {
      const res = await fetch(`${apiHost}${relPath}`, init);
      if (res.status === 404 && apiHost) {
        return await fetch(relPath, init);
      }
      return res;
    } catch {
      return await fetch(relPath, init);
    }
  };

  useEffect(() => {
    if (!slug || !formSlug) return;
    fetchWithFallback(
      `/api/v1/public/storefront/${encodeURIComponent(slug)}/forms/${encodeURIComponent(formSlug)}`,
      { cache: "no-store" }
    )
      .then(async (res) => {
        if (!res.ok) throw new Error("This form could not be found or is no longer active.");
        return (await res.json()) as PublicLeadFormPayload;
      })
      .then((data) => setPayload(data))
      .catch((err) => setError(err instanceof Error ? err.message : "Form not found."))
      .finally(() => setLoading(false));
  }, [slug, formSlug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetchWithFallback(
        `/api/v1/public/storefront/${encodeURIComponent(slug)}/forms/${encodeURIComponent(formSlug)}/submit`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            phone,
            email: email || undefined,
            answers,
            utmCampaign: searchParams?.get("utm_campaign") || undefined,
          }),
        }
      );
      const data = (await res.json()) as { error?: string; autoReplyMessage?: string };
      if (!res.ok) throw new Error(data.error || "Could not submit form.");
      setAutoReply(
        data.autoReplyMessage ||
          "Thank you! Your inquiry has been sent directly to the store."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit form.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-xs font-semibold text-slate-500">
        Loading form…
      </div>
    );
  }

  if (!payload) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-3">
          <div className="text-3xl">📋</div>
          <h1 className="text-lg font-black text-slate-900">Form Unavailable</h1>
          <p className="text-xs text-slate-500">{error || "This form is no longer active."}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 flex items-center justify-center">
      <div className="max-w-lg w-full bg-white rounded-[28px] border border-slate-200 shadow-xl p-7 sm:p-9 space-y-6">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
            <span>{payload.vendor.businessName}</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            {payload.form.title}
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            {payload.form.description}
          </p>
        </div>

        {autoReply ? (
          <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
            <div className="text-3xl">✅</div>
            <h2 className="text-base font-black text-emerald-950">Inquiry Received!</h2>
            <p className="text-xs text-emerald-800 leading-relaxed">{autoReply}</p>
            <a
              href={`/${encodeURIComponent(payload.vendor.slug)}`}
              className="inline-block mt-2 px-5 py-2.5 rounded-xl bg-[#0d5c3a] text-white text-xs font-bold"
            >
              Visit {payload.vendor.businessName} Storefront →
            </a>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                {error}
              </div>
            )}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  WhatsApp Phone *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+234 801 234 5678"
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600"
                />
              </div>
            </div>

            {payload.form.fields.map((field) => (
              <div key={field.key}>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  {field.label} {field.required ? "*" : ""}
                </label>
                {field.type === "textarea" ? (
                  <textarea
                    rows={3}
                    required={field.required}
                    placeholder={field.placeholder || ""}
                    value={answers[field.key] || ""}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600"
                  />
                ) : field.type === "select" ? (
                  <select
                    required={field.required}
                    value={answers[field.key] || ""}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600"
                  >
                    <option value="">{field.placeholder || "Select an option..."}</option>
                    {(field.options || []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : field.type === "checkbox" ? (
                  <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      required={field.required}
                      checked={answers[field.key] === "Yes"}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [field.key]: e.target.checked ? "Yes" : "No",
                        }))
                      }
                    />
                    <span>{field.placeholder || field.label}</span>
                  </label>
                ) : (
                  <input
                    type={field.type === "phone" ? "tel" : field.type}
                    required={field.required}
                    placeholder={field.placeholder || ""}
                    value={answers[field.key] || ""}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [field.key]: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:border-emerald-600"
                  />
                )}
              </div>
            ))}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-[#0d5c3a] hover:bg-[#0b4b2f] disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer"
            >
              {submitting ? "Submitting…" : "Submit Inquiry →"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
