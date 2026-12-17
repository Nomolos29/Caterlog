"use client";

import React from "react";
import type { ResellerMirror } from "@/lib/types";
import { Button, ModalShell } from "@/components/utility";

interface MirrorDetailModalProps {
  mirror: ResellerMirror | null;
  onClose: () => void;
}

export function MirrorDetailModal({ mirror, onClose }: MirrorDetailModalProps) {
  if (!mirror) return null;

  return (
    <ModalShell
      open={Boolean(mirror)}
      onClose={onClose}
      badge="Connected Reseller"
      title={`Partner: ${mirror.supplierName || mirror.supplierSlug || mirror.supplierId}`}
      size="sm"
      footer={
        <Button variant="default" fullWidth size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="text-xs space-y-2.5 text-gray-700">
        <p>
          <strong>Status:</strong> {mirror.status}
        </p>
        <p>
          <strong>Last Synced:</strong>{" "}
          {mirror.lastSyncedAt
            ? new Date(mirror.lastSyncedAt).toLocaleDateString("en-NG", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })
            : "Synced"}
        </p>
        <p>
          <strong>Mirrored SKUs:</strong>{" "}
          {mirror.mirroredProductSkus.length > 0
            ? `${mirror.mirroredProductSkus.length} SKU(s) (${mirror.mirroredProductSkus.slice(0, 5).join(", ")}${mirror.mirroredProductSkus.length > 5 ? "…" : ""})`
            : "All eligible catalog items"}
        </p>
        <p>
          <strong>Default Markup:</strong> +
          {(mirror.defaultMarkupBps / 100).toFixed(1)}%
        </p>
        <p>
          <strong>Mirror ID:</strong>{" "}
          <span className="font-mono">{mirror.id}</span>
        </p>
      </div>
    </ModalShell>
  );
}

export default MirrorDetailModal;
