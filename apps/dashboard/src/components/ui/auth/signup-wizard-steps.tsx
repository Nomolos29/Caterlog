"use client";

import type React from "react";
import { getStorefrontHostDisplay } from "@/lib/api";
import { Button } from "@/components/utility";
import { NIGERIAN_STATES } from "@/lib/market-boost/market-boost-helpers";
import type { PlatformRole, SocialAccountSync } from "@/lib/types";
import {
  OPTIONAL_SOCIAL_CHANNELS,
  SIGNUP_ROLE_CARDS,
  type SocialPlatform,
} from "@/lib/auth/auth-helpers";

export interface SignupWizardStepsProps {
  step:
    | "SIGNUP_ACCOUNT"
    | "SIGNUP_VERIFY_EMAIL"
    | "SIGNUP_STORE_PATH"
    | "SIGNUP_OPTIONAL_SOCIALS";
  submitting: boolean;
  // Step 1
  fullName: string;
  onFullNameChange: (value: string) => void;
  signupEmail: string;
  onSignupEmailChange: (value: string) => void;
  signupPassword: string;
  onSignupPasswordChange: (value: string) => void;
  confirmSignupPassword: string;
  onConfirmSignupPasswordChange: (value: string) => void;
  showSignupPassword: boolean;
  onToggleShowSignupPassword: () => void;
  signupPhone: string;
  onSignupPhoneChange: (value: string) => void;
  onContinueToStoreStep: (e: React.FormEvent) => Promise<void>;
  onSwitchToLogin: () => void;
  // Step 1B
  emailVerifyCode: string;
  onEmailVerifyCodeChange: (value: string) => void;
  devEmailVerifyHint: string | null;
  onConfirmEmailVerification: (e: React.FormEvent) => Promise<void>;
  onBackToAccountStep: () => void;
  // Step 2
  signupRole: PlatformRole;
  onSignupRoleChange: (role: PlatformRole) => void;
  businessName: string;
  onBusinessNameChange: (value: string) => void;
  customSlug: string;
  onCustomSlugChange: (value: string) => void;
  baseState: string;
  onBaseStateChange: (value: string) => void;
  baseCity: string;
  onBaseCityChange: (value: string) => void;
  onRegisterStoreSubmit: (e: React.FormEvent) => Promise<void>;
  // Step 3
  registeredSlug: string;
  connectedSocials: Partial<Record<SocialPlatform, SocialAccountSync>>;
  onOpenSocialWizard: (platform: SocialPlatform) => void;
  onFinishOnboarding: () => void;
}

