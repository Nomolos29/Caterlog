"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAsyncMutation } from "@/hooks/use-async";
import { notify } from "@/components/utility/feedback-provider";
import type { PaymentLinkItem, ProductItem } from "@/lib/types";
import {
  buildPreviewCheckoutUrl,
  buildWhatsAppShareUrl,
  type CheckoutPreviewStep,
  type CreatePaymentLinkInput,
} from "@/lib/payment-links/payment-links-helpers";

interface UsePaymentLinksStateParams {
  products: ProductItem[];
  vendorName: string;
  initialCustomerName: string;
  onCreatePaymentLink?: (
    input: CreatePaymentLinkInput,
  ) => Promise<PaymentLinkItem | null>;
  onDeletePaymentLink?: (slug: string) => Promise<void>;
}

export function usePaymentLinksState({
  products,
  vendorName,
  initialCustomerName,
  onCreatePaymentLink,
  onDeletePaymentLink,
}: UsePaymentLinksStateParams) {
  const [customerName, setCustomerName] = useState(initialCustomerName);
  const [showMultiItemInvoiceModal, setShowMultiItemInvoiceModal] =
    useState(false);
  const [amount, setAmount] = useState("");
  const [selectedProduct, setSelectedProduct] = useState("");
  const [description, setDescription] = useState("");
  const [copied, setCopied] = useState(false);
  const [lastCreatedUrl, setLastCreatedUrl] = useState<string | null>(null);
  const [checkoutStep, setCheckoutStep] =
    useState<CheckoutPreviewStep>("details");

  const copiedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onCreateRef = useRef(onCreatePaymentLink);
  onCreateRef.current = onCreatePaymentLink;
  const onDeleteRef = useRef(onDeletePaymentLink);
  onDeleteRef.current = onDeletePaymentLink;

  useEffect(() => {
    if (initialCustomerName) {
      setCustomerName(initialCustomerName);
    }
  }, [initialCustomerName]);

  useEffect(() => {
    return () => {
      if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const previewAmount = Number(amount) || 0;
  const previewFormatted = `₦${previewAmount.toLocaleString()}`;
  const checkoutUrl = buildPreviewCheckoutUrl(
    vendorName,
    previewAmount,
    lastCreatedUrl,
  );

  const handleSelectProduct = useCallback(
    (sku: string) => {
      setSelectedProduct(sku);
      const prod = products.find((p) => p.skuCode === sku);
      if (prod) {
        setAmount(String(prod.basePriceNaira));
        setDescription((prev) => prev || `Order for ${prod.name}`);
      }
    },
    [products],
  );

  const createLinkMutation = useAsyncMutation(
    async () => {
      let targetUrl = checkoutUrl;
      if (onCreateRef.current && (Number(amount) || 10000) > 0) {
        const created = await onCreateRef.current({
          customerName: customerName || undefined,
          productSku: selectedProduct || undefined,
          description: description || undefined,
          amountNaira: Number(amount) || 10000,
        });
        if (created?.checkoutUrl) {
          targetUrl = created.checkoutUrl;
          setLastCreatedUrl(created.checkoutUrl);
        }
      }
      if (typeof window !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(targetUrl);
        setCopied(true);
        if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current);
        copiedTimerRef.current = setTimeout(() => setCopied(false), 2000);
      }
      return targetUrl;
    },
    {
      fallbackErrorMessage: "Could not create payment link.",
    },
  );

  const deleteLinkMutation = useAsyncMutation(
    async (slug: string) => {
      if (onDeleteRef.current) {
        await onDeleteRef.current(slug);
      }
      return slug;
    },
    {
      fallbackErrorMessage: "Could not remove payment link.",
      onSuccess: () => {
        notify.success("Payment link removed.");
      },
    },
  );

  const handleCopyLink = useCallback(async () => {
    await createLinkMutation.run();
  }, [createLinkMutation]);

  const handleDeleteLink = useCallback(
    async (slug: string) => {
      await deleteLinkMutation.run(slug);
    },
    [deleteLinkMutation],
  );

  const handleShareWhatsApp = useCallback(() => {
    window.open(
      buildWhatsAppShareUrl(customerName, previewFormatted, checkoutUrl),
      "_blank",
    );
  }, [customerName, previewFormatted, checkoutUrl]);

  return {
    customerName,
    setCustomerName,
    showMultiItemInvoiceModal,
    setShowMultiItemInvoiceModal,
    amount,
    setAmount,
    selectedProduct,
    handleSelectProduct,
    description,
    setDescription,
    copied,
    creating: createLinkMutation.loading,
    checkoutUrl,
    previewFormatted,
    checkoutStep,
    setCheckoutStep,
    handleCopyLink,
    handleDeleteLink,
    handleShareWhatsApp,
  };
}
