"use client";

import React from "react";
import { buildStorefrontUrl } from "@/lib/api";
import { Button, CopyButton, ModalShell } from "../../utility";

export interface InstagramConnectModalProps {
  open: boolean;
  vendorSlug: string;
  instagramConnected: boolean;
  instagramHandle: string;
  onChangeHandle: (value: string) => void;
  onSave: (connected: boolean) => void;
  onClose: () => void;
}

export function InstagramConnectModal({
  open,
  vendorSlug,
  instagramConnected,
  instagramHandle,
  onChangeHandle,
  onSave,
  onClose,
}: InstagramConnectModalProps) {
  const attributionUrl = buildStorefrontUrl(vendorSlug, "src=ig_dm");

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="md"
      icon="📸"
      badge="Meta Graph API · Instagram Direct"
      title="Instagram Direct"
      footer={
        <div className="flex items-center justify-between w-full gap-2">
          {instagramConnected && (
            <Button
              variant="danger-outline"
              size="md"
              onClick={() => {
                onSave(false);
                onClose();
              }}
            >
              Disconnect
            </Button>
          )}
          <Button
            variant="solid"
            size="md"
            fullWidth
            className="bg-gradient-to-r from-purple-600 to-pink-600 hover:brightness-95"
            onClick={() => {
              onSave(true);
              onClose();
            }}
          >
            {instagramConnected
              ? "Save & Sync Instagram"
              : "Authenticate with Meta (Instagram)"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        <p className="text-gray-600 leading-relaxed">
          Authorize Caterlog via Meta Business Suite (`instagram_manage_messages`)
          to read Instagram DMs, Story replies, and send live inventory cards with
          Monnify Dynamic NUBAN checkout.
        </p>

        <div>
          <label className="block text-[11px] font-semibold text-gray-500 mb-1">
            Instagram Professional Handle
          </label>
          <input
            type="text"
            value={instagramHandle}
            onChange={(e) => onChangeHandle(e.target.value)}
            placeholder="@yourstore"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-pink-600"
          />
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-gray-800 text-[11px]">
              Smart Bio &amp; Story Attribution Link
            </span>
            <CopyButton value={attributionUrl} size="xs" />
          </div>
          <div className="font-mono text-[11px] text-pink-700 break-all">
            {attributionUrl}
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

export default InstagramConnectModal;
