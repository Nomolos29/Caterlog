"use client";

import { Button } from "@/components/utility";

export interface KycIdentityUploadStepProps {
  whatsappConnected: boolean;
  onToggleWhatsapp: () => void;
  whatsappPhone: string;
  instagramConnected: boolean;
  onToggleInstagram: () => void;
  instagramHandle: string;
  onBack: () => void;
  onNext: () => void;
}

export function KycIdentityUploadStep({
  whatsappConnected,
  onToggleWhatsapp,
  whatsappPhone,
  instagramConnected,
  onToggleInstagram,
  instagramHandle,
  onBack,
  onNext,
}: KycIdentityUploadStepProps) {
  return (
    <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-2xs space-y-6">
      <div className="border-b border-gray-100 pb-4">
        <h2 className="text-base font-bold text-gray-900">
          Step 3: Socials &amp; Messaging Connection
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Connect your official WhatsApp Business and Instagram accounts to
          allow Sales Co-Pilot automated coexistence.
        </p>
      </div>

      <div className="space-y-4">
        {/* WhatsApp Card */}
        <div className="border border-gray-200 rounded-2xl p-5 flex items-start justify-between gap-4 bg-gray-50/40">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-xl shrink-0">
              💬
            </div>
            <div>
              <div className="font-bold text-sm text-gray-900">
                WhatsApp Business Cloud API
              </div>
              <div className="text-xs text-gray-500 mt-0.5 font-mono">
                {whatsappPhone}
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold mt-1">
                ✓ Coexistence webhook listening active
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleWhatsapp}
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-lg border transition-all cursor-pointer ${
              whatsappConnected
                ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
            }`}
          >
            {whatsappConnected ? "Connected" : "Connect"}
          </button>
        </div>

        {/* Instagram Card */}
        <div className="border border-gray-200 rounded-2xl p-5 flex items-start justify-between gap-4 bg-gray-50/40">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold text-xl shrink-0">
              📸
            </div>
            <div>
              <div className="font-bold text-sm text-gray-900">
                Instagram Graph API
              </div>
              <div className="text-xs text-gray-500 mt-0.5">
                {instagramHandle}
              </div>
              <div className="text-[11px] text-purple-700 font-semibold mt-1">
                ✓ Meta Catalog token active (60 days)
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleInstagram}
            className={`text-xs font-semibold px-3.5 py-1.5 rounded-lg border transition-all cursor-pointer ${
              instagramConnected
                ? "bg-purple-50 text-purple-700 border-purple-300"
                : "bg-white text-gray-700 border-gray-300 hover:bg-gray-100"
            }`}
          >
            {instagramConnected ? "Connected" : "Connect"}
          </button>
        </div>
      </div>

      <div className="flex justify-between pt-4">
        <Button variant="default" size="md" onClick={onBack}>
          ← Back
        </Button>
        <Button variant="solid" size="md" onClick={onNext}>
          Next: Review &amp; Submit →
        </Button>
      </div>
    </div>
  );
}
