"use client";

import React from "react";
import { Button, ModalShell } from "../../utility";

export interface SessionDetailModalProps {
  session: { title: string; body: string } | null;
  onClose: () => void;
}

export function SessionDetailModal({ session, onClose }: SessionDetailModalProps) {
  return (
    <ModalShell
      open={Boolean(session)}
      onClose={onClose}
      size="md"
      badge="Co-Pilot Session Summary"
      title={session?.title ?? ""}
      footer={
        <Button variant="default" size="sm" fullWidth onClick={onClose}>
          Close
        </Button>
      }
    >
      <p className="text-xs text-gray-700 leading-relaxed bg-gray-50 p-4 rounded-xl">
        {session?.body}
      </p>
    </ModalShell>
  );
}

export default SessionDetailModal;
