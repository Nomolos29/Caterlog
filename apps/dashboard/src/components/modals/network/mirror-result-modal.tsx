"use client";

import React from "react";
import type { MirrorModalState } from "@/lib/network/network-helpers";
import { Button, ModalShell } from "../../utility";

export interface MirrorResultModalProps {
  modal: MirrorModalState | null;
  onClose: () => void;
  onConfirm: () => void;
}

export function MirrorResultModal({
  modal,
  onClose,
  onConfirm,
}: MirrorResultModalProps) {
  if (!modal) return null;

  const isSuccess = modal.type === "success";
  const isError = modal.type === "error";

  return (
    <ModalShell
      open={Boolean(modal)}
      onClose={onClose}
      size="md"
      icon={isSuccess ? "✓" : isError ? "✕" : "⚠️"}
      badge={
        isSuccess
          ? "Catalog Synced"
          : isError
            ? "Mirroring Error"
            : "Selection Required"
      }
      title={modal.title}
      footer={
        <>
          {isSuccess && (
            <Button variant="default" size="md" onClick={onClose}>
              Stay in Network
            </Button>
          )}
          <Button
            variant={isError ? "danger" : "solid"}
            size="md"
            onClick={onConfirm}
          >
            {isSuccess ? "Set Retail Price →" : "Got it"}
          </Button>
        </>
      }
    >
      <p className="text-xs text-gray-600 leading-relaxed">{modal.message}</p>
    </ModalShell>
  );
}

export default MirrorResultModal;