export function SignupWizardSteps({
  step,
  submitting,
  fullName,
  onFullNameChange,
  signupEmail,
  onSignupEmailChange,
  signupPassword,
  onSignupPasswordChange,
  confirmSignupPassword,
  onConfirmSignupPasswordChange,
  showSignupPassword,
  onToggleShowSignupPassword,
  signupPhone,
  onSignupPhoneChange,
  onContinueToStoreStep,
  onSwitchToLogin,
  emailVerifyCode,
  onEmailVerifyCodeChange,
  devEmailVerifyHint,
  onConfirmEmailVerification,
  onBackToAccountStep,
  signupRole,
  onSignupRoleChange,
  businessName,
  onBusinessNameChange,
  customSlug,
  onCustomSlugChange,
  baseState,
  onBaseStateChange,
  baseCity,
  onBaseCityChange,
  onRegisterStoreSubmit,
  registeredSlug,
  connectedSocials,
  onOpenSocialWizard,
  onFinishOnboarding,
}: SignupWizardStepsProps) {
  const storefrontHost = getStorefrontHostDisplay();

  if (step === "SIGNUP_ACCOUNT") {
    return (
      <form onSubmit={onContinueToStoreStep} className="space-y-5 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            Step 1 of 3 · Account
          </span>
          <button
            type="button"
            onClick={onSwitchToLogin}
            className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            Sign in instead
          </button>
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Create your account
          </h1>
          <p className="text-xs text-slate-500">
            Start with email &amp; password — launch your live storefront
            immediately and connect socials whenever you&apos;re ready.
          </p>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => onFullNameChange(e.target.value)}
              placeholder="e.g. Chinedu Okafor"
              className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white font-medium text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              autoComplete="email"
              required
              value={signupEmail}
              onChange={(e) => onSignupEmailChange(e.target.value)}
              placeholder="you@yourbusiness.com"
              className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white font-medium text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-[11px] font-bold text-slate-700">
                Password (min. 8 characters)
              </label>
              <button
                type="button"
                onClick={onToggleShowSignupPassword}
                className="text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
              >
                {showSignupPassword ? "Hide" : "Show"}
              </button>
            </div>
            <input
              type={showSignupPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              value={signupPassword}
              onChange={(e) => onSignupPasswordChange(e.target.value)}
              placeholder="Create a strong password"
              className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white font-medium text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
              Confirm Password
            </label>
            <input
              type={showSignupPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmSignupPassword}
              onChange={(e) => onConfirmSignupPasswordChange(e.target.value)}
              placeholder="Re-enter your password"
              className={`w-full px-4 py-3 rounded-2xl border bg-slate-50 focus:bg-white font-medium text-slate-900 focus:outline-none focus:ring-4 ${
                confirmSignupPassword.length > 0 &&
                confirmSignupPassword !== signupPassword
                  ? "border-rose-300 focus:ring-rose-500/15 focus:border-rose-500"
                  : confirmSignupPassword.length >= 8 &&
                      confirmSignupPassword === signupPassword
                    ? "border-emerald-300 focus:ring-emerald-500/15 focus:border-emerald-600"
                    : "border-slate-200 focus:ring-emerald-500/15 focus:border-emerald-600"
              }`}
            />
            {confirmSignupPassword.length > 0 && (
              <p
                className={`mt-1 text-[11px] font-semibold ${
                  confirmSignupPassword === signupPassword
                    ? "text-emerald-700"
                    : "text-rose-600"
                }`}
              >
                {confirmSignupPassword === signupPassword
                  ? "✓ Passwords match"
                  : "Passwords do not match yet"}
              </p>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
              Phone Number{" "}
              <span className="text-slate-400 font-normal">(Optional)</span>
            </label>
            <input
              type="tel"
              autoComplete="tel"
              value={signupPhone}
              onChange={(e) => onSignupPhoneChange(e.target.value)}
              placeholder="+234 803 000 0000"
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
          loadingText="Sending verification code..."
          className="!rounded-2xl !py-3.5 shadow-lg shadow-emerald-900/15"
        >
          Verify Email &amp; Continue →
        </Button>

        <p className="text-[11px] text-center text-slate-400">
          By creating an account, you agree to our{" "}
          <a
            href="/terms"
            target="_blank"
            rel="noreferrer"
            className="text-emerald-700 font-semibold hover:underline"
          >
            Terms of Service
          </a>{" "}
          and{" "}
          <a
            href="/privacy"
            target="_blank"
            rel="noreferrer"
            className="text-emerald-700 font-semibold hover:underline"
          >
            Privacy Policy
          </a>
          .
        </p>
      </form>
    );
  }

  if (step === "SIGNUP_VERIFY_EMAIL") {
    return (
      <form onSubmit={onConfirmEmailVerification} className="space-y-5 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            Email Verification
          </span>
          <button
            type="button"
            onClick={onBackToAccountStep}
            className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            ← Edit Email
          </button>
        </div>

        <div className="space-y-1">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
            Verify your email address
          </h1>
          <p className="text-xs text-slate-500">
            Enter the 6-digit code sent to <strong>{signupEmail}</strong> to
            protect your storefront and recovery access.
          </p>
        </div>

        {devEmailVerifyHint && (
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-mono font-bold">
            {devEmailVerifyHint}
          </div>
        )}

        <div>
          <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
            6-Digit Verification Code
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            value={emailVerifyCode}
            onChange={(e) =>
              onEmailVerifyCodeChange(
                e.target.value.replace(/\D/g, "").slice(0, 6),
              )
            }
            placeholder="000000"
            className="w-full text-center tracking-[0.55em] text-xl font-black px-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
          />
        </div>

        <Button
          type="submit"
          variant="solid"
          size="lg"
          fullWidth
          loading={submitting}
          loadingText="Verifying..."
          disabled={emailVerifyCode.length !== 6}
          className="!rounded-2xl !py-3.5 shadow-lg shadow-emerald-900/15"
        >
          Verify &amp; Choose Store Path →
        </Button>
      </form>
    );
  }

  if (step === "SIGNUP_STORE_PATH") {
    return (
      <form onSubmit={onRegisterStoreSubmit} className="space-y-5 text-xs">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
            Step 2 of 3 · Business Path
          </span>
          <button
            type="button"
            onClick={onBackToAccountStep}
            className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            ← Back
          </button>
        </div>

        <div className="space-y-1">
          <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
            How will you sell on Caterlog?
          </h1>
          <p className="text-xs text-slate-500">
            Your selection configures your workspace, permissions, and starting
            workflow.
          </p>
        </div>

        {/* Role Selection Cards */}
        <div className="space-y-2.5">
          {SIGNUP_ROLE_CARDS.map((card) => {
            const selected = signupRole === card.role;
            return (
              <button
                key={card.role}
                type="button"
                onClick={() => onSignupRoleChange(card.role)}
                className={`w-full p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                  selected
                    ? "border-emerald-600 bg-emerald-50/70 ring-1 ring-emerald-600 shadow-xs"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-slate-900">
                    {card.title}
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      selected
                        ? "bg-emerald-600 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {card.badge}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                  {card.desc}
                </p>
                <div className="text-[10px] font-semibold text-emerald-700 mt-1.5">
                  → {card.landingHint}
                </div>
              </button>
            );
          })}
        </div>

        {/* Storefront Identity */}
        <div className="space-y-3 pt-1">
          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Business / Store Name
            </label>
            <input
              type="text"
              required
              value={businessName}
              onChange={(e) => onBusinessNameChange(e.target.value)}
              placeholder="e.g. Kemi Style Studio"
              className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Live Storefront Link
            </label>
            <div className="flex items-center border border-slate-200 rounded-2xl overflow-hidden bg-slate-50">
              <span className="px-2.5 py-2.5 text-[11px] text-slate-400 font-mono border-r border-slate-200 truncate max-w-[55%]">
                {storefrontHost}/
              </span>
              <input
                type="text"
                value={customSlug}
                onChange={(e) => onCustomSlugChange(e.target.value)}
                placeholder="your-store"
                className="flex-1 min-w-0 px-2.5 py-2.5 bg-white font-mono font-bold text-emerald-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Base State
              </label>
              <select
                value={baseState}
                onChange={(e) => onBaseStateChange(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-200 rounded-2xl bg-slate-50 font-medium text-slate-900"
              >
                {NIGERIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                City / Hub
              </label>
              <input
                type="text"
                value={baseCity}
                onChange={(e) => onBaseCityChange(e.target.value)}
                placeholder="Ikeja, Lekki..."
                className="w-full px-3 py-2.5 border border-slate-200 rounded-2xl bg-slate-50 font-medium text-slate-900"
              />
            </div>
          </div>
        </div>

        <Button
          type="submit"
          variant="solid"
          size="lg"
          fullWidth
          loading={submitting}
          loadingText="Creating your store..."
          className="!rounded-2xl !py-3.5 shadow-lg shadow-emerald-900/15"
        >
          Create Store &amp; Continue →
        </Button>
      </form>
    );
  }

  return (
    <div className="space-y-5 text-xs">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
          <span>✓</span>
          <span>
            {storefrontHost}/{registeredSlug || customSlug || "store"} Ready
          </span>
        </span>
        <span className="text-[10px] font-bold text-slate-400">
          Step 3 of 3 · Optional
        </span>
      </div>

      <div className="space-y-1">
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
          Connect socials (optional)
        </h1>
        <p className="text-xs text-slate-500 leading-relaxed">
          Your live storefront, checkout, bookings, and supplier network are
          already active. You can link WhatsApp, Instagram, or Facebook now or
          skip and connect them anytime in Settings.
        </p>
      </div>

      <div className="space-y-2.5">
        {OPTIONAL_SOCIAL_CHANNELS.map((ch) => {
          const synced = connectedSocials[ch.platform];
          return (
            <div
              key={ch.platform}
              className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-lg shrink-0">{ch.icon}</span>
                <div className="min-w-0">
                  <div className="font-bold text-slate-900">{ch.title}</div>
                  <div className="text-[11px] text-slate-500 truncate">
                    {synced?.connected
                      ? `Connected · ${synced.handleOrPhone || "Active"}`
                      : ch.subtitle}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenSocialWizard(ch.platform)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold shrink-0 cursor-pointer ${
                  synced?.connected
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {synced?.connected ? "✓ Linked" : "Connect"}
              </button>
            </div>
          );
        })}
      </div>

      <Button
        variant="solid"
        size="lg"
        fullWidth
        onClick={onFinishOnboarding}
        className="!rounded-2xl !py-3.5 shadow-lg shadow-emerald-900/15"
      >
        {signupRole === "reseller"
          ? "Skip for now → Browse Verified Suppliers"
          : signupRole === "pro"
            ? "Skip for now → Set Up Wholesale Directory"
            : "Skip for now → Open My Store Dashboard"}
      </Button>
    </div>
  );
}
