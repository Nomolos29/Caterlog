"use client";

import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { SecurityPinModalMode } from "../modals/security-pin-modal";

const SecurityPinModal = dynamic(
  () => import("../modals/security-pin-modal").then((m) => ({ default: m.SecurityPinModal })),
  { ssr: false },
);
const GoogleAuthenticatorLinkingModal = dynamic(
  () => import("../modals/google-authenticator-modal").then((m) => ({ default: m.GoogleAuthenticatorLinkingModal })),
  { ssr: false },
);

type PinModalState = {
  isOpen: boolean;
  initialMode: SecurityPinModalMode;
  hasPin: boolean;
  totpEnabled: boolean;
  emailMasked?: string;
  unlockStandbyOnReset?: boolean;
  onSuccess?: (result: { action: string; hasPin: boolean; pinEnabled: boolean; unlocked?: boolean }) => void;
};

type GoogleAuthModalState = {
  isOpen: boolean;
  email?: string;
  businessName?: string;
  purpose?: "LOGIN" | "SIGNUP" | "SETTINGS";
  onVerified?: (result: { code: string; secret: string; authenticated?: boolean; vendor?: any }) => void;
  onClose?: () => void;
};

type SecurityModalsContextValue = {
  openPinModal: (opts: Omit<PinModalState, "isOpen">) => void;
  closePinModal: () => void;
  openGoogleAuthModal: (opts: Omit<GoogleAuthModalState, "isOpen">) => void;
  closeGoogleAuthModal: () => void;
};

const SecurityModalsContext = createContext<SecurityModalsContextValue | null>(null);

const initialPinState: PinModalState = {
  isOpen: false,
  initialMode: "CREATE",
  hasPin: false,
  totpEnabled: false,
};

const initialGoogleState: GoogleAuthModalState = {
  isOpen: false,
  purpose: "SETTINGS",
};

export function SecurityModalsProvider({ children }: { children: React.ReactNode }) {
  const [pinState, setPinState] = useState<PinModalState>(initialPinState);
  const [googleState, setGoogleState] = useState<GoogleAuthModalState>(initialGoogleState);

  const openPinModal = useCallback((opts: Omit<PinModalState, "isOpen">) => {
    setPinState({ ...opts, isOpen: true });
  }, []);
  const closePinModal = useCallback(() => {
    setPinState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const openGoogleAuthModal = useCallback((opts: Omit<GoogleAuthModalState, "isOpen">) => {
    setGoogleState({ ...opts, isOpen: true });
  }, []);
  const closeGoogleAuthModal = useCallback(() => {
    setGoogleState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const value = useMemo(
    () => ({ openPinModal, closePinModal, openGoogleAuthModal, closeGoogleAuthModal }),
    [openPinModal, closePinModal, openGoogleAuthModal, closeGoogleAuthModal],
  );

  return (
    <SecurityModalsContext.Provider value={value}>
      {children}

      {pinState.isOpen && (
        <SecurityPinModal
          isOpen={pinState.isOpen}
          initialMode={pinState.initialMode}
          hasPin={pinState.hasPin}
          totpEnabled={pinState.totpEnabled}
          emailMasked={pinState.emailMasked}
          unlockStandbyOnReset={pinState.unlockStandbyOnReset}
          onClose={closePinModal}
          onSuccess={(result) => {
            pinState.onSuccess?.(result);
            closePinModal();
          }}
        />
      )}

      {googleState.isOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/20 backdrop-blur-md flex items-center justify-center p-4 animate-backdrop-fade">
          <GoogleAuthenticatorLinkingModal
            email={googleState.email}
            businessName={googleState.businessName}
            purpose={googleState.purpose || "SETTINGS"}
            onClose={() => {
              googleState.onClose?.();
              closeGoogleAuthModal();
            }}
            onVerified={(result) => {
              googleState.onVerified?.(result);
              closeGoogleAuthModal();
            }}
          />
        </div>
      )}
    </SecurityModalsContext.Provider>
  );
}

export function useSecurityModals() {
  const ctx = useContext(SecurityModalsContext);
  if (!ctx) {
    throw new Error("useSecurityModals must be used within a SecurityModalsProvider");
  }
  return ctx;
}
