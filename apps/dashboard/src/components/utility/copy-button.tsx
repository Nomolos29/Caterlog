"use client";

import React, { useEffect, useState, type ReactNode } from "react";
import Button, { type ButtonSize, type ButtonVariant } from "./button";

export interface CopyButtonProps {
  value: string;
  label?: string;
  copiedLabel?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  copiedDurationMs?: number;
  onCopied?: (value: string) => void;
  className?: string;
}

export function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied!",
  variant = "default",
  size = "xs",
  icon,
  copiedDurationMs = 1800,
  onCopied,
  className = "",
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), copiedDurationMs);
    return () => window.clearTimeout(timer);
  }, [copied, copiedDurationMs]);

  const handleCopy = async () => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      onCopied?.(value);
    } catch {
      // Fallback for non-HTTPS or restricted clipboard contexts
      const textarea = document.createElement("textarea");
      textarea.value = value;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        setCopied(true);
        onCopied?.(value);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  return (
    <Button
      variant={copied ? "highlight" : variant}
      size={size}
      onClick={() => void handleCopy()}
      leftIcon={icon}
      className={className}
    >
      {copied ? copiedLabel : label}
    </Button>
  );
}

export default CopyButton;
