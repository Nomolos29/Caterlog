"use client";

import React, { useState } from "react";
import { createPortal } from "react-dom";
import { useDashboardBootstrap } from "@/hooks/use-dashboard-bootstrap";
import { usePayoutsAndBank } from "@/hooks/use-payouts-and-bank";
import { useTeamAndSecurity } from "@/hooks/use-team-and-security";
import type { VendorProfile, VendorState } from "@/lib/types";
import { GoogleAuthenticatorLinkingModal } from "./google-authenticator-modal";

interface TwoFactorSetupModalProps {
  isOpen: boolean;
  triggerReason: "FIRST_PRODUCT" | "FIRST_MIRROR";
  vendor: VendorProfile;
  onClose: () => void;
  onStateChange?: (state: VendorState) => void;
}

export function TwoFactorSetupModal({
  isOpen,
  triggerReason,
  vendor,
  onClose,
  onStateChange,
}: TwoFactorSetupModalProps) {
  const [selectedOption, setSelectedOption] = useState<
    "CHOOSER" | "PASSKEY_PIN" | "SMS_OTP"
  >("CHOOSER");
  const [showTotpModal, setShowTotpModal] = useState(false);

  // 6-Digit Security PIN state
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [savingPin, setSavingPin] = useState(false);

  // SMS / WhatsApp OTP state
  const [otpPhone, setOtpPhone] = useState(vendor.whatsappPhone || "+234");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpHint, setOtpHint] = useState<string | null>(null);
  const [verifyingOtp, setVerifyingOtp] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const { refreshState } = useDashboardBootstrap({
    onStateLoaded: (s) => onStateChange?.(s),
  });
  const { requestOtp } = usePayoutsAndBank({
    notifyOnError: false,
    onError: (err) => setErrorMsg(err.message),
  });
  const { setupTransactionPin, verifyOtp } = useTeamAndSecurity({
    notifyOnError: false,
    onError: (err) => setErrorMsg(err.message),
  });

  if (!isOpen || typeof document === "undefined") return null;

  if (showTotpModal) {
    return (
      <GoogleAuthenticatorLinkingModal
        email={vendor.email || `${vendor.slug}@caterlog.store`}
        businessName={vendor.businessName}
        purpose="SETTINGS"
        onClose={() => {
          setShowTotpModal(false);
          onClose();
        }}
        onVerified={() => {
          void refreshState();
          setShowTotpModal(false);
          onClose();
        }}
      />
    );
  }

  const handleSavePin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!/^\d{6}$/.test(pin)) {
      setErrorMsg("Please enter a valid 6-digit numeric PIN.");
      return;
    }
    if (pin !== confirmPin) {
      setErrorMsg("Your 6-digit PINs do not match.");
      return;
    }
    setSavingPin(true);
    try {
      const res = await setupTransactionPin({ pin });
      if (res) {
        if (res.state) onStateChange?.(res.state);
        setSuccessMsg("✓ 6-Digit Security PIN enabled and synced to PostgreSQL!");
        setTimeout(() => onClose(), 1400);
      }
    } finally {
      setSavingPin(false);
    }
  };

  const handleSendOtp = async () => {
    setErrorMsg(null);
    if (otpPhone.replace(/\D/g, "").length < 10) {
      setErrorMsg("Please enter a valid phone number.");
      return;
    }
    setVerifyingOtp(true);
    try {
      const res = await requestOtp(otpPhone.trim());
      if (res) {
        setOtpSent(true);
        if (res.devCode) {
          setOtpHint(`Verification code: ${res.devCode}`);
        }
      }
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!/^\d{6}$/.test(otpCode.trim())) {
      setErrorMsg("Please enter the 6-digit verification code.");
      return;
    }
    setVerifyingOtp(true);
    try {
      const res = await verifyOtp({
        phone: otpPhone.trim(),
        code: otpCode.trim(),
      });
      if (res) {
        if (res.state) onStateChange?.(res.state);
        setSuccessMsg("✓ Phone OTP 2-Step Verification enabled!");
        setTimeout(() => onClose(), 1400);
      }
    } finally {
      setVerifyingOtp(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[110] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden animate-backdrop-fade"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-none sm:rounded-[28px] max-w-md w-full h-[100dvh] sm:h-auto sm:max-h-[90dvh] overflow-y-auto p-6 sm:p-7 shadow-2xl border-0 sm:border border-slate-200 space-y-5 text-xs animate-popup-spring"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center text-xl shrink-0">
              🛡️
            </div>
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                {triggerReason === "FIRST_MIRROR"
                  ? "Inventory Mirrored · Secure Your Store"
                  : "First Product Live · Secure Your Store"}
              </span>
              <h2 className="text-base font-extrabold text-slate-900 mt-1">
                Set up 2-Step Verification
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center font-bold cursor-pointer shrink-0"
          >
            ✕
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium">
            ⚠️ {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
            {successMsg}
          </div>
        )}

        {selectedOption === "CHOOSER" && (
          <div className="space-y-3">
            <p className="text-xs text-slate-600 leading-relaxed">
              Protect your payouts, bank settings, and store access before your first customer orders arrive. Choose your preferred 2FA method:
            </p>

            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setSelectedOption("PASSKEY_PIN");
              }}
              className="w-full p-4 rounded-2xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 text-left flex items-center justify-between gap-3 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">🔢</span>
                <div>
                  <div className="font-bold text-slate-900">6-Digit Security PIN</div>
                  <div className="text-[11px] text-slate-500">
                    Fast 6-digit passkey required for payouts &amp; sensitive actions.
                  </div>
                </div>
              </div>
              <span className="text-emerald-700 font-bold">→</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setShowTotpModal(true);
              }}
              className="w-full p-4 rounded-2xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 text-left flex items-center justify-between gap-3 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">🔐</span>
                <div>
                  <div className="font-bold text-slate-900">Google Authenticator (TOTP)</div>
                  <div className="text-[11px] text-slate-500">
                    Scan QR code with Google Authenticator or Authy for offline 6-digit codes.
                  </div>
                </div>
              </div>
              <span className="text-emerald-700 font-bold">→</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setSelectedOption("SMS_OTP");
              }}
              className="w-full p-4 rounded-2xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 text-left flex items-center justify-between gap-3 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">📱</span>
                <div>
                  <div className="font-bold text-slate-900">SMS / WhatsApp 6-Digit OTP</div>
                  <div className="text-[11px] text-slate-500">
                    Receive a one-time 6-digit verification code on your phone.
                  </div>
                </div>
              </div>
              <span className="text-emerald-700 font-bold">→</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 text-center text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Remind me later
            </button>
          </div>
        )}

        {selectedOption === "PASSKEY_PIN" && (
          <form onSubmit={handleSavePin} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Create 6-Digit Security PIN
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                required
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="••••••"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white font-mono text-base tracking-[0.4em] text-center text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Confirm 6-Digit PIN
              </label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                required
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="••••••"
                className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white font-mono text-base tracking-[0.4em] text-center text-slate-900 focus:outline-none focus:border-emerald-600"
              />
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelectedOption("CHOOSER")}
                className="px-4 py-3 rounded-2xl border border-slate-200 text-slate-600 font-semibold cursor-pointer"
              >
                ← Back
              </button>
              <button
                type="submit"
                disabled={savingPin}
                className="flex-1 py-3 rounded-2xl bg-[#0d5c3a] hover:bg-[#0b4b2f] disabled:opacity-60 text-white font-bold cursor-pointer"
              >
                {savingPin ? "Saving PIN..." : "Enable 6-Digit PIN →"}
              </button>
            </div>
          </form>
        )}

        {selectedOption === "SMS_OTP" && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Phone Number for 6-Digit OTP
              </label>
              <div className="flex gap-2">
                <input
                  type="tel"
                  value={otpPhone}
                  onChange={(e) => setOtpPhone(e.target.value)}
                  placeholder="+234 803 000 0000"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 font-medium text-slate-900 focus:outline-none focus:border-emerald-600"
                />
                <button
                  type="button"
                  disabled={verifyingOtp}
                  onClick={handleSendOtp}
                  className="px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold hover:bg-emerald-100 cursor-pointer shrink-0"
                >
                  {otpSent ? "Resend" : "Send Code"}
                </button>
              </div>
            </div>

            {otpHint && (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-mono text-[11px]">
                {otpHint}
              </div>
            )}

            {otpSent && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Enter 6-Digit OTP Code
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="123456"
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white font-mono text-base tracking-[0.4em] text-center text-slate-900 focus:outline-none focus:border-emerald-600"
                />
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelectedOption("CHOOSER")}
                className="px-4 py-3 rounded-2xl border border-slate-200 text-slate-600 font-semibold cursor-pointer"
              >
                ← Back
              </button>
              <button
                type="submit"
                disabled={!otpSent || verifyingOtp}
                className="flex-1 py-3 rounded-2xl bg-[#0d5c3a] hover:bg-[#0b4b2f] disabled:opacity-60 text-white font-bold cursor-pointer"
              >
                {verifyingOtp ? "Verifying..." : "Verify & Enable OTP →"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
