"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export type FeedbackTone = "success" | "error" | "warning" | "info";

export interface FeedbackToastItem {
  id: string;
  tone: FeedbackTone;
  title: string;
  message?: string;
  durationMs: number;
}

export interface ConfirmDialogOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "warning" | "info";
  imageUrl?: string;
  itemSubtitle?: string;
  warningBanner?: string;
}

interface PendingConfirm extends ConfirmDialogOptions {
  resolve: (accepted: boolean) => void;
}

type ToastListener = (toast: FeedbackToastItem) => void;
type ConfirmListener = (req: PendingConfirm) => void;

const toastListeners = new Set<ToastListener>();
let confirmListener: ConfirmListener | null = null;

function pushToast(
  tone: FeedbackTone,
  titleOrMessage: string,
  message?: string,
  durationMs?: number
) {
  const defaultTitle =
    tone === "success"
      ? "Success"
      : tone === "error"
      ? "Something went wrong"
      : tone === "warning"
      ? "Heads up"
      : "Notice";

  const item: FeedbackToastItem = {
    id: `fb-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    tone,
    title: message ? titleOrMessage : defaultTitle,
    message: message ?? titleOrMessage,
    durationMs: durationMs ?? (tone === "error" || tone === "warning" ? 6500 : 4500),
  };
  toastListeners.forEach((fn) => fn(item));
}

export const notify = {
  success: (message: string, title?: string) =>
    pushToast("success", title ?? "Success", title ? message : message),
  error: (message: string, title?: string) =>
    pushToast("error", title ?? "Action Failed", title ? message : message),
  warning: (message: string, title?: string) =>
    pushToast("warning", title ?? "Warning", title ? message : message),
  info: (message: string, title?: string) =>
    pushToast("info", title ?? "Notice", title ? message : message),
};

export function confirmAction(options: ConfirmDialogOptions): Promise<boolean> {
  return new Promise<boolean>((resolve) => {
    if (confirmListener) {
      confirmListener({ ...options, resolve });
    } else {
      resolve(false);
    }
  });
}

const TONE_STYLES: Record<
  FeedbackTone,
  {
    border: string;
    bg: string;
    accent: string;
    iconBg: string;
    iconColor: string;
    titleColor: string;
  }
> = {
  success: {
    border: "border-emerald-200",
    bg: "bg-white",
    accent: "bg-emerald-500",
    iconBg: "bg-emerald-50",
    iconColor: "text-emerald-600",
    titleColor: "text-emerald-950",
  },
  error: {
    border: "border-rose-200",
    bg: "bg-white",
    accent: "bg-rose-500",
    iconBg: "bg-rose-50",
    iconColor: "text-rose-600",
    titleColor: "text-rose-950",
  },
  warning: {
    border: "border-amber-200",
    bg: "bg-white",
    accent: "bg-amber-500",
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
    titleColor: "text-amber-950",
  },
  info: {
    border: "border-indigo-200",
    bg: "bg-white",
    accent: "bg-indigo-500",
    iconBg: "bg-indigo-50",
    iconColor: "text-indigo-600",
    titleColor: "text-indigo-950",
  },
};

function ToastIcon({ tone }: { tone: FeedbackTone }) {
  if (tone === "success") {
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
      </svg>
    );
  }
  if (tone === "error") {
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    );
  }
  if (tone === "warning") {
    return (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
        />
      </svg>
    );
  }
  return (
    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

export function FeedbackProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [toasts, setToasts] = useState<FeedbackToastItem[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);

  useEffect(() => {
    setMounted(true);
    const onToast: ToastListener = (toast) => {
      setToasts((prev) => [toast, ...prev].slice(0, 5));
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== toast.id));
      }, toast.durationMs);
    };
    toastListeners.add(onToast);
    confirmListener = (req) => setPendingConfirm(req);

    return () => {
      toastListeners.delete(onToast);
      if (confirmListener) confirmListener = null;
    };
  }, []);

  useEffect(() => {
    if (!pendingConfirm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        pendingConfirm.resolve(false);
        setPendingConfirm(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [pendingConfirm]);

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const closeConfirm = (accepted: boolean) => {
    if (!pendingConfirm) return;
    pendingConfirm.resolve(accepted);
    setPendingConfirm(null);
  };

  return (
    <>
      {children}
      {mounted &&
        typeof document !== "undefined" &&
        createPortal(
          <>
            {/* Global Standard Toast Stack */}
            {toasts.length > 0 && (
              <div
                aria-live="polite"
                className="fixed top-4 right-4 z-[9998] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
              >
                {toasts.map((t) => {
                  const st = TONE_STYLES[t.tone];
                  return (
                    <div
                      key={t.id}
                      role="status"
                      className={`pointer-events-auto relative overflow-hidden rounded-2xl border ${st.border} ${st.bg} shadow-[0_18px_45px_-12px_rgba(15,23,42,0.18)] flex items-start gap-3 p-3.5 pl-4 animate-in fade-in slide-in-from-top-2 duration-200`}
                    >
                      <div className={`absolute inset-y-0 left-0 w-1 ${st.accent}`} />
                      <div
                        className={`w-8 h-8 rounded-xl ${st.iconBg} ${st.iconColor} flex items-center justify-center shrink-0 mt-0.5`}
                      >
                        <ToastIcon tone={t.tone} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={`text-xs font-extrabold leading-snug ${st.titleColor}`}>
                          {t.title}
                        </p>
                        {t.message && (
                          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed break-words">
                            {t.message}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => dismissToast(t.id)}
                        aria-label="Dismiss notification"
                        className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                      >
                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Global Standard Confirmation Dialog (Always Centered on Global Viewport) */}
            {pendingConfirm && (
              <div
                role="dialog"
                aria-modal="true"
                className="fixed inset-0 z-[9999] bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4"
                onClick={() => closeConfirm(false)}
              >
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="bg-white rounded-3xl max-w-md w-full p-6 shadow-[0_28px_80px_-12px_rgba(15,23,42,0.28)] border border-slate-200/80 space-y-5"
                >
                  <div className="flex items-start gap-4">
                    {pendingConfirm.imageUrl ? (
                      <div className="w-16 h-16 rounded-2xl overflow-hidden border border-slate-200 bg-slate-50 shrink-0 shadow-xs">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={pendingConfirm.imageUrl}
                          alt={pendingConfirm.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    ) : (
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                          pendingConfirm.tone === "danger"
                            ? "bg-rose-50 text-rose-600 border border-rose-200"
                            : pendingConfirm.tone === "warning"
                            ? "bg-amber-50 text-amber-600 border border-amber-200"
                            : "bg-emerald-50 text-emerald-600 border border-emerald-200"
                        }`}
                      >
                        <ToastIcon
                          tone={
                            pendingConfirm.tone === "danger"
                              ? "error"
                              : pendingConfirm.tone === "warning"
                              ? "warning"
                              : "info"
                          }
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                        {pendingConfirm.title}
                      </h3>
                      {pendingConfirm.itemSubtitle && (
                        <p className="text-[11px] font-mono text-slate-400 mt-0.5">
                          {pendingConfirm.itemSubtitle}
                        </p>
                      )}
                      <p className="text-xs text-slate-600 mt-1.5 leading-relaxed whitespace-pre-line">
                        {pendingConfirm.message}
                      </p>
                    </div>
                  </div>

                  {pendingConfirm.warningBanner && (
                    <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed font-medium">
                      <span className="font-extrabold">⚠️ Active Cart Alert: </span>
                      {pendingConfirm.warningBanner}
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => closeConfirm(false)}
                      className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      {pendingConfirm.cancelLabel || "Cancel"}
                    </button>
                    <button
                      type="button"
                      onClick={() => closeConfirm(true)}
                      className={`px-5 py-2.5 rounded-xl text-xs font-bold text-white shadow-xs transition-all cursor-pointer active:scale-[0.98] ${
                        pendingConfirm.tone === "danger"
                          ? "bg-rose-600 hover:bg-rose-700"
                          : pendingConfirm.tone === "warning"
                          ? "bg-amber-600 hover:bg-amber-700"
                          : "bg-emerald-600 hover:bg-emerald-700"
                      }`}
                    >
                      {pendingConfirm.confirmLabel || "Confirm"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>,
          document.body
        )}
    </>
  );
}
