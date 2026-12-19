"use client";

import React, { useEffect, useRef, useState } from "react";
import { ApiError } from "@/lib/api";
import { useAuthSession } from "@/hooks/use-auth-session";
import { useTeamAndSecurity } from "@/hooks/use-team-and-security";
import { SecurityPinModal } from "./security-pin-modal";

interface StandbyLockOverlayProps {
  businessName: string;
  email: string;
  hasSecurityPin: boolean;
  standbyExpiresAt?: string | null;
  onUnlocked: () => void;
  onForceFullLogout: (reason?: string) => void;
}

function maskEmail(email: string): string {
  const [user, domain] = email.split("@");
  if (!user || !domain) return email;
  const visible = user.slice(0, 2);
  return `${visible}${"•".repeat(Math.max(3, user.length - 2))}@${domain}`;
}

export function StandbyLockOverlay({
  businessName,
  email,
  hasSecurityPin,
  standbyExpiresAt,
  onUnlocked,
  onForceFullLogout,
}: StandbyLockOverlayProps) {
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [accountPassword, setAccountPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [showForgotPinModal, setShowForgotPinModal] = useState(false);
  const [totpEnabled, setTotpEnabled] = useState(false);
  const [liveHasPin, setLiveHasPin] = useState(hasSecurityPin);
  const pinInputRef = useRef<HTMLInputElement>(null);

  const { unlockStandbyMutation } = useAuthSession({
    onError: (err) => {
      if (err instanceof ApiError && err.status === 401) {
        onForceFullLogout(
          err.message || "Session expired. Please sign in again.",
        );
        return;
      }
      setError(err.message || "Could not unlock standby session.");
      setPin("");
    },
  });
  const submitting = unlockStandbyMutation.loading;
  const { getSecurityPinStatus } = useTeamAndSecurity({
    notifyOnError: false,
  });

  useEffect(() => {
    setLiveHasPin(hasSecurityPin);
  }, [hasSecurityPin]);

  useEffect(() => {
    pinInputRef.current?.focus();
    void getSecurityPinStatus().then((st) => {
      if (!st) return;
      setTotpEnabled(Boolean(st.totpEnabled));
      setLiveHasPin(Boolean(st.hasPin));
    });
  }, [getSecurityPinStatus]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (standbyExpiresAt && now >= new Date(standbyExpiresAt).getTime()) {
        onForceFullLogout(
          "Your standby session limit expired. Please sign in again to protect your business."
        );
      }
    }, 10_000);
    return () => window.clearInterval(id);
  }, [standbyExpiresAt, onForceFullLogout]);

  const remainingStandbyLabel = (() => {
    if (!standbyExpiresAt) return "Full login required after 2h idle";
    const diffMs = new Date(standbyExpiresAt).getTime() - nowMs;
    if (diffMs <= 0) return "Expired — full login required";
    const totalMins = Math.max(1, Math.ceil(diffMs / 60_000));
    const hours = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    if (hours > 0) return `${hours}h ${mins}m left before full re-login`;
    return `${mins} min${mins === 1 ? "" : "s"} left before full re-login`;
  })();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanPin = pin.replace(/\D/g, "");
    if (cleanPin.length !== 6) {
      setError("Please enter your 6-digit security passcode.");
      return;
    }

    if (!liveHasPin) {
      if (!accountPassword) {
        setError("Enter your account password to create your 6-digit security passcode.");
        return;
      }
      if (confirmPin.replace(/\D/g, "") !== cleanPin) {
        setError("Your 6-digit passcodes do not match.");
        return;
      }
    }

    const res = await unlockStandbyMutation.run({
      pin: cleanPin,
      ...(liveHasPin ? {} : { password: accountPassword }),
    });
    if (res) {
      setPin("");
      setConfirmPin("");
      setAccountPassword("");
      onUnlocked();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/92 backdrop-blur-2xl flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-[28px] border border-slate-200/80 shadow-[0_32px_90px_-18px_rgba(0,0,0,0.5)] p-7 sm:p-8 space-y-6">
        <div className="text-center space-y-2.5">
          <div className="w-14 h-14 rounded-2xl bg-[#0d5c3a] text-white flex items-center justify-center text-2xl mx-auto shadow-lg shadow-emerald-900/25">
            🔒
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-bold">
            <span>🛡️ Standby Security Lock</span>
            <span>·</span>
            <span>{remainingStandbyLabel}</span>
          </div>
          <h2 className="text-xl font-black text-slate-900 tracking-tight">
            {liveHasPin
              ? "Enter Your 6-Digit Passcode"
              : "Set Your 6-Digit Security Passcode"}
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            <strong>{businessName}</strong> ({maskEmail(email)}) was locked due to inactivity to
            protect your orders, wallet, and payouts.
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!liveHasPin && (
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                Confirm Account Password (one-time setup)
              </label>
              <input
                type="password"
                autoComplete="current-password"
                required
                value={accountPassword}
                onChange={(e) => setAccountPassword(e.target.value)}
                placeholder="Enter your login password"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
              {liveHasPin ? "6-Digit Security Passcode" : "Create 6-Digit Security Passcode"}
            </label>
            <input
              ref={pinInputRef}
              type="password"
              inputMode="numeric"
              maxLength={6}
              autoComplete="one-time-code"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="• • • • • •"
              className="w-full text-center tracking-[0.65em] text-2xl font-black px-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
            />
          </div>

          {!liveHasPin && (
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                Confirm 6-Digit Passcode
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="• • • • • •"
                className="w-full text-center tracking-[0.65em] text-2xl font-black px-4 py-3.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/15 focus:border-emerald-600"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || pin.length !== 6}
            className="w-full py-3.5 rounded-2xl bg-[#0d5c3a] hover:bg-[#0b4b2f] disabled:opacity-50 text-white text-xs font-extrabold shadow-lg shadow-emerald-900/15 transition-all cursor-pointer"
          >
            {submitting
              ? "Verifying..."
              : liveHasPin
                ? "Unlock Dashboard"
                : "Activate 6-Digit Passcode & Unlock"}
          </button>

          {liveHasPin && (
            <button
              type="button"
              onClick={() => setShowForgotPinModal(true)}
              className="w-full py-2 text-xs font-bold text-emerald-700 hover:text-emerald-900 hover:underline cursor-pointer"
            >
              Forgot your 6-digit PIN? Reset via Email OTP or Google Authenticator
            </button>
          )}
        </form>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
          <span className="text-slate-400">5 failed attempts locks session</span>
          <button
            type="button"
            onClick={() =>
              onForceFullLogout("Signed out from standby lock. Please sign in with your password.")
            }
            className="font-bold text-rose-600 hover:underline cursor-pointer"
          >
            Sign out &amp; Full Login →
          </button>
        </div>
      </div>

      <SecurityPinModal
        isOpen={showForgotPinModal}
        initialMode="FORGOT_VERIFY"
        hasPin={hasSecurityPin}
        totpEnabled={totpEnabled}
        emailMasked={maskEmail(email)}
        unlockStandbyOnReset
        onClose={() => setShowForgotPinModal(false)}
        onSuccess={() => {
          setShowForgotPinModal(false);
          onUnlocked();
        }}
      />
    </div>
  );
}
