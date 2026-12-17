"use client";

import type React from "react";
import { Button } from "@/components/utility";

export interface LoginFormProps {
  loginEmail: string;
  onLoginEmailChange: (value: string) => void;
  loginPassword: string;
  onLoginPasswordChange: (value: string) => void;
  showPassword: boolean;
  onToggleShowPassword: () => void;
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => Promise<void>;
  onForgotPassword: () => void;
  onCreateAccount: () => void;
}

export function LoginForm({
  loginEmail,
  onLoginEmailChange,
  loginPassword,
  onLoginPasswordChange,
  showPassword,
  onToggleShowPassword,
  submitting,
  onSubmit,
  onForgotPassword,
  onCreateAccount,
}: LoginFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-5 text-xs">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          Sign in to your store
        </h1>
        <p className="text-xs text-slate-500">
          Access your isolated merchant dashboard, live storefront, and orders.
        </p>
      </div>

      <div className="space-y-3.5">
        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
            Work or Business Email
          </label>
          <input
            type="email"
            autoComplete="email"
            required
            value={loginEmail}
            onChange={(e) => onLoginEmailChange(e.target.value)}
            placeholder="you@yourbusiness.com"
            className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white font-medium text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-[11px] font-bold text-slate-700">
              Password
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onToggleShowPassword}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
              <button
                type="button"
                onClick={onForgotPassword}
                className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            </div>
          </div>
          <input
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={loginPassword}
            onChange={(e) => onLoginPasswordChange(e.target.value)}
            placeholder="Enter your password"
            className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white font-medium text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
          />
        </div>
      </div>

      <Button
        type="submit"
        variant="solid"
        size="lg"
        fullWidth
        loading={submitting}
        loadingText="Verifying session..."
        className="!rounded-2xl !py-3.5 shadow-lg shadow-emerald-900/15"
      >
        Sign In →
      </Button>

      <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
        New to Caterlog?{" "}
        <button
          type="button"
          onClick={onCreateAccount}
          className="font-bold text-emerald-700 hover:underline cursor-pointer"
        >
          Create your free store account
        </button>
      </div>
    </form>
  );
}
