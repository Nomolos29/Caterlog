"use client";

import React, { useState } from "react";
import type { MarketingState } from "@/hooks/use-marketing-state";
import { Button, CopyButton } from "@/components/utility";
import { notify } from "@/components/utility/feedback-provider";

interface MarketingCampaignsTabProps {
  marketing: MarketingState;
}

export function MarketingCampaignsTab({
  marketing,
}: MarketingCampaignsTabProps) {
  const {
    campaigns,
    storefrontBaseUrl,
    busy,
    createCampaign,
    deleteCampaign,
  } = marketing;

  const [campName, setCampName] = useState("");
  const [campSource, setCampSource] = useState("instagram");
  const [campMedium, setCampMedium] = useState("social");
  const [campSlug, setCampSlug] = useState("");

  const handleCreateCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!campName.trim()) return;
    const ok = await createCampaign({
      name: campName.trim(),
      utmSource: campSource,
      utmMedium: campMedium,
      utmCampaign:
        campSlug.trim() ||
        campName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-"),
    });
    if (ok) {
      setCampName("");
      setCampSlug("");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleCreateCampaign}
        className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 space-y-3"
      >
        <h3 className="text-sm font-bold text-slate-900">
          Create Trackable UTM Link
        </h3>
        <input
          type="text"
          required
          placeholder="Campaign Name"
          value={campName}
          onChange={(e) => setCampName(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            value={campSource}
            onChange={(e) => setCampSource(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
          >
            <option value="instagram">Instagram</option>
            <option value="tiktok">TikTok</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="facebook">Facebook</option>
            <option value="influencer">Influencer</option>
          </select>
          <input
            type="text"
            placeholder="Medium"
            value={campMedium}
            onChange={(e) => setCampMedium(e.target.value)}
            className="px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
        </div>
        <input
          type="text"
          placeholder="utm_campaign slug (auto if blank)"
          value={campSlug}
          onChange={(e) => setCampSlug(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
        />
        <Button type="submit" variant="solid" fullWidth disabled={busy}>
          Generate Link →
        </Button>
      </form>

      <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-900">
          Active Campaign Links ({campaigns.length})
        </h3>
        {campaigns.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
            No campaign UTM links yet. Create one on the left to track clicks
            and leads.
          </div>
        ) : (
          campaigns.map((c) => {
            const fullUrl = `${storefrontBaseUrl}?utm_source=${encodeURIComponent(c.utmSource)}&utm_medium=${encodeURIComponent(c.utmMedium)}&utm_campaign=${encodeURIComponent(c.utmCampaign)}`;
            return (
              <div
                key={c.id}
                className="p-3.5 rounded-xl border border-slate-200 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold text-slate-900">
                    {c.name}
                  </div>
                  <div className="flex items-center gap-3 text-xs font-bold">
                    <span className="text-emerald-700">{c.clicks} clicks</span>
                    <span className="text-indigo-700">{c.leads} leads</span>
                    <Button
                      variant="ghost"
                      size="xs"
                      disabled={busy}
                      onClick={() => void deleteCampaign(c.id)}
                      className="text-rose-600 hover:text-rose-700"
                    >
                      Delete
                    </Button>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-[10px] bg-slate-50 px-2 py-1 rounded truncate text-slate-600">
                    {fullUrl}
                  </code>
                  <CopyButton
                    value={fullUrl}
                    label="Copy"
                    copiedLabel="Copied!"
                    variant="highlight"
                    size="xs"
                    onCopied={() =>
                      notify.success("Campaign link copied to clipboard!")
                    }
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default MarketingCampaignsTab;
