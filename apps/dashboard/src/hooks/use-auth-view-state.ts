"use client";

import type React from "react";
import { useCallback, useRef, useState } from "react";
import { isSocialPluginsEnabled } from "@/lib/api";
import { useAuthSession } from "@/hooks/use-auth-session";
import type { PlatformRole, SocialAccountSync } from "@/lib/types";
import {
  EMAIL_REGEX,
  sanitizeSlugInput,
  slugifyStoreName,
  type AuthStep,
  type AuthSuccessPayload,
  type SocialPlatform,
} from "@/lib/auth/auth-helpers";

interface UseAuthViewStateParams {
  initialMode: "login" | "onboarding";
  initialClaimSlug: string;
  onLoginSuccess: (user: AuthSuccessPayload) => void;
}

export function useAuthViewState({
  initialMode,
  initialClaimSlug,
  onLoginSuccess,
}: UseAuthViewStateParams) {
  const [step, setStep] = useState<AuthStep>(
    initialMode === "onboarding" ? "SIGNUP_ACCOUNT" : "LOGIN",
  );

  // Login state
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
  const [devEmailVerifyHint, setDevEmailVerifyHint] = useState<string | null>(
    null,
  );
  const [emailVerified, setEmailVerified] = useState(false);

  // Registration Step 2: Business Path & Storefront
  const [businessName, setBusinessName] = useState("");
  const [customSlug, setCustomSlug] = useState(() =>
    sanitizeSlugInput(initialClaimSlug),
  );
  const [slugEditedManually, setSlugEditedManually] = useState(
    Boolean(initialClaimSlug.trim()),
  );
  const [signupRole, setSignupRole] = useState<PlatformRole>("starter");
  const [baseState, setBaseState] = useState("Lagos");
  const [baseCity, setBaseCity] = useState("Ikeja");

  // Registration Step 3: Optional Socials (post-registration)
  const [registeredPayload, setRegisteredPayload] =
    useState<AuthSuccessPayload | null>(null);
  const [registeredSlug, setRegisteredSlug] = useState("");
  const [activeSocialWizard, setActiveSocialWizard] =
    useState<SocialPlatform | null>(null);
  const [connectedSocials, setConnectedSocials] = useState<
    Partial<Record<SocialPlatform, SocialAccountSync>>
  >({});

  // Status
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Forgot / Reset Password state
  const [resetEmail, setResetEmail] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [resetNewPassword, setResetNewPassword] = useState("");
  const [resetConfirmPassword, setResetConfirmPassword] = useState("");
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [devResetHint, setDevResetHint] = useState<string | null>(null);

  const onLoginSuccessRef = useRef(onLoginSuccess);
  onLoginSuccessRef.current = onLoginSuccess;

  const {
    loginMutation,
    requestSignupEmailCodeMutation,
    confirmSignupEmailCodeMutation,
    registerMutation,
    requestPasswordResetMutation,
    confirmPasswordResetMutation,
    isAuthSubmitting: submitting,
  } = useAuthSession({
    onError: (err) => {
      setErrorMessage(err.message);
    },
  });

  const handleBusinessNameChange = useCallback(
    (val: string) => {
      setBusinessName(val);
      if (!slugEditedManually) {
        setCustomSlug(slugifyStoreName(val));
      }
    },
    [slugEditedManually],
  );

  const handleCustomSlugChange = useCallback((val: string) => {
    setSlugEditedManually(true);
    setCustomSlug(sanitizeSlugInput(val));
  }, []);

  const handleLoginSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setErrorMessage(null);
      const cleanEmail = loginEmail.trim().toLowerCase();
      if (!cleanEmail || !loginPassword) {
        setErrorMessage("Please enter your email address and password.");
        return;
      }
      const res = await loginMutation.run({
        email: cleanEmail,
        password: loginPassword,
      });
      if (res) {
        const role = (res.vendor?.role as PlatformRole) || "growth";
        onLoginSuccessRef.current({
          email: res.vendor?.email || cleanEmail,
          businessName: res.vendor?.businessName || "My Store",
          role,
          isNewUser: false,
        });
      }
    },
    [loginEmail, loginPassword, loginMutation],
  );

  const handleContinueToStoreStep = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setErrorMessage(null);
      setSuccessMessage(null);
      const cleanEmail = signupEmail.trim().toLowerCase();
      if (!fullName.trim() || fullName.trim().length < 2) {
        setErrorMessage("Please enter your full name.");
        return;
      }
      if (!EMAIL_REGEX.test(cleanEmail)) {
        setErrorMessage("Please enter a valid email address.");
        return;
      }
      if (signupPassword.length < 8) {
        setErrorMessage("Password must be at least 8 characters long.");
        return;
      }
      if (signupPassword !== confirmSignupPassword) {
        setErrorMessage(
          "Passwords do not match. Please re-enter your password to confirm.",
        );
        return;
      }
      if (emailVerified) {
        setStep("SIGNUP_STORE_PATH");
        return;
      }
      const res = await requestSignupEmailCodeMutation.run(
        cleanEmail,
        fullName.trim(),
      );
      if (res) {
        setDevEmailVerifyHint(
          res.devVerifyCode
            ? `Local dev verification code: ${res.devVerifyCode}`
            : null,
        );
        setSuccessMessage(res.message);
        setStep("SIGNUP_VERIFY_EMAIL");
      }
    },
    [
      signupEmail,
      fullName,
      signupPassword,
      confirmSignupPassword,
      emailVerified,
      requestSignupEmailCodeMutation,
    ],
  );

  const handleConfirmEmailVerification = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setErrorMessage(null);
      setSuccessMessage(null);
      const cleanCode = emailVerifyCode.replace(/\D/g, "");
      if (cleanCode.length !== 6) {
        setErrorMessage(
          "Please enter the 6-digit verification code sent to your email.",
        );
        return;
      }
      const res = await confirmSignupEmailCodeMutation.run({
        email: signupEmail.trim().toLowerCase(),
        code: cleanCode,
      });
      if (res) {
        setEmailVerified(true);
        setDevEmailVerifyHint(null);
        setStep("SIGNUP_STORE_PATH");
      }
    },
    [emailVerifyCode, signupEmail, confirmSignupEmailCodeMutation],
  );

  const handleRegisterStoreSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setErrorMessage(null);
      if (!businessName.trim() || businessName.trim().length < 2) {
        setErrorMessage("Please enter your business or storefront name.");
        return;
      }
      const res = await registerMutation.run({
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
      if (res) {
        const payload: AuthSuccessPayload = {
          email: res.user.email,
          businessName: res.vendor.businessName,
          role: res.vendor.role,
          isNewUser: true,
          onboardingLanding: res.onboardingLanding,
        };
        setRegisteredPayload(payload);
        setRegisteredSlug(res.vendor.slug);
        if (!isSocialPluginsEnabled()) {
          onLoginSuccessRef.current(payload);
          return;
        }
        setStep("SIGNUP_OPTIONAL_SOCIALS");
      }
    },
    [
      businessName,
      signupEmail,
      signupPassword,
      fullName,
      customSlug,
      signupRole,
      baseState,
      baseCity,
      signupPhone,
      registerMutation,
    ],
  );

  const handleFinishOnboarding = useCallback(() => {
    if (registeredPayload) {
      onLoginSuccessRef.current(registeredPayload);
    }
  }, [registeredPayload]);

  const handleRequestPasswordReset = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setErrorMessage(null);
      setSuccessMessage(null);
      setDevResetHint(null);
      const cleanEmail = resetEmail.trim().toLowerCase();
      if (!EMAIL_REGEX.test(cleanEmail)) {
        setErrorMessage("Please enter a valid email address.");
        return;
      }
      const res = await requestPasswordResetMutation.run(cleanEmail);
      if (res) {
        if (res.devResetCode) {
          setDevResetHint(`Your 6-digit reset code: ${res.devResetCode}`);
        }
        setSuccessMessage(res.message);
        setStep("RESET_PASSWORD");
      }
    },
    [resetEmail, requestPasswordResetMutation],
  );

  const handleConfirmPasswordReset = useCallback(
    async (e: React.FormEvent) => {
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
        setErrorMessage(
          "Passwords do not match. Please re-enter to confirm.",
        );
        return;
      }
      const cleanEmail = resetEmail.trim().toLowerCase();
      const res = await confirmPasswordResetMutation.run({
        email: cleanEmail,
        code: resetCode.trim(),
        newPassword: resetNewPassword,
      });
      if (res) {
        setLoginEmail(cleanEmail);
        setLoginPassword("");
        setResetCode("");
        setResetNewPassword("");
        setResetConfirmPassword("");
        setDevResetHint(null);
        setSuccessMessage(res.message);
        setStep("LOGIN");
      }
    },
    [
      resetEmail,
      resetCode,
      resetNewPassword,
      resetConfirmPassword,
      confirmPasswordResetMutation,
    ],
  );

  const goToStep = useCallback((nextStep: AuthStep, clearSuccess = false) => {
    setErrorMessage(null);
    if (clearSuccess) setSuccessMessage(null);
    setStep(nextStep);
  }, []);

  const handleOpenForgotPassword = useCallback(() => {
    setErrorMessage(null);
    setSuccessMessage(null);
    setResetEmail(loginEmail);
    setStep("FORGOT_PASSWORD");
  }, [loginEmail]);

  const handleSocialSynced = useCallback(
    (socialAccount: SocialAccountSync) => {
      if (!activeSocialWizard) return;
      setConnectedSocials((prev) => ({
        ...prev,
        [activeSocialWizard]: socialAccount,
      }));
      setActiveSocialWizard(null);
    },
    [activeSocialWizard],
  );

  return {
    step,
    goToStep,
    submitting,
    errorMessage,
    successMessage,
    // Login
    loginEmail,
    setLoginEmail,
    loginPassword,
    setLoginPassword,
    showPassword,
    setShowPassword,
    handleLoginSubmit,
    handleOpenForgotPassword,
    // Forgot / Reset
    resetEmail,
    setResetEmail,
    resetCode,
    setResetCode,
    resetNewPassword,
    setResetNewPassword,
    resetConfirmPassword,
    setResetConfirmPassword,
    showResetPassword,
    setShowResetPassword,
    devResetHint,
    handleRequestPasswordReset,
    handleConfirmPasswordReset,
    // Signup
    fullName,
    setFullName,
    signupEmail,
    setSignupEmail,
    signupPassword,
    setSignupPassword,
    confirmSignupPassword,
    setConfirmSignupPassword,
    showSignupPassword,
    setShowSignupPassword,
    signupPhone,
    setSignupPhone,
    emailVerifyCode,
    setEmailVerifyCode,
    devEmailVerifyHint,
    businessName,
    handleBusinessNameChange,
    customSlug,
    handleCustomSlugChange,
    signupRole,
    setSignupRole,
    baseState,
    setBaseState,
    baseCity,
    setBaseCity,
    registeredSlug,
    activeSocialWizard,
    setActiveSocialWizard,
    connectedSocials,
    handleContinueToStoreStep,
    handleConfirmEmailVerification,
    handleRegisterStoreSubmit,
    handleFinishOnboarding,
    handleSocialSynced,
  };
}
