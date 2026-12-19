"use client";

import React from "react";
import { buildStorefrontUrl } from "@/lib/api";
import { Button, CopyButton, ModalShell } from "../../utility";

export interface FacebookConnectModalProps {
  open: boolean;
  vendorSlug: string;
  facebookConnected: boolean;
  facebookPageName: string;
  onChangePageName: (value: string) => void;
  onSave: (connected: boolean) => void;
  onClose: () => void;
}

export function FacebookConnectModal({
  open,
  vendorSlug,
  facebookConnected,
  facebookPageName,
  onChangePageName,
  onSave,
  onClose,
}: FacebookConnectModalProps) {
  const attributionUrl = buildStorefrontUrl(vendorSlug, "src=fb_msg");

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="md"
      icon="🔵"
      badge="Meta Graph API · Facebook Page"
      title="Facebook Messenger"
      footer={
        <div className="flex items-center justify-between w-full gap-2">
          {facebookConnected && (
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
            className="bg-blue-600 hover:bg-blue-700"
            onClick={() => {
              onSave(true);
              onClose();
            }}
          >
            {facebookConnected
              ? "Save & Sync Facebook Page"
              : "Authorize Facebook Business Page"}
          </Button>
        </div>
      }
    >
      <div className="space-y-4 text-xs">
        <p className="text-gray-600 leading-relaxed">
          Connect your Facebook Business Page (`pages_messaging`) so
          Click-to-Messenger Ads and Facebook Page DMs flow into Caterlog&apos;s
          unified co-pilot and analytics.
        </p>

        <div>
          <label className="block text-[11px] font-semibold text-gray-500 mb-1">
            Facebook Business Page Name
          </label>
          <input
            type="text"
            value={facebookPageName}
            onChange={(e) => onChangePageName(e.target.value)}
            placeholder="Your Official Store Page"
            className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:border-blue-600"
          />
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-gray-800 text-[11px]">
              Click-to-Messenger &amp; Ad Attribution Link
            </span>
            <CopyButton value={attributionUrl} size="xs" />
          </div>
          <div className="font-mono text-[11px] text-blue-700 break-all">
            {attributionUrl}
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

export default FacebookConnectModal;
