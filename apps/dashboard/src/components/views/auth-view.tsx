"use client";

import React, { useState } from "react";
import { api, getStorefrontHostDisplay, isSocialPluginsEnabled } from "@/lib/api";
import type { PlatformRole, SocialAccountSync } from "@/lib/types";
import { NIGERIAN_STATES } from "./market-boost-view";
import { SocialSyncWizardModal } from "../modals/social-sync-wizard-modal";

export interface AuthSuccessPayload {
  email: string;
  businessName: string;
  role: PlatformRole;
  isNewUser?: boolean;
  onboardingLanding?: { view: string; subTab?: string };
}

interface AuthViewProps {
  initialMode?: "login" | "onboarding";
  initialClaimSlug?: string;
  onLoginSuccess: (user: AuthSuccessPayload) => void;
}

type AuthStep =
  | "LOGIN"
  | "FORGOT_PASSWORD"
  | "RESET_PASSWORD"
  | "SIGNUP_ACCOUNT"
  | "SIGNUP_VERIFY_EMAIL"
  | "SIGNUP_STORE_PATH"
  | "SIGNUP_OPTIONAL_SOCIALS";

export function AuthView({
  initialMode = "login",
  initialClaimSlug = "",
  onLoginSuccess,
}: AuthViewProps) {
  const [step, setStep] = useState<AuthStep>(
    initialMode === "onboarding" ? "SIGNUP_ACCOUNT" : "LOGIN"
  );

  // Login state (no hardcoded demo email)
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Registration Step 1: Account
  const [fullName, setFullName] = useState("");
  const [signupEmail, setSignupEmail] = useState("");
  const [signupPassword, setSignupPassword] = useState("");
  const [confirmSignupPassword, setConfirmSignupPassword] = useState("");
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [signupPhone, setSignupPhone] = useState("");
  const [emailVerifyCode, setEmailVerifyCode] = useState("");
  const [devEmailVerifyHint, setDevEmailVerifyHint] = useState<string | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);

  // Registration Step 2: Business Path & Storefront
  const [businessName, setBusinessName] = useState("");
  const [customSlug, setCustomSlug] = useState(
    initialClaimSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "")
  );
  const [slugEditedManually, setSlugEditedManually] = useState(Boolean(initialClaimSlug.trim()));
  const [signupRole, setSignupRole] = useState<PlatformRole>("starter");
  const [baseState, setBaseState] = useState("Lagos");
  const [baseCity, setBaseCity] = useState("Ikeja");

  // Registration Step 3: Optional Socials (post-registration)
  const [registeredPayload, setRegisteredPayload] =
    useState<AuthSuccessPayload | null>(null);
  const [registeredSlug, setRegisteredSlug] = useState("");
  const [activeSocialWizard, setActiveSocialWizard] = useState<
    "WHATSAPP" | "INSTAGRAM" | "FACEBOOK" | null
  >(null);
  const [connectedSocials, setConnectedSocials] = useState<
    Partial<Record<"WHATSAPP" | "INSTAGRAM" | "FACEBOOK", SocialAccountSync>>
  >({});

  // Status
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Forgot / Reset Password state
  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [devResetHint, setDevResetHint] = useState<string | null>(null);

  const handleBusinessNameChange = (val: string) => {
    setBusinessName(val);
    if (!slugEditedManually) {
      const autoSlug = val
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 28);
      setCustomSlug(autoSlug);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail || !loginPassword) {
      setErrorMessage("Please enter your email address and password.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.loginWithCredentials({
        email: cleanEmail,
        password: loginPassword,
      });
      const role = (res.vendor?.role as PlatformRole) || "growth";
      onLoginSuccess({
        email: res.vendor?.email || cleanEmail,
        businessName: res.vendor?.businessName || "My Store",
        role,
        isNewUser: false,
      });
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Invalid email or password."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleContinueToStoreStep = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    const cleanEmail = signupEmail.trim().toLowerCase();
    if (!fullName.trim() || fullName.trim().length < 2) {
      setErrorMessage("Please enter your full name.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    if (signupPassword.length < 8) {
      setErrorMessage("Password must be at least 8 characters long.");
      return;
    }
    if (signupPassword !== confirmSignupPassword) {
      setErrorMessage("Passwords do not match. Please re-enter your password to confirm.");
      return;
    }
    if (emailVerified) {
      setStep("SIGNUP_STORE_PATH");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.requestSignupEmailCode(cleanEmail, fullName.trim());
      setDevEmailVerifyHint(
        res.devVerifyCode ? `Local dev verification code: ${res.devVerifyCode}` : null
      );
      setSuccessMessage(res.message);
      setStep("SIGNUP_VERIFY_EMAIL");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not send verification code."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmEmailVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    const cleanCode = emailVerifyCode.replace(/\D/g, "");
    if (cleanCode.length !== 6) {
      setErrorMessage("Please enter the 6-digit verification code sent to your email.");
      return;
    }
    setSubmitting(true);
    try {
      await api.confirmSignupEmailCode({
        email: signupEmail.trim().toLowerCase(),
        code: cleanCode,
      });
      setEmailVerified(true);
      setDevEmailVerifyHint(null);
      setStep("SIGNUP_STORE_PATH");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Invalid or expired verification code."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterStoreSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (!businessName.trim() || businessName.trim().length < 2) {
      setErrorMessage("Please enter your business or storefront name.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.registerAccount({
        email: signupEmail.trim().toLowerCase(),
        password: signupPassword,
        fullName: fullName.trim(),
        businessName: businessName.trim(),
        slug: customSlug.trim() || undefined,
        role: signupRole,
        baseState,
        baseCity: baseCity.trim() || baseState,
        phone: signupPhone.trim() || undefined,
      });

      const payload: AuthSuccessPayload = {
        email: res.user.email,
        businessName: res.vendor.businessName,
        role: res.vendor.role,
        isNewUser: true,
        onboardingLanding: res.onboardingLanding,
      };
      setRegisteredPayload(payload);
      setRegisteredSlug(res.vendor.slug);
      // When Social Channel Plugins are in standby, launch straight into the user's
      // role-based workspace (Find Suppliers / Products / Market Boost) without friction.
      if (!isSocialPluginsEnabled()) {
        onLoginSuccess(payload);
        return;
      }
      setStep("SIGNUP_OPTIONAL_SOCIALS");
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Could not create your account. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinishOnboarding = () => {
    if (registeredPayload) {
      onLoginSuccess(registeredPayload);
    }
  };

  const handleRequestPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setDevResetHint(null);
    const cleanEmail = resetEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage("Please enter a valid email address.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.requestPasswordReset(cleanEmail);
      if (res.devResetCode) {
        setDevResetHint(`Your 6-digit reset code: ${res.devResetCode}`);
      }
      setSuccessMessage(res.message);
      setStep("RESET_PASSWORD");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not send password reset code."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    if (resetCode.trim().replace(/\D/g, "").length !== 6) {
      setErrorMessage("Please enter the 6-digit reset code.");
      return;
    }
    if (resetNewPassword.length < 8) {
      setErrorMessage("New password must be at least 8 characters long.");
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setErrorMessage("Passwords do not match. Please re-enter to confirm.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.confirmPasswordReset({
        email: resetEmail.trim().toLowerCase(),
        code: resetCode.trim(),
        newPassword: resetNewPassword,
      });
      setLoginEmail(resetEmail.trim().toLowerCase());
      setLoginPassword("");
      setResetCode("");
      setResetNewPassword("");
      setResetConfirmPassword("");
      setDevResetHint(null);
      setSuccessMessage(res.message);
      setStep("LOGIN");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Could not reset password."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const storefrontHost = getStorefrontHostDisplay();

  const roleCards: Array<{
    role: PlatformRole;
    badge: string;
    title: string;
    desc: string;
    landingHint: string;
  }> = [
    {
      role: "starter",
      badge: "Solo Creator",
      title: "Solo Brand",
      desc: "Launch your own independent brand storefront, list your products, accept instant transfers & manage orders solo.",
      landingHint: "Opens Products & Solo Storefront setup",
    },
    {
      role: "reseller",
      badge: "Zero Inventory",
      title: "Dropshipper",
      desc: "Mirror verified supplier products & sell on your own storefront with automated split payouts.",
      landingHint: "Opens Find Suppliers directory immediately",
    },
    {
      role: "growth",
      badge: "Full Website",
      title: "Retail Vendor",
      desc: "Scale your brand with team seats, Market Boost visibility, analytics, bookings & multi-channel sync.",
      landingHint: "Opens Products & Storefront setup",
    },
    {
      role: "pro",
      badge: "Wholesale Hub",
      title: "Wholesale Supplier",
      desc: "Publish your catalog to dropshippers, manage wholesale bookings & bulk logistics.",
      landingHint: "Opens Wholesale Directory setup",
    },
  ];

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-x-clip">
      {/* Subtle daylight background accent */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-32 w-96 h-96 rounded-full bg-emerald-100/60 blur-3xl" />
        <div className="absolute -bottom-40 -left-32 w-96 h-96 rounded-full bg-emerald-50/80 blur-3xl" />
      </div>

      {/* Brand Header */}
      <div className="relative z-10 mb-6 flex items-center gap-2.5">
        <div className="w-10 h-10 rounded-2xl bg-[#0d5c3a] text-white font-black text-lg flex items-center justify-center shadow-md shadow-emerald-900/20">
          C
        </div>
        <div>
          <div className="text-lg font-extrabold tracking-tight text-slate-900 leading-none">
            Caterlog
          </div>
          <div className="text-[11px] font-medium text-slate-500 mt-0.5">
            Commerce OS · Storefront &amp; Network
          </div>
        </div>
      </div>

      {/* Main Card Container */}
      <div className="relative z-10 w-full max-w-[480px] bg-white rounded-[28px] border border-slate-200/90 p-6 sm:p-8 shadow-[0_24px_70px_-16px_rgba(15,23,42,0.12)]">
        {/* Error & Success Banners */}
        {errorMessage && (
          <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2.5">
            <span className="shrink-0 mt-0.5">⚠️</span>
            <span>{errorMessage}</span>
          </div>
        )}
        {successMessage && (
          <div className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-start gap-2.5">
            <span className="shrink-0 mt-0.5">✓</span>
            <span>{successMessage}</span>
          </div>
        )}

        {/* ================================================================ */}
        {/* STEP 0: PRODUCTION EMAIL + PASSWORD SIGN IN                      */}
        {/* ================================================================ */}
        {step === "LOGIN" && (
          <form onSubmit={handleLoginSubmit} className="space-y-5 text-xs">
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
                  onChange={(e) => setLoginEmail(e.target.value)}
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
                      onClick={() => setShowPassword((v) => !v)}
                      className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMessage(null);
                        setSuccessMessage(null);
                        setResetEmail(loginEmail);
                        setStep("FORGOT_PASSWORD");
                      }}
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
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white font-medium text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-[#0d5c3a] hover:bg-[#0b4b2f] disabled:opacity-60 text-white font-bold shadow-lg shadow-emerald-900/15 transition-all cursor-pointer"
            >
              {submitting ? "Verifying session..." : "Sign In →"}
            </button>

            <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-500">
              New to Caterlog?{" "}
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setStep("SIGNUP_ACCOUNT");
                }}
                className="font-bold text-emerald-700 hover:underline cursor-pointer"
              >
                Create your free store account
              </button>
            </div>
          </form>
        )}

        {/* ================================================================ */}
        {/* FORGOT PASSWORD STEP 1: REQUEST 6-DIGIT RESET CODE               */}
        {/* ================================================================ */}
        {step === "FORGOT_PASSWORD" && (
          <form onSubmit={handleRequestPasswordReset} className="space-y-5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                Password Recovery
              </span>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setSuccessMessage(null);
                  setStep("LOGIN");
                }}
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
                Enter your account email and we&apos;ll generate a 6-digit password reset code valid for 15 minutes.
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
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="you@yourbusiness.com"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white font-medium text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-[#0d5c3a] hover:bg-[#0b4b2f] disabled:opacity-60 text-white font-bold shadow-lg shadow-emerald-900/15 transition-all cursor-pointer"
            >
              {submitting ? "Sending reset code..." : "Send 6-Digit Reset Code →"}
            </button>
          </form>
        )}

        {/* ================================================================ */}
        {/* FORGOT PASSWORD STEP 2: ENTER CODE & SET NEW PASSWORD            */}
        {/* ================================================================ */}
        {step === "RESET_PASSWORD" && (
          <form onSubmit={handleConfirmPasswordReset} className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                Enter Reset Code
              </span>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setStep("FORGOT_PASSWORD");
                }}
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
                Enter the 6-digit code sent to <strong className="text-slate-800">{resetEmail}</strong> and choose a new password.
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
                onChange={(e) => setResetCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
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
                  onClick={() => setShowResetPassword((v) => !v)}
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
                onChange={(e) => setResetNewPassword(e.target.value)}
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
                onChange={(e) => setResetConfirmPassword(e.target.value)}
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

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-[#0d5c3a] hover:bg-[#0b4b2f] disabled:opacity-60 text-white font-bold shadow-lg shadow-emerald-900/15 transition-all cursor-pointer"
            >
              {submitting ? "Updating password..." : "Reset Password & Sign In →"}
            </button>
          </form>
        )}

        {/* ================================================================ */}
        {/* STEP 1: CREATE ACCOUNT (EMAIL + PASSWORD FIRST, NO SOCIAL GATE)  */}
        {/* ================================================================ */}
        {step === "SIGNUP_ACCOUNT" && (
          <form onSubmit={handleContinueToStoreStep} className="space-y-5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                Step 1 of 3 · Account
              </span>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setStep("LOGIN");
                }}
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
                Start with email &amp; password — launch your live storefront immediately and connect socials whenever you&apos;re ready.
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
                  onChange={(e) => setFullName(e.target.value)}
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
                  onChange={(e) => setSignupEmail(e.target.value)}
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
                    onClick={() => setShowSignupPassword((v) => !v)}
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
                  onChange={(e) => setSignupPassword(e.target.value)}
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
                  onChange={(e) => setConfirmSignupPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className={`w-full px-4 py-3 rounded-2xl border bg-slate-50 focus:bg-white font-medium text-slate-900 focus:outline-none focus:ring-4 ${
                    confirmSignupPassword.length > 0 && confirmSignupPassword !== signupPassword
                      ? "border-rose-300 focus:ring-rose-500/15 focus:border-rose-500"
                      : confirmSignupPassword.length >= 8 && confirmSignupPassword === signupPassword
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
                  Phone Number <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="tel"
                  autoComplete="tel"
                  value={signupPhone}
                  onChange={(e) => setSignupPhone(e.target.value)}
                  placeholder="+234 803 000 0000"
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white font-medium text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-[#0d5c3a] hover:bg-[#0b4b2f] disabled:opacity-60 text-white font-bold shadow-lg shadow-emerald-900/15 transition-all cursor-pointer"
            >
              {submitting ? "Sending verification code..." : "Verify Email & Continue →"}
            </button>

            <p className="text-[11px] text-center text-slate-400">
              By creating an account, you agree to our{" "}
              <a href="/terms" target="_blank" rel="noreferrer" className="text-emerald-700 font-semibold hover:underline">
                Terms of Service
              </a>{" "}
              and{" "}
              <a href="/privacy" target="_blank" rel="noreferrer" className="text-emerald-700 font-semibold hover:underline">
                Privacy Policy
              </a>
              .
            </p>
          </form>
        )}

        {/* ================================================================ */}
        {/* STEP 1B: 6-DIGIT EMAIL VERIFICATION                              */}
        {/* ================================================================ */}
        {step === "SIGNUP_VERIFY_EMAIL" && (
          <form onSubmit={handleConfirmEmailVerification} className="space-y-5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                Email Verification
              </span>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setStep("SIGNUP_ACCOUNT");
                }}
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
                Enter the 6-digit code sent to <strong>{signupEmail}</strong> to protect your
                storefront and recovery access.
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
                onChange={(e) => setEmailVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
                className="w-full text-center tracking-[0.55em] text-xl font-black px-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || emailVerifyCode.length !== 6}
              className="w-full py-3.5 rounded-2xl bg-[#0d5c3a] hover:bg-[#0b4b2f] disabled:opacity-60 text-white font-bold shadow-lg shadow-emerald-900/15 transition-all cursor-pointer"
            >
              {submitting ? "Verifying..." : "Verify & Choose Store Path →"}
            </button>
          </form>
        )}

        {/* ================================================================ */}
        {/* STEP 2: CHOOSE BUSINESS PATH & CLAIM LIVE STOREFRONT             */}
        {/* ================================================================ */}
        {step === "SIGNUP_STORE_PATH" && (
          <form onSubmit={handleRegisterStoreSubmit} className="space-y-5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                Step 2 of 3 · Business Path
              </span>
              <button
                type="button"
                onClick={() => {
                  setErrorMessage(null);
                  setStep("SIGNUP_ACCOUNT");
                }}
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
                Your selection configures your workspace, permissions, and starting workflow.
              </p>
            </div>

            {/* Role Selection Cards */}
            <div className="space-y-2.5">
              {roleCards.map((card) => {
                const selected = signupRole === card.role;
                return (
                  <button
                    key={card.role}
                    type="button"
                    onClick={() => setSignupRole(card.role)}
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
                  onChange={(e) => handleBusinessNameChange(e.target.value)}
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
                    onChange={(e) => {
                      setSlugEditedManually(true);
                      setCustomSlug(
                        e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "")
                      );
                    }}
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
                    onChange={(e) => setBaseState(e.target.value)}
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
                    onChange={(e) => setBaseCity(e.target.value)}
                    placeholder="Ikeja, Lekki..."
                    className="w-full px-3 py-2.5 border border-slate-200 rounded-2xl bg-slate-50 font-medium text-slate-900"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-[#0d5c3a] hover:bg-[#0b4b2f] disabled:opacity-60 text-white font-bold shadow-lg shadow-emerald-900/15 transition-all cursor-pointer"
            >
              {submitting ? "Creating your store..." : "Create Store & Continue →"}
            </button>
          </form>
        )}

        {/* ================================================================ */}
        {/* STEP 3: OPTIONAL SOCIAL CHANNELS (SKIPPABLE — STOREFRONT READY)  */}
        {/* ================================================================ */}
        {step === "SIGNUP_OPTIONAL_SOCIALS" && (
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
                Your live storefront, checkout, bookings, and supplier network are already active. You can link WhatsApp, Instagram, or Facebook now or skip and connect them anytime in Settings.
              </p>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  {
                    platform: "WHATSAPP" as const,
                    title: "WhatsApp Business",
                    subtitle: "AI Sales Co-Pilot & order alerts",
                    icon: "💬",
                  },
                  {
                    platform: "INSTAGRAM" as const,
                    title: "Instagram Direct",
                    subtitle: "DM & Story inquiry capture",
                    icon: "📸",
                  },
                  {
                    platform: "FACEBOOK" as const,
                    title: "Facebook Messenger",
                    subtitle: "Page inbox & ad lead checkout",
                    icon: "🔵",
                  },
                ] as const
              ).map((ch) => {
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
                      onClick={() => setActiveSocialWizard(ch.platform)}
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

            <button
              type="button"
              onClick={handleFinishOnboarding}
              className="w-full py-3.5 rounded-2xl bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white font-bold shadow-lg shadow-emerald-900/15 transition-all cursor-pointer"
            >
              {signupRole === "reseller"
                ? "Skip for now → Browse Verified Suppliers"
                : signupRole === "pro"
                  ? "Skip for now → Set Up Wholesale Directory"
                  : "Skip for now → Open My Store Dashboard"}
            </button>
          </div>
        )}
      </div>

      {/* Optional Social Sync Wizard Modal */}
      {activeSocialWizard && (
        <SocialSyncWizardModal
          platform={activeSocialWizard}
          businessName={businessName || "My Store"}
          initialData={connectedSocials[activeSocialWizard]}
          onClose={() => setActiveSocialWizard(null)}
          onSynced={(result) => {
            setConnectedSocials((prev) => ({
              ...prev,
              [activeSocialWizard]: result.socialAccount,
            }));
            setActiveSocialWizard(null);
          }}
        />
      )}
    </div>
  );
}
