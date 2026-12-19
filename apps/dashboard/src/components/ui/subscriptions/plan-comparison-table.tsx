"use client";

import React from "react";
import {
  COMPARISON_ROWS,
  SUBSCRIPTION_FAQS,
} from "@/lib/subscriptions/subscriptions-helpers";

export interface PlanComparisonTableProps {
  expandedFaq: number | null;
  onToggleFaq: (index: number) => void;
}

export function PlanComparisonTable({
  expandedFaq,
  onToggleFaq,
}: PlanComparisonTableProps) {
  return (
    <>
      {/* Feature Comparison Matrix Table */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900 tracking-tight">
            Compare all plan features
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Detailed breakdown comparing Reseller ($5), Starter ($10), Growth
            ($15), and Pro Concierge ($20).
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-gray-200 text-center whitespace-nowrap">
                <th className="py-3 px-4 font-bold text-gray-900 text-left whitespace-nowrap">
                  Feature
                </th>
                <th className="py-3 px-4 font-bold text-blue-900 whitespace-nowrap">
                  Reseller ($5)
                </th>
                <th className="py-3 px-4 font-bold text-amber-900 whitespace-nowrap">
                  Starter ($10)
                </th>
                <th className="py-3 px-4 font-bold text-emerald-900 bg-emerald-50/50 rounded-t-lg whitespace-nowrap">
                  Growth ($15)
                </th>
                <th className="py-3 px-4 font-bold text-indigo-900 whitespace-nowrap">
                  Pro Concierge ($20)
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {COMPARISON_ROWS.map((section, sIdx) => (
                <React.Fragment key={sIdx}>
                  <tr className="bg-gray-50/70">
                    <td
                      colSpan={5}
                      className="py-2 px-4 font-bold text-[10px] uppercase tracking-wider text-gray-600 whitespace-nowrap"
                    >
                      {section.category}
                    </td>
                  </tr>
                  {section.items.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className="hover:bg-gray-50/50 transition-colors text-center whitespace-nowrap"
                    >
                      <td className="py-3 px-4 text-left text-gray-700 font-semibold text-[11px] whitespace-nowrap">
                        {row.name}
                      </td>
                      <td className="py-3 px-4 text-gray-600 text-[11px] whitespace-nowrap">
                        {row.reseller}
                      </td>
                      <td className="py-3 px-4 text-gray-800 text-[11px] font-medium whitespace-nowrap">
                        {row.starter}
                      </td>
                      <td className="py-3 px-4 font-semibold text-emerald-900 bg-emerald-50/30 text-[11px] whitespace-nowrap">
                        {row.growth}
                      </td>
                      <td className="py-3 px-4 font-semibold text-indigo-900 text-[11px] whitespace-nowrap">
                        {row.pro}
                      </td>
                    </tr>
                  ))}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Frequently Asked Questions */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-lg font-bold text-gray-900">
            Frequently Asked Questions
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Everything you need to know about roles, subscription tiers,
            fulfillment, and payout security.
          </p>
        </div>

        <div className="divide-y divide-gray-100 text-xs">
          {SUBSCRIPTION_FAQS.map((faq, idx) => {
            const isOpen = expandedFaq === idx;
            return (
              <div key={idx} className="py-3.5 group">
                <button
                  type="button"
                  onClick={() => onToggleFaq(idx)}
                  className="w-full flex items-center justify-between text-left font-semibold text-gray-900 hover:text-indigo-600 transition-colors cursor-pointer gap-4"
                  aria-expanded={isOpen}
                >
                  <span className="text-xs sm:text-sm leading-snug">
                    {faq.q}
                  </span>
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 border transition-all duration-300 ${
                      isOpen
                        ? "rotate-180 bg-indigo-50 text-indigo-600 border-indigo-200"
                        : "rotate-0 bg-gray-50 text-gray-400 border-gray-200 group-hover:bg-gray-100 group-hover:text-gray-600"
                    }`}
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </span>
                </button>
                <div
                  className={`grid transition-all duration-300 ease-in-out ${
                    isOpen
                      ? "grid-rows-[1fr] opacity-100 mt-2.5"
                      : "grid-rows-[0fr] opacity-0 mt-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="text-gray-600 leading-relaxed text-xs sm:text-[13px] pb-1 pr-6">
                      {faq.a}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
