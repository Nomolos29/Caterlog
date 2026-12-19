"use client";

import {
  KYC_STEPS,
  type KycStepNumber,
} from "@/lib/verification/verification-helpers";

export interface KycStepIndicatorProps {
  currentStep: KycStepNumber;
  onSelectStep: (step: KycStepNumber) => void;
}

export function KycStepIndicator({
  currentStep,
  onSelectStep,
}: KycStepIndicatorProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-4">
      {KYC_STEPS.map((s) => {
        const isDone = currentStep > s.num;
        const isCurrent = currentStep === s.num;
        return (
          <div
            key={s.num}
            onClick={() => onSelectStep(s.num)}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
              isCurrent
                ? "bg-white border-emerald-600 shadow-2xs ring-1 ring-emerald-600"
                : isDone
                  ? "bg-emerald-50/50 border-emerald-200 text-gray-700"
                  : "bg-white border-gray-100 text-gray-400"
            }`}
          >
            <div className="flex items-center gap-2 mb-1">
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  isDone || isCurrent
                    ? "bg-emerald-600 text-white"
                    : "bg-gray-100 text-gray-400"
                }`}
              >
                {isDone ? "✓" : s.num}
              </span>
              <span className="text-xs font-bold text-gray-900">{s.title}</span>
            </div>
            <div className="text-[10px] text-gray-500 pl-7 hidden sm:block truncate">
              {s.desc}
            </div>
          </div>
        );
      })}
    </div>
  );
}
