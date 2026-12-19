import type { KycSubmissionItem, VendorProfile } from "@/lib/types";

export type KycStepNumber = 1 | 2 | 3 | 4;

export interface SubmitKycInput {
  businessName: string;
  cacNumber?: string;
  tinNumber?: string;
  businessAddress?: string;
  businessCategory?: string;
  bankCode?: string;
  accountNumber?: string;
  resolvedAccountName?: string;
  whatsappPhone?: string;
  instagramHandle?: string;
}

export interface VerificationViewProps {
  onBack?: () => void;
  onComplete?: () => void;
  vendor?: VendorProfile;
  vendorName?: string;
  whatsappPhone?: string;
  kycSubmissions?: KycSubmissionItem[];
  onSubmitKyc?: (input: SubmitKycInput) => Promise<boolean>;
}

export interface KycStepMeta {
  num: KycStepNumber;
  title: string;
  desc: string;
}

export const KYC_STEPS: ReadonlyArray<KycStepMeta> = [
  { num: 1, title: "Business Information", desc: "CAC & Registered Entity" },
  { num: 2, title: "Bank Settlement", desc: "Monnify NUBAN Channel" },
  { num: 3, title: "Socials & Messaging", desc: "WhatsApp & Instagram" },
  { num: 4, title: "Review & Submit", desc: "Compliance Verification" },
];

export const KYC_BUSINESS_CATEGORIES: ReadonlyArray<string> = [
  "Kitchenware & Home Goods",
  "Electronics & Accessories",
  "Fashion & Apparel",
  "Food & Provisions",
];

export const KYC_SETTLEMENT_BANKS: ReadonlyArray<{
  code: string;
  name: string;
}> = [
  { code: "035", name: "Wema Bank" },
  { code: "058", name: "Guaranty Trust Bank (GTBank)" },
  { code: "057", name: "Zenith Bank" },
  { code: "044", name: "Access Bank" },
  { code: "011", name: "First Bank of Nigeria" },
];
