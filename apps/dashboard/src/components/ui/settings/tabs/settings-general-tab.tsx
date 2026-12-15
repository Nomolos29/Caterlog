"use client";

import React, { useEffect, useState } from "react";
import type { VendorProfile } from "@/lib/types";
import { Button } from "../../../utility";

export interface SettingsGeneralTabProps {
  vendor: VendorProfile;
  onUpdateSettings: (settings: {
    copilotMode?: "COPILOT" | "FULL_AUTO" | "MANUAL";
    copilotIdleSeconds?: number;
    reservationTtlMinutes?: number;
  }) => Promise<boolean>;
}

export function SettingsGeneralTab({
  vendor,
  onUpdateSettings,
}: SettingsGeneralTabProps) {
  const [copilotMode, setCopilotMode] = useState(vendor.copilotMode);
  const [idleSeconds, setIdleSeconds] = useState(vendor.copilotIdleSeconds);
  const [holdMinutes, setHoldMinutes] = useState(vendor.reservationTtlMinutes);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setCopilotMode(vendor.copilotMode);
    setIdleSeconds(vendor.copilotIdleSeconds);
    setHoldMinutes(vendor.reservationTtlMinutes);
  }, [
    vendor.copilotMode,
    vendor.copilotIdleSeconds,
    vendor.reservationTtlMinutes,
  ]);

  const handleSaveGeneral = async () => {
    setSavingSettings(true);
    try {
      await onUpdateSettings({
        copilotMode,
        copilotIdleSeconds: Number(idleSeconds),
        reservationTtlMinutes: Number(holdMinutes),
      });
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 sm:p-8 shadow-xs space-y-6">
      <div className="text-sm font-bold text-gray-900">
        WhatsApp Coexistence Mode
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <label className="p-4 border rounded-xl cursor-pointer hover:border-emerald-500 flex flex-col justify-between">
          <div>
            <input
              type="radio"
              name="copilotMode"
              value="COPILOT"
              checked={copilotMode === "COPILOT"}
              onChange={() => setCopilotMode("COPILOT")}
              className="text-emerald-600 mr-2"
            />
            <span className="font-bold text-sm text-gray-900">
              Smart Co-pilot
            </span>
            <p className="text-xs text-gray-500 mt-2">
              Automated assistant answers when vendor is idle; steps down
              immediately when human vendor replies.
            </p>
          </div>
        </label>

        <label className="p-4 border rounded-xl cursor-pointer hover:border-emerald-500 flex flex-col justify-between">
          <div>
            <input
              type="radio"
              name="copilotMode"
              value="MANUAL"
              checked={copilotMode === "MANUAL"}
              onChange={() => setCopilotMode("MANUAL")}
              className="text-emerald-600 mr-2"
            />
            <span className="font-bold text-sm text-gray-900">Manual Only</span>
            <p className="text-xs text-gray-500 mt-2">
              Co-pilot is completely disabled. Only human vendor answers
              customer WhatsApp inquiries.
            </p>
          </div>
        </label>

        <label className="p-4 border rounded-xl cursor-pointer hover:border-emerald-500 flex flex-col justify-between">
          <div>
            <input
              type="radio"
              name="copilotMode"
              value="FULL_AUTO"
              checked={copilotMode === "FULL_AUTO"}
              onChange={() => setCopilotMode("FULL_AUTO")}
              className="text-emerald-600 mr-2"
            />
            <span className="font-bold text-sm text-gray-900">Full Auto</span>
            <p className="text-xs text-gray-500 mt-2">
              Co-pilot always responds instantly without waiting for idle timeout
              period.
            </p>
          </div>
        </label>
      </div>

      <Button
        variant="solid"
        size="lg"
        loading={savingSettings}
        loadingText="Saving..."
        onClick={() => void handleSaveGeneral()}
      >
        Save Settings
      </Button>
    </div>
  );
}

export default SettingsGeneralTab;
