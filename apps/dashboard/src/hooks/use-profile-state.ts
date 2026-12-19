"use client";

import type React from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAsyncMutation } from "@/hooks/use-async";
import { notify } from "@/components/utility/feedback-provider";
import type {
  SubscriptionInfo,
  TrustTierInfo,
  VendorProfile,
} from "@/lib/types";
import {
  resolveActiveSubscription,
  resolveActiveTrustTier,
  type ProfileTabId,
  type UpdateProfileInput,
} from "@/lib/profile/profile-helpers";

interface UseProfileStateParams {
  vendor: VendorProfile;
  subscription?: SubscriptionInfo;
  trustTier?: TrustTierInfo;
  initialTab: ProfileTabId;
  onUpdateProfile?: (profile: UpdateProfileInput) => Promise<boolean>;
}

export function useProfileState({
  vendor,
  subscription,
  trustTier,
  initialTab,
  onUpdateProfile,
}: UseProfileStateParams) {
  const [activeTab, setActiveTab] = useState<ProfileTabId>(initialTab);
  const [businessName, setBusinessName] = useState(vendor.businessName || "");
  const [whatsappPhone, setWhatsappPhone] = useState(
    vendor.whatsappPhone || "",
  );
  const [instagramHandle, setInstagramHandle] = useState(
    vendor.instagramHandle || "",
  );
  const [baseState, setBaseState] = useState(vendor.baseState || "Lagos");
  const [baseCity, setBaseCity] = useState(vendor.baseCity || "Lagos");

  const onUpdateProfileRef = useRef(onUpdateProfile);
  onUpdateProfileRef.current = onUpdateProfile;

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    setBusinessName(vendor.businessName || "");
    setWhatsappPhone(vendor.whatsappPhone || "");
    setInstagramHandle(vendor.instagramHandle || "");
    setBaseState(vendor.baseState || "Lagos");
    setBaseCity(vendor.baseCity || "Lagos");
  }, [
    vendor.businessName,
    vendor.whatsappPhone,
    vendor.instagramHandle,
    vendor.baseState,
    vendor.baseCity,
  ]);

  const activeSub = useMemo(
    () => resolveActiveSubscription(vendor, subscription),
    [vendor, subscription],
  );

  const activeTier = useMemo(
    () => resolveActiveTrustTier(vendor, trustTier),
    [vendor, trustTier],
  );

  const saveProfileMutation = useAsyncMutation(
    async () => {
      if (!onUpdateProfileRef.current) return false;
      const ok = await onUpdateProfileRef.current({
        businessName: businessName.trim(),
        whatsappPhone: whatsappPhone.trim(),
        instagramHandle: instagramHandle.trim(),
        baseState: baseState.trim(),
        baseCity: baseCity.trim(),
      });
      if (ok) {
        notify.success("Store profile updated and synced to database.");
      }
      return ok;
    },
    {
      fallbackErrorMessage: "Could not save store profile. Please try again.",
    },
  );

  const handleSaveProfile = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      await saveProfileMutation.run();
    },
    [saveProfileMutation],
  );

  return {
    activeTab,
    setActiveTab,
    activeSub,
    activeTier,
    businessName,
    setBusinessName,
    whatsappPhone,
    setWhatsappPhone,
    instagramHandle,
    setInstagramHandle,
    baseState,
    setBaseState,
    baseCity,
    setBaseCity,
    saving: saveProfileMutation.loading,
    handleSaveProfile,
  };
}
