"use client";

import React, { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Button from "./button";

export type ModalSize = "sm" | "md" | "lg" | "xl" | "2xl";

const SIZE_CLASSES: Record<ModalSize, string> = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-2xl",
  "2xl": "max-w-4xl",
};

export interface ModalShellProps {
  open: boolean;
  onClose: () => void;
  badge?: ReactNode;
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  size?: ModalSize;
  children: ReactNode;
  footer?: ReactNode;
  closeOnBackdrop?: boolean;
  closeOnEscape?: boolean;
  showCloseButton?: boolean;
  maxHeightClassName?: string;
  className?: string;
  portal?: boolean;
  overlayClassName?: string;
  panelClassName?: string;
  headerClassName?: string;
  bodyClassName?: string;
  header?: ReactNode;
}

export function ModalShell({
  open,
  onClose,
  badge,
  title,
  subtitle,
  icon,
  size = "md",
  children,
  footer,
  closeOnBackdrop = true,
  closeOnEscape = true,
  showCloseButton = true,
  maxHeightClassName = "sm:max-h-[90dvh]",
  className = "",
  portal = true,
  overlayClassName,
  panelClassName,
  headerClassName,
  bodyClassName,
  header,
}: ModalShellProps) {
  useEffect(() => {
    if (!open || !closeOnEscape) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, closeOnEscape, onClose]);

  useEffect(() => {
    if (!open || typeof document === "undefined") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  const node = (
    <div
      className={
        overlayClassName ??
        "fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden animate-backdrop-fade"
      }
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={
          panelClassName ??
          `bg-white rounded-none sm:rounded-[28px] w-full ${SIZE_CLASSES[size]} h-[100dvh] sm:h-auto ${maxHeightClassName} flex flex-col shadow-2xl border-0 sm:border border-gray-200 overflow-hidden animate-popup-spring ${className}`
        }
      >
        {header ? (
          header
        ) : badge || title || subtitle || showCloseButton ? (
          <div
            className={
              headerClassName ??
              "px-5 sm:px-7 py-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between gap-3 shrink-0"
            }
          >
            <div className="flex items-start gap-3 min-w-0">
              {icon && (
                <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                  {icon}
                </div>
              )}
              <div className="min-w-0">
                {badge && (
                  <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-[#0d5c3a] border border-emerald-200 mb-1">
                    {badge}
                  </span>
                )}
                {title && (
                  <h3 className="text-base sm:text-lg font-extrabold text-gray-900 leading-snug">
                    {title}
                  </h3>
                )}
                {subtitle && (
                  <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
                )}
              </div>
            </div>
            {showCloseButton && (
              <button
                type="button"
                aria-label="Close modal"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white border border-gray-200 hover:bg-gray-100 text-gray-600 flex items-center justify-center text-sm font-bold cursor-pointer shrink-0 transition-colors"
              >
                ✕
              </button>
            )}
          </div>
        ) : null}

        <div
          className={
            bodyClassName ?? "flex-1 overflow-y-auto p-5 sm:p-7 space-y-5 text-xs"
          }
        >
          {children}
        </div>

        {footer && (
          <div className="px-5 sm:px-7 py-4 border-t border-gray-200 bg-gray-50 flex items-center justify-end gap-2.5 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );

  if (portal && typeof document !== "undefined") {
    return createPortal(node, document.body);
  }
  return node;
}

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  badge?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "default" | "danger";
  loading?: boolean;
  children?: ReactNode;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  badge,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  loading = false,
  children,
}: ConfirmDialogProps) {
  return (
    <ModalShell
      open={open}
      onClose={loading ? () => {} : onClose}
      badge={badge}
      title={title}
      size="sm"
      closeOnBackdrop={!loading}
      closeOnEscape={!loading}
      footer={
        <>
          <Button variant="default" size="sm" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === "danger" ? "danger" : "solid"}
            size="sm"
            loading={loading}
            onClick={() => void onConfirm()}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-xs text-gray-600 leading-relaxed">
        {description && <p>{description}</p>}
        {children}
      </div>
    </ModalShell>
  );
}

export default ModalShell;
