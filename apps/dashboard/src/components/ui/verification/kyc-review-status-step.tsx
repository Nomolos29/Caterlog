"use client";

import { Button, StatusBadge } from "@/components/utility";

export interface KycReviewStatusStepProps {
  submitted: boolean;
  businessName: string;
  cacNumber: string;
  businessCategory: string;
  businessAddress: string;
  accountNumber: string;
  resolvedAccountName: string;
  whatsappPhone: string;
  instagramHandle: string;
  submitting: boolean;
  onBack: () => void;
  onSubmit: () => Promise<void>;
  onReturnToDashboard?: () => void;
}

export function KycReviewStatusStep({
  submitted,
  businessName,
  cacNumber,
  businessCategory,
  businessAddress,
  accountNumber,
  resolvedAccountName,
  whatsappPhone,
  instagramHandle,
  submitting,
  onBack,
  onSubmit,
  onReturnToDashboard,
}: KycReviewStatusStepProps) {
  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto py-12 px-4 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center font-black text-3xl mx-auto shadow-sm">
          ✓
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-bold tracking-tight text-gray-900">
            Verification Submitted!
          </h2>
          <p className="text-sm text-gray-500 max-w-md mx-auto">
            Your CAC credentials and Monnify settlement NUBAN have been
            submitted to Caterlog Compliance. You will receive an automated
            WhatsApp confirmation within 2-4 hours.
          </p>
        </div>
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-2xs max-w-md mx-auto text-left space-y-2 text-xs">
          <div className="flex justify-between py-1 border-b border-gray-100">
            <span className="text-gray-500">Business Name</span>
            <span className="font-semibold text-gray-900">{businessName}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-gray-100">
            <span className="text-gray-500">CAC Number</span>
            <span className="font-mono font-semibold text-gray-900">
              {cacNumber}
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-gray-100">
            <span className="text-gray-500">Settlement NUBAN</span>
            <span className="font-mono font-semibold text-emerald-700">
              {accountNumber} · Wema Bank
            </span>
          </div>
          <div className="flex justify-between py-1 items-center">
            <span className="text-gray-500">Status</span>
            <StatusBadge label="Pending Approval" tone="warning" />
          </div>
        </div>
        <div className="pt-4 flex justify-center gap-3">
          <Button variant="solid" size="md" onClick={onReturnToDashboard}>
            Return to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-gray-100 p-6 sm:p-8 shadow-2xs space-y-6">
      <div className="border-b border-gray-100 pb-4">
        <h2 className="text-base font-bold text-gray-900">
          Step 4: Document Review &amp; Final Submission
        </h2>
        <p className="text-xs text-gray-500 mt-0.5">
          Review all compliance parameters before sending to Caterlog
          Verification.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
        {/* Entity Summary */}
        <div className="bg-gray-50 rounded-2xl p-5 space-y-3 border border-gray-100">
          <div className="text-xs font-bold text-gray-900">
            Business Summary
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="text-gray-500">Business:</span>
              <span className="font-semibold text-gray-900">
                {businessName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">CAC Number:</span>
              <span className="font-mono font-semibold text-gray-900">
                {cacNumber}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Category:</span>
              <span className="text-gray-900">{businessCategory}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Address:</span>
              <span className="text-gray-900 text-right truncate max-w-[180px]">
                {businessAddress}
              </span>
            </div>
          </div>
        </div>

        {/* Payout Channel Summary */}
        <div className="bg-gray-50 rounded-2xl p-5 space-y-3 border border-gray-100">
          <div className="text-xs font-bold text-gray-900">
            Payout &amp; Channels
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <span className="text-gray-500">NUBAN:</span>
              <span className="font-mono font-semibold text-emerald-800">
                {accountNumber} (Wema Bank)
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Account Name:</span>
              <span className="font-semibold text-gray-900">
                {resolvedAccountName}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">WhatsApp:</span>
              <span className="font-semibold text-emerald-700">
                Connected ({whatsappPhone})
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Instagram:</span>
              <span className="font-semibold text-purple-700">
                Connected ({instagramHandle})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Document Uploads */}
      <div className="space-y-3">
        <div className="text-xs font-bold text-gray-900">
          Verification Documents
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="border border-dashed border-emerald-300 bg-emerald-50/30 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="font-bold text-xs text-gray-900">
                CAC Certificate of Incorporation
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5">
                cac-certificate-nia-stores.pdf (1.4 MB)
              </div>
            </div>
            <span className="text-emerald-600 font-bold text-xs">
              ✓ Uploaded
            </span>
          </div>

          <div className="border border-dashed border-emerald-300 bg-emerald-50/30 rounded-2xl p-4 flex items-center justify-between">
            <div>
              <div className="font-bold text-xs text-gray-900">
                Director Government ID (NIN / Passport)
              </div>
              <div className="text-[11px] text-emerald-700 mt-0.5">
                director-national-id.pdf (890 KB)
              </div>
            </div>
            <span className="text-emerald-600 font-bold text-xs">
              ✓ Uploaded
            </span>
          </div>
        </div>
      </div>

      {/* Compliance Agreement */}
      <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-4 text-xs text-amber-900 leading-relaxed flex items-start gap-2.5">
        <span className="text-base leading-none">⚖️</span>
        <div>
          By clicking <strong>Submit for Verification</strong>, you certify that
          all information provided is accurate and complies with Nigerian NDPR,
          CBN, and CAC regulations for merchant commerce settlement.
        </div>
      </div>

      <div className="flex justify-between pt-4">
        <Button variant="default" size="md" onClick={onBack}>
          ← Back
        </Button>
        <Button
          variant="solid"
          size="md"
          loading={submitting}
          loadingText="Submitting Verification..."
          onClick={() => void onSubmit()}
        >
          Submit for Verification
        </Button>
      </div>
    </div>
  );
}
