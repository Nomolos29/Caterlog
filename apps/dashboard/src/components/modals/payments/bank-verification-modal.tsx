"use client";

import React from "react";
import type { SettlementSplitRuleItem, VendorProfile } from "@/lib/types";
import { Button, ModalShell } from "@/components/utility";

interface BankVerificationModalProps {
  isOpen: boolean;
  onClose: () => void;
  vendor?: VendorProfile;
  settlementSplitRules: SettlementSplitRuleItem[];
}

export function BankVerificationModal({
  isOpen,
  onClose,
  vendor,
  settlementSplitRules,
}: BankVerificationModalProps) {
  return (
    <ModalShell
      open={isOpen}
      onClose={onClose}
      badge="Settlement Verification"
      title={`${settlementSplitRules[0]?.name || vendor?.businessName || "Store"} · Verification`}
      size="sm"
      footer={
        <Button variant="default" fullWidth size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="text-xs space-y-2.5 text-gray-700">
        <p>
          <strong>Verified Legal Name:</strong>{" "}
          {vendor?.verifiedLegalName || vendor?.businessName || "Pending KYC"}
        </p>
        <p>
          <strong>Settlement Bank:</strong> {vendor?.bankName || "Not linked"}{" "}
          {vendor?.bankAccountNumber
            ? `(•••• ${vendor.bankAccountNumber.slice(-4)})`
            : ""}
        </p>
        <p>
          <strong>Monnify Subaccount:</strong>{" "}
          <span className="font-mono">
            {settlementSplitRules[0]?.supplierSubAccountCode ||
              vendor?.monnifySubAccountCode ||
              "Not provisioned"}
          </span>
        </p>
        <p>
          <strong>Split Routing:</strong>{" "}
          {settlementSplitRules.length > 0
            ? `${settlementSplitRules.length} active split rule(s)`
            : "Standard direct settlement"}
        </p>
      </div>
    </ModalShell>
  );
}

export default BankVerificationModal;
