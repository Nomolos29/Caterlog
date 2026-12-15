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
  title,
  subtitle,
  icon,
  size = "md",
  children,
  footer,
  closeOnBackdrop = true,
  closeOnEscape = true,
  showCloseButton = true,
  maxHeightClassName = "max-h-[90vh]",
  className = "",
  portal = false,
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

  if (!open) return null;

  const node = (
    <div
      className={overlayClassName ?? "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"}
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (closeOnBackdrop && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={panelClassName ?? `bg-white rounded-3xl w-full ${SIZE_CLASSES[size]} ${maxHeightClassName} flex flex-col shadow-2xl border border-gray-100 overflow-hidden ${className}`}
      >
        {header ? (
          header
        ) : (title || subtitle || showCloseButton) ? (
          <div className={headerClassName ?? "flex items-start justify-between gap-3 px-6 py-4 border-b border-gray-100 shrink-0"}>
            <div className="flex items-start gap-3 min-w-0">
              {icon && (
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                  {icon}
                </div>
              )}
              <div className="min-w-0">
                {title && (
                  <h3 className="text-sm sm:text-base font-bold text-gray-900 truncate">
                    {title}
                  </h3>
                )}
                {subtitle && (
                  <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>
                )}
              </div>
            </div>
            {showCloseButton && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Close modal"
                onClick={onClose}
                className="shrink-0 -mr-1.5 -mt-1 text-gray-400 hover:text-gray-700"
              >
                ✕
              </Button>
            )}
          </div>
        ) : null}

        <div className={bodyClassName ?? "p-6 overflow-y-auto flex-1"}>{children}</div>

        {footer && (
          <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/60 flex items-center justify-end gap-2.5 shrink-0">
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
