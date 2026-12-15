"use client";

import React, { type ReactNode } from "react";

export type StatCardVariant = "default" | "highlight" | "dark";

export interface StatCardProps {
  label: ReactNode;
  value: ReactNode;
  subtext?: ReactNode;
  icon?: ReactNode;
  trend?: {
    label: string;
    direction?: "up" | "down" | "neutral";
  };
  variant?: StatCardVariant;
  onClick?: () => void;
  className?: string;
}

const STAT_CARD_VARIANTS: Record<StatCardVariant, string> = {
  default: "bg-white border border-gray-200 text-gray-900 shadow-2xs",
  highlight: "bg-[#0d5c3a] border border-[#0d5c3a] text-white shadow-xs",
  dark: "bg-gray-900 border border-gray-900 text-white shadow-xs",
};

export function StatCard({
  label,
  value,
  subtext,
  icon,
  trend,
  variant = "default",
  onClick,
  className = "",
}: StatCardProps) {
  const isDark = variant === "highlight" || variant === "dark";

  return (
    <div
      onClick={onClick}
      className={`rounded-2xl p-4 sm:p-5 transition-all ${STAT_CARD_VARIANTS[variant]} ${
        onClick ? "cursor-pointer hover:shadow-sm active:scale-[0.99]" : ""
      } ${className}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span
          className={`text-[11px] font-semibold uppercase tracking-wider ${
            isDark ? "text-emerald-100/80" : "text-gray-500"
          }`}
        >
          {label}
        </span>
        {icon && (
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              isDark ? "bg-white/10 text-white" : "bg-gray-100 text-gray-700"
            }`}
          >
            {icon}
          </div>
        )}
      </div>

      <div className="mt-2 flex items-baseline justify-between gap-2">
        <div className="text-xl sm:text-2xl font-bold tracking-tight truncate">
          {value}
        </div>
        {trend && (
          <span
            className={`text-[11px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
              trend.direction === "up"
                ? isDark
                  ? "bg-emerald-400/20 text-emerald-100"
                  : "bg-emerald-50 text-emerald-700"
                : trend.direction === "down"
                  ? isDark
                    ? "bg-rose-400/20 text-rose-100"
                    : "bg-rose-50 text-rose-700"
                  : isDark
                    ? "bg-white/10 text-gray-200"
                    : "bg-gray-100 text-gray-600"
            }`}
          >
            {trend.label}
          </span>
        )}
      </div>

      {subtext && (
        <p
          className={`mt-1.5 text-xs ${
            isDark ? "text-emerald-100/80" : "text-gray-500"
          }`}
        >
          {subtext}
        </p>
      )}
    </div>
  );
}

export type StatusBadgeTone =
  | "success"
  | "emerald"
  | "warning"
  | "danger"
  | "info"
  | "neutral";

const BADGE_TONES: Record<StatusBadgeTone, string> = {
  success: "bg-emerald-100 text-emerald-800 border-emerald-200/70",
  emerald: "bg-emerald-50 text-emerald-700 border-emerald-200",
  warning: "bg-amber-100 text-amber-900 border-amber-200/70",
  danger: "bg-rose-100 text-rose-800 border-rose-200/70",
  info: "bg-blue-100 text-blue-800 border-blue-200/70",
  neutral: "bg-gray-100 text-gray-700 border-gray-200/70",
};

const DOT_TONES: Record<StatusBadgeTone, string> = {
  success: "bg-emerald-500",
  emerald: "bg-emerald-500",
  warning: "bg-amber-500",
  danger: "bg-rose-500",
  info: "bg-blue-500",
  neutral: "bg-gray-400",
};

export interface StatusBadgeProps {
  label: ReactNode;
  tone?: StatusBadgeTone;
  dot?: boolean;
  pulse?: boolean;
  className?: string;
}

export function StatusBadge({
  label,
  tone = "neutral",
  dot = false,
  pulse = false,
  className = "",
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-semibold whitespace-nowrap ${BADGE_TONES[tone]} ${className}`}
    >
      {dot && (
        <span
          className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT_TONES[tone]} ${
            pulse ? "animate-pulse" : ""
          }`}
        />
      )}
      <span>{label}</span>
    </span>
  );
}

export default StatCard;
