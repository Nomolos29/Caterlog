"use client";

import React from "react";
import { Button, ModalShell } from "../../utility";

export interface UpdateDebitCardModalProps {
  open: boolean;
  onClose: () => void;
  cardNumber: string;
  onChangeCardNumber: (value: string) => void;
  cardExpiry: string;
  onChangeCardExpiry: (value: string) => void;
  cardCvv: string;
  onChangeCardCvv: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
}

export function UpdateDebitCardModal({
  open,
  onClose,
  cardNumber,
  onChangeCardNumber,
  cardExpiry,
  onChangeCardExpiry,
  cardCvv,
  onChangeCardCvv,
  onSubmit,
}: UpdateDebitCardModalProps) {
  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="sm"
      badge="Billing & Payment Method"
      title="Update Debit Card"
      footer={
        <>
          <Button variant="default" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="update-debit-card-form"
            variant="solid"
            size="md"
          >
            Save Card
          </Button>
        </>
      }
    >
      <form id="update-debit-card-form" onSubmit={onSubmit} className="space-y-3 text-xs">
        <div>
          <label className="block text-[11px] font-semibold text-gray-600 mb-1">
            Card Number
          </label>
          <input
            type="text"
            required
            value={cardNumber}
            onChange={(e) => onChangeCardNumber(e.target.value)}
            className="w-full px-3 py-2 border border-gray-200 rounded-lg font-mono focus:outline-none focus:border-emerald-600"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
              Expiry Date
            </label>
            <input
              type="text"
              required
              value={cardExpiry}
              onChange={(e) => onChangeCardExpiry(e.target.value)}
              placeholder="MM/YY"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg font-mono focus:outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-gray-600 mb-1">
              CVV
            </label>
            <input
              type="password"
              required
              maxLength={4}
              value={cardCvv}
              onChange={(e) => onChangeCardCvv(e.target.value)}
              className="w-full px-3 py-2 border border-gray-200 rounded-lg font-mono focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        <p className="text-[10px] text-gray-500 pt-1">
          A temporary ₦50 auth charge will be made and instantly refunded to
          verify your card token.
        </p>
      </form>
    </ModalShell>
  );
}

export default UpdateDebitCardModal;
