"use client";

import React, { useEffect, useState } from "react";
import { Button, ModalShell } from "../../utility";
import type { FeatureConfirmModalState } from "../../ui/settings/types";

export interface FeatureFlagConfirmModalProps {
  modal: FeatureConfirmModalState | null;
  saving?: boolean;
  error?: string | null;
  onClose: () => void;
  onConfirm: (
    key: FeatureConfirmModalState["key"],
    nextValue: boolean,
    securityPin?: string,
  ) => void | Promise<void>;
}

export function FeatureFlagConfirmModal({
  modal,
  saving = false,
  error = null,
  onClose,
  onConfirm,
}: FeatureFlagConfirmModalProps) {
  const [passkeyInput, setPasskeyInput] = useState("");

  useEffect(() => {
    setPasskeyInput("");
  }, [modal?.key, modal?.nextValue]);

  useEffect(() => {
    if (error) {
      setPasskeyInput("");
    }
  }, [error]);

  const handleClose = () => {
    setPasskeyInput("");
    onClose();
  };

  if (!modal) return null;

  return (
    <ModalShell
      open={Boolean(modal)}
      onClose={handleClose}
      size="md"
      icon={modal.nextValue ? "⚡" : "⚠️"}
      badge="Action Confirmation · Database Sync Guard"
      title={modal.title}
      footer={
        <>
          <Button
            variant="default"
            size="sm"
            onClick={handleClose}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            variant={modal.nextValue ? "solid" : "danger"}
            size="sm"
            loading={saving}
            disabled={
              Boolean(modal.requiresPasskey) && passkeyInput.length !== 6
            }
            onClick={() =>
              void onConfirm(
                modal.key,
                modal.nextValue,
                modal.requiresPasskey ? passkeyInput : undefined,
              )
            }
          >
            Confirm &amp; Sync to DB
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-amber-950 space-y-1">
          <div className="font-bold text-[11px] uppercase tracking-wider text-amber-800">
            Live Store Impact
          </div>
          <p className="text-xs leading-relaxed">{modal.impact}</p>
        </div>

        {modal.requiresPasskey && (
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-600 mb-1.5">
              ENTER 6-DIGIT SECURITY PASSKEY TO CONFIRM
            </label>
            <input
              type="password"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={passkeyInput}
              onChange={(e) =>
                setPasskeyInput(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="••••••"
              className="w-full px-3.5 py-2.5 text-center font-mono font-bold text-base tracking-[0.4em] border border-gray-300 rounded-xl bg-gray-50"
            />
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
            {error}
          </div>
        )}
      </div>
    </ModalShell>
  );
}

export default FeatureFlagConfirmModal;
