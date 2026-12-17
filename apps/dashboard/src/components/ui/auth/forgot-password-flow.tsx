"use client";

import type React from "react";
import { Button } from "@/components/utility";

export interface ForgotPasswordFlowProps {
  step: "FORGOT_PASSWORD" | "RESET_PASSWORD";
  resetEmail: string;
  onResetEmailChange: (value: string) => void;
  resetCode: string;
  onResetCodeChange: (value: string) => void;
  resetNewPassword: string;
  onResetNewPasswordChange: (value: string) => void;
  resetConfirmPassword: string;
  onResetConfirmPasswordChange: (value: string) => void;
  showResetPassword: boolean;
  onToggleShowResetPassword: () => void;
  devResetHint: string | null;
  submitting: boolean;
  onRequestReset: (e: React.FormEvent) => Promise<void>;
  onConfirmReset: (e: React.FormEvent) => Promise<void>;
  onBackToLogin: () => void;
  onChangeEmail: () => void;
}

export function ForgotPasswordFlow({
  step,
  resetEmail,
  onResetEmailChange,
  resetCode,
  onResetCodeChange,
  resetNewPassword,
  onResetNewPasswordChange,
  resetConfirmPassword,
  onResetConfirmPasswordChange,
  showResetPassword,
  onToggleShowResetPassword,
  devResetHint,
  submitting,
  onRequestReset,
  onConfirmReset,
  onBackToLogin,
  onChangeEmail,
}: ForgotPasswordFlowProps) {
  if (step === "FORGOT_PASSWORD") {
    return (
      <form onSubmit={onRequestReset} className="space-y-5 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            Password Recovery
          </span>
          <button
            type="button"
            onClick={onBackToLogin}
            className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            ← Back to Sign In
          </button>
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Reset your password
          </h1>
          <p className="text-xs text-slate-500">
            Enter your account email and we&apos;ll generate a 6-digit password
            reset code valid for 15 minutes.
          </p>
        </div>

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
            Account Email Address
          </label>
          <input
            type="email"
            autoComplete="email"
            required
            value={resetEmail}
            onChange={(e) => onResetEmailChange(e.target.value)}
            placeholder="you@yourbusiness.com"
            className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white font-medium text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
          />
        </div>

        <Button
          type="submit"
          variant="solid"
          size="lg"
          fullWidth
          loading={submitting}
          loadingText="Sending reset code..."
          className="!rounded-2xl !py-3.5 shadow-lg shadow-emerald-900/15"
        >
          Send 6-Digit Reset Code →
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={onConfirmReset} className="space-y-4 text-xs">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
          Enter Reset Code
        </span>
        <button
          type="button"
          onClick={onChangeEmail}
          className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
        >
          ← Change email
        </button>
      </div>

      <div className="space-y-1">
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
          Create a new password
        </h1>
        <p className="text-xs text-slate-500">
          Enter the 6-digit code sent to{" "}
          <strong className="text-slate-800">{resetEmail}</strong> and choose a
          new password.
        </p>
      </div>

      {devResetHint && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 font-mono text-xs font-bold">
          🔐 {devResetHint}
        </div>
      )}

      <div>
        <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
          6-Digit Reset Code
        </label>
        <input
          type="text"
          inputMode="numeric"
          maxLength={6}
          required
          value={resetCode}
          onChange={(e) =>
            onResetCodeChange(e.target.value.replace(/\D/g, "").slice(0, 6))
          }
          placeholder="123456"
          className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white font-mono text-base tracking-[0.4em] text-center font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-[11px] font-bold text-slate-700">
            New Password (min. 8 characters)
          </label>
          <button
            type="button"
            onClick={onToggleShowResetPassword}
            className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
          >
            {showResetPassword ? "Hide" : "Show"}
          </button>
        </div>
        <input
          type={showResetPassword ? "text" : "password"}
          autoComplete="new-password"
          required
          minLength={8}
          value={resetNewPassword}
          onChange={(e) => onResetNewPasswordChange(e.target.value)}
          placeholder="Enter new password"
          className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white font-medium text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
        />
      </div>

      <div>
        <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
          Confirm New Password
        </label>
        <input
          type={showResetPassword ? "text" : "password"}
          autoComplete="new-password"
          required
          minLength={8}
          value={resetConfirmPassword}
          onChange={(e) => onResetConfirmPasswordChange(e.target.value)}
          placeholder="Re-enter new password"
          className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white font-medium text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
        />
        {resetConfirmPassword.length > 0 && (
          <p
            className={`mt-1 text-[11px] font-semibold ${
              resetConfirmPassword === resetNewPassword
                ? "text-emerald-700"
                : "text-rose-600"
            }`}
          >
            {resetConfirmPassword === resetNewPassword
              ? "✓ Passwords match"
              : "Passwords do not match yet"}
          </p>
        )}
      </div>

      <Button
        type="submit"
        variant="solid"
        size="lg"
        fullWidth
        loading={submitting}
        loadingText="Updating password..."
        className="!rounded-2xl !py-3.5 shadow-lg shadow-emerald-900/15"
      >
        Reset Password &amp; Sign In →
      </Button>
    </form>
  );
}
