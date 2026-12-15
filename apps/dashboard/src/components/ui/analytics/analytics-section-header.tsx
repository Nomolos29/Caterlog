"use client";

import type { ReactNode } from "react";

export function AnalyticsSectionHeader({
  pillar,
  title,
  description,
  action,
}: {
  pillar: string;
  title: ReactNode;
  description: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-200 pb-3">
      <div>
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded-md bg-gray-900 text-white text-[10px] font-extrabold uppercase">
            {pillar}
          </span>
          <h2 className="text-base sm:text-lg font-bold text-gray-900">{title}</h2>
        </div>
        <p className="text-xs text-gray-500 mt-0.5">{description}</p>
      </div>
      {action}
    </div>
  );
}
