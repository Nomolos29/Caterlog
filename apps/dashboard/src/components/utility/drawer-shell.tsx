"use client";

import React, { useEffect, type ReactNode } from "react";
import Button from "./button";

export type DrawerSize = "sm" | "md" | "lg" | "xl";

const DRAWER_WIDTHS: Record<DrawerSize, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-xl",
  xl: "max-w-2xl",
};

export interface DrawerShellProps {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  subtitle?: ReactNode;
  headerActions?: ReactNode;
  footer?: ReactNode;
  side?: "right" | "left";
  size?: DrawerSize;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  children: ReactNode;
  className?: string;
}

export function DrawerShell({
  open,
  onClose,
  title,
  subtitle,
  headerActions,
  footer,
  side = "right",
  size = "lg",
  closeOnBackdrop = true,
  closeOnEscape = true,
  children,
  className = "",
}: DrawerShellProps) {
  useEffect(() => {
    if (!open || !closeOnEscape) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, closeOnEscape, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex ${
        side === "left" ? "justify-start" : "justify-end"
      } bg-black/40 backdrop-blur-xs`}
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={`relative w-full ${DRAWER_WIDTHS[size]} h-full bg-white shadow-2xl border-gray-200 ${
          side === "left" ? "border-r" : "border-l"
        } flex flex-col ${className}`}
      >
        {(title || subtitle || headerActions) && (
          <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-gray-100 shrink-0">
            <div className="min-w-0">
              {title && (
                <h3 className="text-sm sm:text-base font-bold text-gray-900 truncate">
                  {title}
                </h3>
              )}
              {subtitle && (
                <p className="text-xs text-gray-500 mt-0.5 truncate">{subtitle}</p>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {headerActions}
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close drawer"
                onClick={onClose}
                className="text-gray-400 hover:text-gray-700"
              >
                ✕
              </Button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5">{children}</div>

        {footer && (
          <div className="px-5 py-3.5 border-t border-gray-100 bg-gray-50/70 flex items-center justify-end gap-2 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export default DrawerShell;
