"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { api } from "@/lib/api";

export type SecurityPinModalMode =
  | "CREATE"
  | "ACTIVATE"
  | "DEACTIVATE"
  | "CHANGE"
  | "FORGOT_VERIFY"
  | "RESET_SET_NEW";

interface SecurityPinModalProps {
  isOpen: boolean;
  initialMode: SecurityPinModalMode;
  hasPin: boolean;
  totpEnabled: boolean;
  emailMasked?: string;
  unlockStandbyOnReset?: boolean;
  onClose: () => void;
  onSuccess: (result: {
    action: string;
    hasPin: boolean;
    pinEnabled: boolean;
    unlocked?: boolean;
  }) => void;
}

export function SecurityPinModal({
  isOpen,
  initialMode,
  hasPin,
  totpEnabled,
  emailMasked,
  unlockStandbyOnReset = false,
  onClose,
  onSuccess,
}: SecurityPinModalProps) {
  const [mode, setMode] = useState<SecurityPinModalMode>(initialMode);
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [password, setPassword] = useState("");

  // Secondary channel reset state
  const [channel, setChannel] = useState<"EMAIL_OTP" | "GOOGLE_AUTH">(
    totpEnabled ? "GOOGLE_AUTH" : "EMAIL_OTP"
  );
  const [otpSent, setOtpSent] = useState(false);
  const [otpEmailMasked, setOtpEmailMasked] = useState(emailMasked || "");
  const [verifyCode, setVerifyCode] = useState("");
  const [resetToken, setResetToken] = useState<string | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setCurrentPin("");
    setNewPin("");
    setConfirmPin("");
    setPassword("");
    setChannel(totpEnabled ? "GOOGLE_AUTH" : "EMAIL_OTP");
    setOtpSent(false);
    setOtpEmailMasked(emailMasked || "");
    setVerifyCode("");
    setResetToken(null);
    setError(null);
    setInfo(null);
  }, [isOpen, initialMode, totpEnabled, emailMasked]);

  if (!isOpen) return null;

  const sanitize6 = (val: string) => val.replace(/\D/g, "").slice(0, 6);

  const handleRequestEmailOtp = async () => {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const res = await api.requestSecurityPinResetOtp();
      setOtpSent(true);
      setOtpEmailMasked(res.emailMasked || emailMasked || "your registered email");
      setInfo(`A 6-digit verification code was sent to ${res.emailMasked}. Valid for 10 minutes.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send Email OTP.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (verifyCode.length !== 6) {
      setError("Enter the 6-digit verification code.");
      return;
    }
    setBusy(true);
    try {
      const res = await api.verifySecurityPinResetChannel({
        channel,
        code: verifyCode,
      });
      setResetToken(res.resetToken);
      setNewPin("");
      setConfirmPin("");
      setMode("RESET_SET_NEW");
      setInfo("Identity verified! Now create your new 6-digit Security PIN.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification code invalid or expired.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    if (mode === "CREATE") {
      if (newPin.length !== 6) return setError("Enter a 6-digit Security PIN.");
      if (newPin !== confirmPin) return setError("Your 6-digit PINs do not match.");
      if (!password && !resetToken) {
        return setError("Enter your account password to authorize creating your Security PIN.");
      }
      setBusy(true);
      try {
        await api.createSecurityPin({
          newPin,
          password: password || undefined,
          resetToken: resetToken || undefined,
        });
        onSuccess({ action: "created", hasPin: true, pinEnabled: true });
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not create Security PIN.");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === "DEACTIVATE") {
      if (currentPin.length !== 6) return setError("Enter your current 6-digit PIN.");
      setBusy(true);
      try {
        await api.deactivateSecurityPin({ currentPin });
        onSuccess({ action: "deactivated", hasPin: true, pinEnabled: false });
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Incorrect 6-digit PIN.");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === "ACTIVATE") {
      if (!hasPin) {
        setMode("CREATE");
        return;
      }
      if (currentPin.length !== 6) return setError("Enter your existing 6-digit PIN to reactivate.");
      setBusy(true);
      try {
        await api.activateSecurityPin({ currentPin });
        onSuccess({ action: "activated", hasPin: true, pinEnabled: true });
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Incorrect 6-digit PIN.");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === "CHANGE") {
      if (currentPin.length !== 6) return setError("Enter your current 6-digit PIN.");
      if (newPin.length !== 6) return setError("Enter your new 6-digit PIN.");
      if (newPin !== confirmPin) return setError("New PIN confirmation does not match.");
      setBusy(true);
      try {
        await api.changeSecurityPin({ currentPin, newPin });
        onSuccess({ action: "changed", hasPin: true, pinEnabled: true });
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not change Security PIN.");
      } finally {
        setBusy(false);
      }
      return;
    }

    if (mode === "RESET_SET_NEW") {
      if (!resetToken) {
        setMode("FORGOT_VERIFY");
        return setError("Verification expired. Please verify via Email OTP or Google Authenticator.");
      }
      if (newPin.length !== 6) return setError("Enter a new 6-digit Security PIN.");
      if (newPin !== confirmPin) return setError("Your new 6-digit PINs do not match.");
      setBusy(true);
      try {
        const res = await api.confirmSecurityPinReset({
          resetToken,
          newPin,
          unlockStandby: unlockStandbyOnReset,
        });
        onSuccess({
          action: "reset",
          hasPin: true,
          pinEnabled: true,
          unlocked: res.unlocked,
        });
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not reset Security PIN.");
      } finally {
        setBusy(false);
      }
    }
  };

  const titleMap: Record<SecurityPinModalMode, string> = {
    CREATE: "Create 6-Digit Security PIN",
    ACTIVATE: "Activate 6-Digit Security PIN",
    DEACTIVATE: "Deactivate 6-Digit Security PIN",
    CHANGE: "Change 6-Digit Security PIN",
    FORGOT_VERIFY: "Verify Identity to Reset PIN",
    RESET_SET_NEW: "Set New 6-Digit Security PIN",
  };

  const modal = (
    <div
      className="fixed inset-0 z-[110] bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-white rounded-none sm:rounded-[28px] border-0 sm:border border-slate-200 shadow-2xl h-[100dvh] sm:h-auto sm:max-h-[90dvh] overflow-y-auto p-6 sm:p-7 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold uppercase tracking-wider mb-1.5">
              🛡️ Bank-Grade PIN Protection
            </span>
            <h3 className="text-lg font-black text-slate-900 tracking-tight">
              {titleMap[mode]}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center text-xs font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
            ⚠️ {error}
          </div>
        )}
        {info && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
            ✓ {info}
          </div>
        )}

        {mode === "FORGOT_VERIFY" ? (
          <form onSubmit={handleVerifyChannel} className="space-y-4">
            <p className="text-xs text-slate-500 leading-relaxed">
              Choose a secondary verification channel to prove ownership before creating a new
              6-digit Security PIN.
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setChannel("EMAIL_OTP");
                  setVerifyCode("");
                  setError(null);
                }}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  channel === "EMAIL_OTP"
                    ? "border-[#0d5c3a] bg-emerald-50/70 ring-2 ring-emerald-500/20"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="text-sm mb-0.5">✉️</div>
                <div className="text-xs font-bold text-slate-900">Email OTP</div>
                <div className="text-[10px] text-slate-500 truncate">
                  {otpEmailMasked || "Registered email"}
                </div>
              </button>

              <button
                type="button"
                disabled={!totpEnabled}
                onClick={() => {
                  setChannel("GOOGLE_AUTH");
                  setVerifyCode("");
                  setError(null);
                }}
                className={`p-3 rounded-xl border text-left transition-all ${
                  !totpEnabled
                    ? "border-slate-200 bg-slate-50 opacity-50 cursor-not-allowed"
                    : channel === "GOOGLE_AUTH"
                      ? "border-[#0d5c3a] bg-emerald-50/70 ring-2 ring-emerald-500/20 cursor-pointer"
                      : "border-slate-200 hover:bg-slate-50 cursor-pointer"
                }`}
              >
                <div className="text-sm mb-0.5">🔐</div>
                <div className="text-xs font-bold text-slate-900">Google Auth</div>
                <div className="text-[10px] text-slate-500">
                  {totpEnabled ? "30s TOTP code" : "Not linked yet"}
                </div>
              </button>
            </div>

            {channel === "EMAIL_OTP" && (
              <button
                type="button"
                disabled={busy}
                onClick={handleRequestEmailOtp}
                className="w-full py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {busy
                  ? "Sending code..."
                  : otpSent
                    ? "Resend 6-Digit Email OTP"
                    : "Send 6-Digit Code to My Email"}
              </button>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                {channel === "GOOGLE_AUTH"
                  ? "Enter 6-Digit Google Authenticator Code"
                  : "Enter 6-Digit Email Verification Code"}
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={verifyCode}
                onChange={(e) => setVerifyCode(sanitize6(e.target.value))}
                placeholder="0 0 0 0 0 0"
                className="w-full text-center tracking-[0.55em] text-xl font-black px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>

            <button
              type="submit"
              disabled={busy || verifyCode.length !== 6}
              className="w-full py-3 rounded-2xl bg-[#0d5c3a] hover:bg-[#0b4b2f] disabled:opacity-50 text-white text-xs font-extrabold cursor-pointer"
            >
              {busy ? "Verifying..." : "Verify & Continue to New PIN →"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {(mode === "DEACTIVATE" || mode === "ACTIVATE" || mode === "CHANGE") && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-[11px] font-bold text-slate-700">
                    {mode === "ACTIVATE"
                      ? "Enter Your Existing 6-Digit PIN"
                      : "Current 6-Digit Security PIN"}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setInfo(null);
                      setMode("FORGOT_VERIFY");
                    }}
                    className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                  >
                    Forgot your PIN?
                  </button>
                </div>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={currentPin}
                  onChange={(e) => setCurrentPin(sanitize6(e.target.value))}
                  placeholder="• • • • • •"
                  className="w-full text-center tracking-[0.6em] text-xl font-black px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </div>
            )}

            {mode === "CREATE" && !resetToken && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                  Account Password (Required for First-Time Setup)
                </label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your login password"
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </div>
            )}

            {(mode === "CREATE" || mode === "CHANGE" || mode === "RESET_SET_NEW") && (
              <>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    {mode === "CREATE" ? "Create 6-Digit Security PIN" : "New 6-Digit Security PIN"}
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={newPin}
                    onChange={(e) => setNewPin(sanitize6(e.target.value))}
                    placeholder="• • • • • •"
                    className="w-full text-center tracking-[0.6em] text-xl font-black px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                    Confirm 6-Digit Security PIN
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={confirmPin}
                    onChange={(e) => setConfirmPin(sanitize6(e.target.value))}
                    placeholder="• • • • • •"
                    className="w-full text-center tracking-[0.6em] text-xl font-black px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={busy}
              className={`w-full py-3 rounded-2xl text-white text-xs font-extrabold cursor-pointer disabled:opacity-50 ${
                mode === "DEACTIVATE"
                  ? "bg-rose-600 hover:bg-rose-700"
                  : "bg-[#0d5c3a] hover:bg-[#0b4b2f]"
              }`}
            >
              {busy
                ? "Processing..."
                : mode === "CREATE"
                  ? "Create & Activate PIN"
                  : mode === "DEACTIVATE"
                    ? "Confirm & Deactivate PIN"
                    : mode === "ACTIVATE"
                      ? "Verify & Activate PIN"
                      : mode === "CHANGE"
                        ? "Update 6-Digit PIN"
                        : unlockStandbyOnReset
                          ? "Save New PIN & Unlock Dashboard →"
                          : "Save New 6-Digit PIN"}
            </button>
          </form>
        )}
      </div>
    </div>
  );

  if (typeof document === "undefined") return modal;
  return createPortal(modal, document.body);
}
