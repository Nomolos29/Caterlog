"use client";

import React, { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import Link from "next/link";

export type ButtonVariant =
  | "solid"
  | "default"
  | "highlight"
  | "danger"
  | "danger-outline"
  | "dark"
  | "ghost"
  | "link";

export type ButtonSize = "xs" | "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Optional label text (alternative to passing children). */
  cta?: string;
  /** Optional navigation URL. Renders a Next.js Link (or external <a> for http/https). */
  url?: string;
  /** Open external/URL links in a new tab. */
  external?: boolean;
  /** Optional click callback alias alongside standard `onClick`. */
  TriggerFunc?: () => void;
  /** Visual variant aligned with Caterlog dashboard tokens. */
  variant?: ButtonVariant;
  /** Size preset aligned with dashboard spacing & typography. */
  size?: ButtonSize;
  /** Shows a loading spinner and disables interaction. */
  loading?: boolean;
  /** Optional text to display while `loading` is true. */
  loadingText?: string;
  /** Optional icon rendered before the label. */
  leftIcon?: ReactNode;
  /** Optional icon rendered after the label. */
  rightIcon?: ReactNode;
  /** Stretch button to full container width. */
  fullWidth?: boolean;
  /** Marks toggle/tab buttons as active. */
  active?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  solid:
    "bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white border border-transparent shadow-2xs",
  default:
    "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 hover:text-gray-900 shadow-2xs",
  highlight:
    "bg-emerald-50 border border-emerald-300 text-emerald-900 hover:bg-emerald-100 shadow-2xs",
  danger:
    "bg-rose-600 hover:bg-rose-700 text-white border border-transparent shadow-2xs",
  "danger-outline":
    "bg-white border border-rose-300 text-rose-700 hover:border-rose-500 hover:bg-rose-50 shadow-2xs",
  dark: "bg-gray-900 hover:bg-black text-white border border-transparent shadow-2xs",
  ghost:
    "bg-transparent border border-transparent text-gray-600 hover:bg-gray-100 hover:text-gray-900",
  link: "bg-transparent border border-transparent text-emerald-700 hover:text-emerald-800 hover:underline underline-offset-2 shadow-none",
};

const ACTIVE_CLASSES: Partial<Record<ButtonVariant, string>> = {
  default: "bg-gray-900 text-white border-gray-900 hover:bg-gray-900 hover:text-white",
  ghost: "bg-emerald-50 text-emerald-800 font-semibold",
  highlight: "bg-emerald-100 border-emerald-400 text-emerald-950",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: "px-2.5 py-1 text-[11px] rounded-lg gap-1",
  sm: "px-3 py-1.5 text-xs rounded-lg gap-1.5",
  md: "px-3.5 py-2 text-xs rounded-xl gap-1.5",
  lg: "px-5 py-2.5 text-xs sm:text-sm rounded-xl gap-2",
  icon: "p-2 text-xs rounded-xl gap-1",
};

function Spinner() {
  return (
    <svg
      className="h-3.5 w-3.5 animate-spin shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="3"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
      />
    </svg>
  );
}

const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      cta,
      children,
      url,
      external,
      TriggerFunc,
      onClick,
      variant = "default",
      size = "md",
      loading = false,
      loadingText,
      leftIcon,
      rightIcon,
      fullWidth = false,
      active = false,
      disabled = false,
      type = "button",
      className = "",
      ...rest
    },
    ref
  ) => {
    const isDisabled = disabled || loading;

    const baseClasses = [
      "inline-flex items-center justify-center font-semibold whitespace-nowrap",
      "transition-all duration-150 cursor-pointer active:scale-[0.97]",
      "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/30",
      "disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100",
      VARIANT_CLASSES[variant],
      active ? ACTIVE_CLASSES[variant] ?? "" : "",
      variant === "link" ? "px-0 py-0 text-xs rounded-none gap-1" : SIZE_CLASSES[size],
      fullWidth ? "w-full" : "",
      className,
    ]
      .filter(Boolean)
      .join(" ");

    const content = (
      <>
        {loading ? <Spinner /> : leftIcon ? <span className="shrink-0 inline-flex">{leftIcon}</span> : null}
        <span>{loading && loadingText ? loadingText : children ?? cta}</span>
        {!loading && rightIcon ? <span className="shrink-0 inline-flex">{rightIcon}</span> : null}
      </>
    );

    const handleClick: React.MouseEventHandler<HTMLButtonElement> = (e) => {
      if (isDisabled) {
        e.preventDefault();
        return;
      }
      TriggerFunc?.();
      onClick?.(e);
    };

    if (url && !isDisabled) {
      const isExternal = external || /^https?:\/\//i.test(url);
      if (isExternal) {
        return (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className={baseClasses}
            onClick={() => TriggerFunc?.()}
          >
            {content}
          </a>
        );
      }
      return (
        <Link href={url} className={baseClasses} onClick={() => TriggerFunc?.()}>
          {content}
        </Link>
      );
    }

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        onClick={handleClick}
        className={baseClasses}
        {...rest}
      >
        {content}
      </button>
    );
  }
);

Button.displayName = "Button";

export default Button;
