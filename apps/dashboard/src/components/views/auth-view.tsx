"use client";

import dynamic from "next/dynamic";
import { useAuthViewState } from "@/hooks/use-auth-view-state";
import type {
  AuthSuccessPayload,
  AuthViewProps,
} from "@/lib/auth/auth-helpers";

export type { AuthSuccessPayload };

const FormSkeleton = () => (
  <div className="space-y-4 animate-pulse py-4">
    <div className="h-7 w-48 rounded-lg bg-slate-100" />
    <div className="h-11 rounded-2xl bg-slate-100" />
    <div className="h-11 rounded-2xl bg-slate-100" />
    <div className="h-12 rounded-2xl bg-slate-100" />
  </div>
);

const LoginForm = dynamic(
  () => import("@/components/ui/auth/login-form").then((m) => m.LoginForm),
  { ssr: false, loading: FormSkeleton },
);

const ForgotPasswordFlow = dynamic(
  () =>
    import("@/components/ui/auth/forgot-password-flow").then(
      (m) => m.ForgotPasswordFlow,
    ),
  { ssr: false, loading: FormSkeleton },
);

const SignupWizardSteps = dynamic(
  () =>
    import("@/components/ui/auth/signup-wizard-steps").then(
      (m) => m.SignupWizardSteps,
    ),
  { ssr: false, loading: FormSkeleton },
);

const SocialSyncWizardModal = dynamic(
  () =>
    import("@/components/modals/social-sync-wizard-modal").then(
      (m) => m.SocialSyncWizardModal,
    ),
  { ssr: false },
);

export function AuthView({
  initialMode = "login",
  initialClaimSlug = "",
  onLoginSuccess,
}: AuthViewProps) {
  const auth = useAuthViewState({
    initialMode,
    initialClaimSlug,
    onLoginSuccess,
  });

  const isForgotFlow =
    auth.step === "FORGOT_PASSWORD" || auth.step === "RESET_PASSWORD";
  const isSignupFlow =
    auth.step === "SIGNUP_ACCOUNT" ||
    auth.step === "SIGNUP_VERIFY_EMAIL" ||
    auth.step === "SIGNUP_STORE_PATH" ||
    auth.step === "SIGNUP_OPTIONAL_SOCIALS";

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
        {auth.errorMessage && (
          <div className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2.5">
            <span className="shrink-0 mt-0.5">⚠️</span>
            <span>{auth.errorMessage}</span>
          </div>
        )}
        {auth.successMessage && (
          <div className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-start gap-2.5">
            <span className="shrink-0 mt-0.5">✓</span>
            <span>{auth.successMessage}</span>
          </div>
        )}

        {auth.step === "LOGIN" && (
          <LoginForm
            loginEmail={auth.loginEmail}
            onLoginEmailChange={auth.setLoginEmail}
            loginPassword={auth.loginPassword}
            onLoginPasswordChange={auth.setLoginPassword}
            showPassword={auth.showPassword}
            onToggleShowPassword={() => auth.setShowPassword((v) => !v)}
            submitting={auth.submitting}
            onSubmit={auth.handleLoginSubmit}
            onForgotPassword={auth.handleOpenForgotPassword}
            onCreateAccount={() => auth.goToStep("SIGNUP_ACCOUNT")}
          />
        )}

        {isForgotFlow && (
          <ForgotPasswordFlow
            step={auth.step as "FORGOT_PASSWORD" | "RESET_PASSWORD"}
            resetEmail={auth.resetEmail}
            onResetEmailChange={auth.setResetEmail}
            resetCode={auth.resetCode}
            onResetCodeChange={auth.setResetCode}
            resetNewPassword={auth.resetNewPassword}
            onResetNewPasswordChange={auth.setResetNewPassword}
            resetConfirmPassword={auth.resetConfirmPassword}
            onResetConfirmPasswordChange={auth.setResetConfirmPassword}
            showResetPassword={auth.showResetPassword}
            onToggleShowResetPassword={() =>
              auth.setShowResetPassword((v) => !v)
            }
            devResetHint={auth.devResetHint}
            submitting={auth.submitting}
            onRequestReset={auth.handleRequestPasswordReset}
            onConfirmReset={auth.handleConfirmPasswordReset}
            onBackToLogin={() => auth.goToStep("LOGIN", true)}
            onChangeEmail={() => auth.goToStep("FORGOT_PASSWORD")}
          />
        )}

        {isSignupFlow && (
          <SignupWizardSteps
            step={
              auth.step as
                | "SIGNUP_ACCOUNT"
                | "SIGNUP_VERIFY_EMAIL"
                | "SIGNUP_STORE_PATH"
                | "SIGNUP_OPTIONAL_SOCIALS"
            }
            submitting={auth.submitting}
            fullName={auth.fullName}
            onFullNameChange={auth.setFullName}
            signupEmail={auth.signupEmail}
            onSignupEmailChange={auth.setSignupEmail}
            signupPassword={auth.signupPassword}
            onSignupPasswordChange={auth.setSignupPassword}
            confirmSignupPassword={auth.confirmSignupPassword}
            onConfirmSignupPasswordChange={auth.setConfirmSignupPassword}
            showSignupPassword={auth.showSignupPassword}
            onToggleShowSignupPassword={() =>
              auth.setShowSignupPassword((v) => !v)
            }
            signupPhone={auth.signupPhone}
            onSignupPhoneChange={auth.setSignupPhone}
            onContinueToStoreStep={auth.handleContinueToStoreStep}
            onSwitchToLogin={() => auth.goToStep("LOGIN")}
            emailVerifyCode={auth.emailVerifyCode}
            onEmailVerifyCodeChange={auth.setEmailVerifyCode}
            devEmailVerifyHint={auth.devEmailVerifyHint}
            onConfirmEmailVerification={auth.handleConfirmEmailVerification}
            onBackToAccountStep={() => auth.goToStep("SIGNUP_ACCOUNT")}
            signupRole={auth.signupRole}
            onSignupRoleChange={auth.setSignupRole}
            businessName={auth.businessName}
            onBusinessNameChange={auth.handleBusinessNameChange}
            customSlug={auth.customSlug}
            onCustomSlugChange={auth.handleCustomSlugChange}
            baseState={auth.baseState}
            onBaseStateChange={auth.setBaseState}
            baseCity={auth.baseCity}
            onBaseCityChange={auth.setBaseCity}
            onRegisterStoreSubmit={auth.handleRegisterStoreSubmit}
            registeredSlug={auth.registeredSlug}
            connectedSocials={auth.connectedSocials}
            onOpenSocialWizard={auth.setActiveSocialWizard}
            onFinishOnboarding={auth.handleFinishOnboarding}
          />
        )}
      </div>

      {/* Optional Social Sync Wizard Modal */}
      {auth.activeSocialWizard && (
        <SocialSyncWizardModal
          platform={auth.activeSocialWizard}
          businessName={auth.businessName || "My Store"}
          initialData={auth.connectedSocials[auth.activeSocialWizard]}
          onClose={() => auth.setActiveSocialWizard(null)}
          onSynced={(result) => auth.handleSocialSynced(result.socialAccount)}
        />
      )}
    </div>
  );
}
