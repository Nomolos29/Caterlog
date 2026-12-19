"use client";

import React from "react";
import type { MarketingState } from "@/hooks/use-marketing-state";
import { StatCard } from "@/components/utility";

interface CustomerSegmentsTabProps {
  marketing: MarketingState;
}

export function CustomerSegmentsTab({ marketing }: CustomerSegmentsTabProps) {
  const { segments } = marketing;

  if (!segments) {
    return (
      <div className="p-8 text-center rounded-2xl border border-dashed border-slate-200 text-xs text-slate-500">
        Customer segments are not available yet.
      </div>
    );
  }

  const cards = [
    {
      title: "🔁 Repeat Buyers (2+ Orders)",
      count: segments.repeatBuyers.length,
      desc: "Your most loyal returning shoppers.",
    },
    {
      title: "💎 High Spenders (₦50,000+)",
      count: segments.highSpenders.length,
      desc: "VIP customers ideal for early drops.",
    },
    {
      title: "⏳ Inactive (30+ Days)",
      count: segments.inactive30d.length,
      desc: "Targets for a win-back promo.",
    },
    {
      title: "📬 Newsletter Only",
      count: segments.newsletterOnly.length,
      desc: "Subscribed leads who haven't ordered yet.",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {cards.map((seg) => (
        <StatCard
          key={seg.title}
          label={seg.title}
          value={seg.count}
          subtext={seg.desc}
        />
      ))}
    </div>
  );
}

export default CustomerSegmentsTab;
