"use client";

import React, { type ReactNode } from "react";

export interface StepItem {
  id: string | number;
  label: string;
  description?: string;
  icon?: ReactNode;
}

export interface StepWizardProps {
  steps: StepItem[];
  currentStep: string | number;
  onStepClick?: (stepId: string | number, index: number) => void;
  allowJumpToCompleted?: boolean;
  variant?: "numbered" | "compact";
  className?: string;
}

export function StepWizard({
  steps,
  currentStep,
  onStepClick,
  allowJumpToCompleted = true,
  variant = "numbered",
  className = "",
}: StepWizardProps) {
  const activeIndex = Math.max(
    0,
    steps.findIndex((s) => s.id === currentStep)
  );

  return (
    <nav aria-label="Progress steps" className={`w-full ${className}`}>
      <ol className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
        {steps.map((step, idx) => {
          const isCompleted = idx < activeIndex;
          const isCurrent = idx === activeIndex;
          const clickable = Boolean(
            onStepClick && ((allowJumpToCompleted && isCompleted) || isCurrent)
          );

          return (
            <li
              key={step.id}
              className={`flex items-center gap-2 ${
                idx < steps.length - 1 ? "flex-1 min-w-0" : "shrink-0"
              }`}
            >
              <button
                type="button"
                disabled={!clickable}
                onClick={() => clickable && onStepClick?.(step.id, idx)}
                className={`flex items-center gap-2 text-left group ${
                  clickable ? "cursor-pointer" : "cursor-default"
                }`}
              >
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-colors ${
                    isCompleted
                      ? "bg-[#0d5c3a] text-white"
                      : isCurrent
                        ? "bg-emerald-100 text-[#0d5c3a] border-2 border-[#0d5c3a]"
                        : "bg-gray-100 text-gray-400 border border-gray-200"
                  }`}
                >
                  {isCompleted ? "✓" : step.icon ?? idx + 1}
                </span>

                {variant === "numbered" && (
                  <div className="min-w-0">
                    <div
                      className={`text-xs font-semibold truncate ${
                        isCurrent
                          ? "text-gray-900"
                          : isCompleted
                            ? "text-emerald-800"
                            : "text-gray-400"
                      }`}
                    >
                      {step.label}
                    </div>
                    {step.description && (
                      <div className="text-[11px] text-gray-400 truncate">
                        {step.description}
                      </div>
                    )}
                  </div>
                )}
              </button>

              {idx < steps.length - 1 && (
                <div
                  className={`h-0.5 flex-1 min-w-4 rounded-full transition-colors ${
                    isCompleted ? "bg-[#0d5c3a]" : "bg-gray-200"
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default StepWizard;
