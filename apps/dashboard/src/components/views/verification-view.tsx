"use client";

import dynamic from "next/dynamic";
import { StatusBadge } from "@/components/utility";
import { KycStepIndicator } from "@/components/ui/verification/kyc-step-indicator";
import { useVerificationState } from "@/hooks/use-verification-state";
import type { VerificationViewProps } from "@/lib/verification/verification-helpers";

const StepSkeleton = () => (
  <div className="h-72 rounded-3xl border border-gray-100 bg-white animate-pulse" />
);

const KycBusinessDetailsStep = dynamic(
  () =>
    import("@/components/ui/verification/kyc-business-details-step").then(
      (m) => m.KycBusinessDetailsStep,
    ),
  { ssr: false, loading: StepSkeleton },
);

const KycBankVerificationStep = dynamic(
  () =>
    import("@/components/ui/verification/kyc-bank-verification-step").then(
      (m) => m.KycBankVerificationStep,
    ),
  { ssr: false, loading: StepSkeleton },
);

const KycIdentityUploadStep = dynamic(
  () =>
    import("@/components/ui/verification/kyc-identity-upload-step").then(
      (m) => m.KycIdentityUploadStep,
    ),
  { ssr: false, loading: StepSkeleton },
);

const KycReviewStatusStep = dynamic(
  () =>
    import("@/components/ui/verification/kyc-review-status-step").then(
      (m) => m.KycReviewStatusStep,
    ),
  { ssr: false, loading: StepSkeleton },
);

export function VerificationView({
  onBack,
  onComplete,
  vendor,
  vendorName,
  whatsappPhone: initialWhatsappPhone,
  kycSubmissions,
  onSubmitKyc,
}: VerificationViewProps) {
  const kyc = useVerificationState({
    vendor,
    vendorName,
    initialWhatsappPhone,
    kycSubmissions,
    onSubmitKyc,
  });

  if (kyc.submitted) {
    return (
      <KycReviewStatusStep
        submitted
        businessName={kyc.businessName}
        cacNumber={kyc.cacNumber}
        businessCategory={kyc.businessCategory}
        businessAddress={kyc.businessAddress}
        accountNumber={kyc.accountNumber}
        resolvedAccountName={kyc.resolvedAccountName}
        whatsappPhone={kyc.whatsappPhone}
        instagramHandle={kyc.instagramHandle}
        submitting={kyc.submitting}
        onBack={() => kyc.setCurrentStep(3)}
        onSubmit={kyc.handleSubmitVerification}
        onReturnToDashboard={onBack || onComplete}
      />
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8 pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                className="text-xs font-semibold text-gray-500 hover:text-gray-900 flex items-center gap-1 cursor-pointer"
              >
                ← Back
              </button>
            )}
            <StatusBadge label="KYC & Compliance" tone="emerald" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-gray-900">
            Business Verification
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
            Complete verification to enable automatic NUBAN escrow payouts and
            verified merchant status on WhatsApp.
          </p>
        </div>
      </div>

      {/* Step Indicator Progress Bar */}
      <KycStepIndicator
        currentStep={kyc.currentStep}
        onSelectStep={kyc.setCurrentStep}
      />

      {/* Step 1: Business Details */}
      {kyc.currentStep === 1 && (
        <KycBusinessDetailsStep
          businessName={kyc.businessName}
          onBusinessNameChange={kyc.setBusinessName}
          cacNumber={kyc.cacNumber}
          onCacNumberChange={kyc.setCacNumber}
          tinNumber={kyc.tinNumber}
          onTinNumberChange={kyc.setTinNumber}
          businessCategory={kyc.businessCategory}
          onBusinessCategoryChange={kyc.setBusinessCategory}
          businessAddress={kyc.businessAddress}
          onBusinessAddressChange={kyc.setBusinessAddress}
          onNext={() => kyc.setCurrentStep(2)}
        />
      )}

      {/* Step 2: Settlement Account */}
      {kyc.currentStep === 2 && (
        <KycBankVerificationStep
          bankCode={kyc.bankCode}
          onBankCodeChange={kyc.setBankCode}
          accountNumber={kyc.accountNumber}
          onAccountNumberChange={kyc.handleResolveNuban}
          resolvingAccount={kyc.resolvingAccount}
          resolvedAccountName={kyc.resolvedAccountName}
          onBack={() => kyc.setCurrentStep(1)}
          onNext={() => kyc.setCurrentStep(3)}
        />
      )}

      {/* Step 3: Socials & Channels */}
      {kyc.currentStep === 3 && (
        <KycIdentityUploadStep
          whatsappConnected={kyc.whatsappConnected}
          onToggleWhatsapp={() => kyc.setWhatsappConnected((prev) => !prev)}
          whatsappPhone={kyc.whatsappPhone}
          instagramConnected={kyc.instagramConnected}
          onToggleInstagram={() => kyc.setInstagramConnected((prev) => !prev)}
          instagramHandle={kyc.instagramHandle}
          onBack={() => kyc.setCurrentStep(2)}
          onNext={() => kyc.setCurrentStep(4)}
        />
      )}

      {/* Step 4: Review & Submit */}
      {kyc.currentStep === 4 && (
        <KycReviewStatusStep
          submitted={false}
          businessName={kyc.businessName}
          cacNumber={kyc.cacNumber}
          businessCategory={kyc.businessCategory}
          businessAddress={kyc.businessAddress}
          accountNumber={kyc.accountNumber}
          resolvedAccountName={kyc.resolvedAccountName}
          whatsappPhone={kyc.whatsappPhone}
          instagramHandle={kyc.instagramHandle}
          submitting={kyc.submitting}
          onBack={() => kyc.setCurrentStep(3)}
          onSubmit={kyc.handleSubmitVerification}
          onReturnToDashboard={onBack || onComplete}
        />
      )}
    </div>
  );
}
