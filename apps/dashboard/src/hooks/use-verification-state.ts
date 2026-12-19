"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAsyncMutation } from "@/hooks/use-async";
import type { KycSubmissionItem, VendorProfile } from "@/lib/types";
import type {
  KycStepNumber,
  SubmitKycInput,
} from "@/lib/verification/verification-helpers";

interface UseVerificationStateParams {
  vendor?: VendorProfile;
  vendorName?: string;
  initialWhatsappPhone?: string;
  kycSubmissions?: KycSubmissionItem[];
  onSubmitKyc?: (input: SubmitKycInput) => Promise<boolean>;
}

export function useVerificationState({
  vendor,
  vendorName,
  initialWhatsappPhone,
  kycSubmissions,
  onSubmitKyc,
}: UseVerificationStateParams) {
  const latestKyc = kycSubmissions?.[0];
  const [currentStep, setCurrentStep] = useState<KycStepNumber>(1);

  // Step 1: Business Info
  const [businessName, setBusinessName] = useState(
    latestKyc?.businessName || vendor?.businessName || vendorName || "My Store",
  );
  const [cacNumber, setCacNumber] = useState(
    latestKyc?.cacNumber || vendor?.cacNumber || "RC-1849204",
  );
  const [tinNumber, setTinNumber] = useState(
    latestKyc?.tinNumber || vendor?.tinNumber || "24910293-0001",
  );
  const [businessAddress, setBusinessAddress] = useState(
    latestKyc?.businessAddress ||
      "Block 4, Plot 12, Admiralty Way, Lekki Phase 1, Lagos",
  );
  const [businessCategory, setBusinessCategory] = useState(
    latestKyc?.businessCategory || "Kitchenware & Home Goods",
  );

  // Step 2: Settlement Account
  const [bankCode, setBankCode] = useState(latestKyc?.bankCode || "035");
  const [accountNumber, setAccountNumber] = useState(
    latestKyc?.accountNumber || vendor?.bankAccountNumber || "7821948301",
  );
  const [resolvingAccount, setResolvingAccount] = useState(false);
  const [resolvedAccountName, setResolvedAccountName] = useState(
    latestKyc?.resolvedAccountName || "NIA STORES & GOODS LTD",
  );

  // Step 3: Socials & Channels
  const [whatsappConnected, setWhatsappConnected] = useState(true);
  const [whatsappPhone, setWhatsappPhone] = useState(
    latestKyc?.whatsappPhone ||
      vendor?.whatsappPhone ||
      initialWhatsappPhone ||
      "+2348031234567",
  );
  const [instagramConnected, setInstagramConnected] = useState(true);
  const [instagramHandle, setInstagramHandle] = useState(
    latestKyc?.instagramHandle || vendor?.instagramHandle || "@niastores.ng",
  );

  // Step 4: Submission state
  const [submitted, setSubmitted] = useState(false);

  const nubanTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSubmitKycRef = useRef(onSubmitKyc);
  onSubmitKycRef.current = onSubmitKyc;

  useEffect(() => {
    if (vendorName) setBusinessName(vendorName);
  }, [vendorName]);

  useEffect(() => {
    if (initialWhatsappPhone) setWhatsappPhone(initialWhatsappPhone);
  }, [initialWhatsappPhone]);

  useEffect(() => {
    return () => {
      if (nubanTimerRef.current) clearTimeout(nubanTimerRef.current);
    };
  }, []);

  const handleResolveNuban = useCallback((num: string) => {
    setAccountNumber(num);
    if (nubanTimerRef.current) clearTimeout(nubanTimerRef.current);
    if (num.length === 10) {
      setResolvingAccount(true);
      nubanTimerRef.current = setTimeout(() => {
        setResolvingAccount(false);
        setResolvedAccountName("NIA STORES & GOODS LTD (MATCHED)");
      }, 500);
    }
  }, []);

  const submitKycMutation = useAsyncMutation(
    async () => {
      if (onSubmitKycRef.current) {
        await onSubmitKycRef.current({
          businessName,
          cacNumber,
          tinNumber,
          businessAddress,
          businessCategory,
          bankCode,
          accountNumber,
          resolvedAccountName,
          whatsappPhone,
          instagramHandle,
        });
      }
      setSubmitted(true);
      return true;
    },
    {
      fallbackErrorMessage:
        "Could not submit verification. Please try again.",
    },
  );

  const handleSubmitVerification = useCallback(async () => {
    await submitKycMutation.run();
  }, [submitKycMutation]);

  return {
    currentStep,
    setCurrentStep,
    businessName,
    setBusinessName,
    cacNumber,
    setCacNumber,
    tinNumber,
    setTinNumber,
    businessAddress,
    setBusinessAddress,
    businessCategory,
    setBusinessCategory,
    bankCode,
    setBankCode,
    accountNumber,
    handleResolveNuban,
    resolvingAccount,
    resolvedAccountName,
    whatsappConnected,
    setWhatsappConnected,
    whatsappPhone,
    instagramConnected,
    setInstagramConnected,
    instagramHandle,
    submitting: submitKycMutation.loading,
    submitted,
    handleSubmitVerification,
  };
}
