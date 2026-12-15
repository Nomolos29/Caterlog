"use client";

import React, { useRef, useState } from "react";
import { getApiBaseUrl, getStoredSessionToken } from "../../lib/api";
import Button from "./button";

export interface MediaDropzoneResult {
  dataUrl: string;
  uploadedUrl?: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface MediaDropzoneProps {
  value?: string;
  onSelect: (result: MediaDropzoneResult) => void;
  onClear?: () => void;
  onError?: (message: string) => void;
  /** When true, automatically POSTs the dataUrl to /api/v1/media/upload with Bearer auth. */
  uploadToServer?: boolean;
  accept?: string;
  maxSizeBytes?: number;
  label?: string;
  helperText?: string;
  disabled?: boolean;
  className?: string;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read file as data URL."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}

export function MediaDropzone({
  value,
  onSelect,
  onClear,
  onError,
  uploadToServer = false,
  accept = "image/*",
  maxSizeBytes = 5 * 1024 * 1024,
  label = "Upload image",
  helperText = "PNG, JPG or WebP up to 5MB",
  disabled = false,
  className = "",
}: MediaDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const processFile = async (file: File) => {
    if (disabled || uploading) return;
    if (file.size > maxSizeBytes) {
      const maxMb = (maxSizeBytes / (1024 * 1024)).toFixed(1);
      onError?.(`File exceeds ${maxMb}MB limit.`);
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      let uploadedUrl: string | undefined;

      if (uploadToServer) {
        const token = getStoredSessionToken();
        const headers: Record<string, string> = {
          "Content-Type": "application/json",
        };
        if (token) headers.Authorization = `Bearer ${token}`;

        const res = await fetch(`${getApiBaseUrl()}/api/v1/media/upload`, {
          method: "POST",
          credentials: "include",
          headers,
          body: JSON.stringify({ dataUrl }),
        });

        const payload = (await res.json().catch(() => ({}))) as {
          url?: string;
          error?: string;
        };
        if (!res.ok) {
          throw new Error(payload.error || `Upload failed (${res.status})`);
        }
        uploadedUrl = payload.url;
      }

      onSelect({
        dataUrl,
        uploadedUrl,
        fileName: file.name,
        mimeType: file.type,
        sizeBytes: file.size,
      });
    } catch (err) {
      onError?.(err instanceof Error ? err.message : "Failed to process media.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className={`space-y-2 ${className}`}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        disabled={disabled || uploading}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void processFile(file);
        }}
      />

      {value ? (
        <div className="relative rounded-2xl border border-gray-200 bg-gray-50 p-2.5 flex items-center gap-3">
          <img
            src={value}
            alt="Uploaded preview"
            className="w-14 h-14 rounded-xl object-cover border border-gray-200 shrink-0 bg-white"
          />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-gray-800 truncate">{label}</p>
            <p className="text-[11px] text-gray-500 truncate">{helperText}</p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              variant="default"
              size="xs"
              loading={uploading}
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
            >
              Replace
            </Button>
            {onClear && (
              <Button
                variant="danger-outline"
                size="xs"
                disabled={disabled || uploading}
                onClick={onClear}
              >
                Remove
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          onClick={() => !disabled && !uploading && inputRef.current?.click()}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !disabled && !uploading) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) void processFile(file);
          }}
          className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors cursor-pointer ${
            dragging
              ? "border-emerald-600 bg-emerald-50/70"
              : "border-gray-200 bg-gray-50/60 hover:border-emerald-400 hover:bg-emerald-50/30"
          } ${disabled ? "opacity-60 cursor-not-allowed" : ""}`}
        >
          <p className="text-xs font-semibold text-gray-800">
            {uploading ? "Uploading media..." : label}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            Drag &amp; drop or click to browse · {helperText}
          </p>
        </div>
      )}
    </div>
  );
}

export default MediaDropzone;
