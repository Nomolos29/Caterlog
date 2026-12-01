"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { api } from "@/lib/api";

/**
 * Real scannable ISO/IEC 18004 QR Code for otpauth:// URI
 * compatible with Google Authenticator, Authy, 1Password, and Apple Passwords.
 */
function OtpAuthQrSvg({ uri, size = 148 }: { uri: string; size?: number }) {
  const qrSrc = `https://api.qrserver.com/v1/create-qr-code/?size=${size * 2}x${size * 2}&margin=6&data=${encodeURIComponent(uri)}`;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={qrSrc}
      width={size}
      height={size}
      alt="Google Authenticator Setup QR Code"
      className="rounded-2xl bg-white p-2 border border-slate-200 shadow-sm mx-auto block"
    />
  );
}

export interface GoogleAuthenticatorLinkingModalProps {
  email?: string;
  businessName?: string;
  purpose?: "LOGIN" | "SIGNUP" | "SETTINGS";
  onClose?: () => void;
  onVerified: (result: {
    code: string;
    secret: string;
    authenticated?: boolean;
    vendor?: any;
  }) => void;
}

export function GoogleAuthenticatorLinkingModal({
  email,
  businessName,
  purpose = "SIGNUP",
  onClose,
  onVerified,
}: GoogleAuthenticatorLinkingModalProps) {
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [secret, setSecret] = useState("");
  const [formattedSecret, setFormattedSecret] = useState("");
  const [otpauthUrl, setOtpauthUrl] = useState("");
  const [accountLabel, setAccountLabel] = useState(email || "owner@caterlog.store");
  const [liveHelperCode, setLiveHelperCode] = useState("");
  const [code, setCode] = useState("");
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(30 - (Math.floor(Date.now() / 1000) % 30));

  const fetchProvisioning = async (forceNew = false) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.setupGoogleAuthenticator({
        email,
        businessName,
        forceNew,
      });
      setSecret(res.secret);
      setFormattedSecret(res.formattedSecret);
      setOtpauthUrl(res.otpauthUrl);
      setAccountLabel(res.accountLabel);
      setLiveHelperCode(res.currentCode);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not initialize Google Authenticator setup."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchProvisioning(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 30-second RFC 6238 countdown timer that refreshes the live TOTP helper when the window rolls over
  useEffect(() => {
    const timer = setInterval(() => {
      const rem = 30 - (Math.floor(Date.now() / 1000) % 30);
      setSecondsLeft(rem);
      if (rem === 30 && secret) {
        void api
          .setupGoogleAuthenticator({ email, businessName, forceNew: false })
          .then((res) => setLiveHelperCode(res.currentCode))
          .catch(() => {});
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [secret, email, businessName]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = code.replace(/\D/g, "");
    if (clean.length !== 6) {
      setErrorMsg("Please enter the 6-digit code from Google Authenticator.");
      return;
    }

    setVerifying(true);
    setErrorMsg(null);
    try {
      const res = await api.verifyGoogleAuthenticator({
        code: clean,
        secret,
        email,
        purpose,
      });
      if (res.verified) {
        onVerified({
          code: clean,
          secret,
          authenticated: res.authenticated,
          vendor: res.vendor,
        });
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Invalid 6-digit Google Authenticator code. Please try again."
      );
    } finally {
      setVerifying(false);
    }
  };

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[115] bg-slate-900/40 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden animate-backdrop-fade"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[460px] h-[100dvh] sm:h-auto sm:max-h-[90dvh] overflow-y-auto bg-white rounded-none sm:rounded-[30px] border-0 sm:border border-slate-200/90 p-6 sm:p-8 shadow-[0_28px_80px_-12px_rgba(15,23,42,0.18)] space-y-5 animate-popup-spring text-xs"
      >
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
          <span>🔐</span>
          <span>Google Authenticator (TOTP)</span>
        </span>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center font-bold cursor-pointer"
          >
            ✕
          </button>
        )}
      </div>

      <div>
        <h2 className="text-lg font-bold text-slate-900">
          Link Google Authenticator App
        </h2>
        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
          Open <strong>Google Authenticator</strong> on your phone, tap <strong>+</strong>, and scan the QR code or paste your Base32 setup key below.
        </p>
      </div>

      {loading ? (
        <div className="py-10 text-center space-y-2 text-slate-400">
          <div className="w-7 h-7 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
          <div>Generating RFC 6238 TOTP Secret Key...</div>
        </div>
      ) : (
        <>
          {/* QR & Setup Key Card */}
          <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 space-y-3.5">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="shrink-0">
                <OtpAuthQrSvg uri={otpauthUrl || "otpauth://totp/Caterlog"} size={124} />
              </div>

              <div className="space-y-2 flex-1 min-w-0 text-center sm:text-left">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Account Label
                  </div>
                  <div className="font-semibold text-slate-800 truncate">{accountLabel}</div>
                </div>

                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Manual Setup Key (Base32)
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <code className="flex-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 font-mono font-bold text-[11px] text-emerald-800 tracking-wider select-all truncate">
                      {formattedSecret}
                    </code>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(secret);
                        setCopiedSecret(true);
                        setTimeout(() => setCopiedSecret(false), 2500);
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-[10px] font-bold text-slate-700 shrink-0 cursor-pointer"
                    >
                      {copiedSecret ? "✓ Copied" : "Copy Key"}
                    </button>
                  </div>
                </div>

                <div className="pt-0.5 flex items-center justify-center sm:justify-start gap-3">
                  <a
                    href={otpauthUrl}
                    className="text-[11px] font-bold text-emerald-700 hover:underline"
                  >
                    Open in Authenticator App ↗
                  </a>
                  <button
                    type="button"
                    onClick={() => void fetchProvisioning(true)}
                    className="text-[10px] font-semibold text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    Rotate Key
                  </button>
                </div>
              </div>
            </div>

            {/* Live 30s TOTP Sync Helper for Instant Simulation/Testing */}
            {liveHelperCode && (
              <div className="pt-2.5 border-t border-slate-200/70 flex items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-2 text-slate-600">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>
                    Live 30s TOTP Code ({secondsLeft}s left):{" "}
                    <strong className="font-mono text-slate-900 tracking-wider">
                      {liveHelperCode}
                    </strong>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCode(liveHelperCode)}
                  className="px-2.5 py-1 rounded-lg bg-emerald-100/80 hover:bg-emerald-200/70 text-emerald-900 font-bold text-[10px] cursor-pointer"
                >
                  Auto-Fill {liveHelperCode}
                </button>
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 font-medium text-center">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleVerify} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 text-center mb-1.5">
                ENTER 6-DIGIT GOOGLE AUTHENTICATOR CODE
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoFocus
                required
                maxLength={6}
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="••••••"
                className="w-full px-4 py-3.5 text-center text-2xl font-mono font-bold tracking-[0.5em] border border-slate-200 rounded-2xl bg-slate-50 focus:bg-white focus:outline-none focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-600 text-slate-900"
              />
            </div>

            <button
              type="submit"
              disabled={verifying || code.length !== 6}
              className="w-full py-3.5 rounded-2xl bg-[#0d5c3a] hover:bg-[#0b4b2f] text-white font-bold shadow-lg shadow-emerald-900/15 cursor-pointer disabled:opacity-50"
            >
              {verifying
                ? "Verifying TOTP Code..."
                : "Verify Google Authenticator & Continue →"}
            </button>
          </form>
        </>
      )}
      </div>
    </div>,
    document.body
  );
}
