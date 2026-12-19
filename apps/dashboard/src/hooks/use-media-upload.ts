"use client";

import { useCallback, useState } from "react";
import { api } from "@/lib/api";
import { useAsyncMutation } from "@/hooks/use-async";

export interface ProcessedMediaFile {
  dataUrl: string;
  uploadedUrl?: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface ProcessMediaFileOptions {
  /** Upload the processed dataUrl to `/api/v1/media/upload` via `api.uploadMedia`. */
  uploadToServer?: boolean;
  /** Override max file size in bytes for this call. */
  maxSizeBytes?: number;
  /** Compress image data URL via canvas before returning/uploading. */
  compress?: boolean;
  /** Max image dimension (width or height) when `compress` is true (default: 960). */
  maxDim?: number;
  /** JPEG quality (0..1) when `compress` is true (default: 0.82). */
  quality?: number;
}

export interface UseMediaUploadOptions {
  /** Default max file size in bytes (default: 5MB). */
  maxSizeBytes?: number;
  /** Show error toast automatically on upload failures (default: false). */
  notifyOnError?: boolean;
  /** Optional error callback. */
  onError?: (error: Error) => void;
}

/**
 * Reads a `File` or `Blob` as a base64 `data:` URL using `FileReader`.
 */
export function readBlobAsDataUrl(blob: Blob): Promise<string> {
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
    reader.readAsDataURL(blob);
  });
}

/**
 * Downscales and JPEG-compresses an image data URL on an offscreen canvas.
 * Falls back to the original data URL if canvas rendering is unavailable.
 */
export function compressImageDataUrl(
  dataUrl: string,
  options: { maxDim?: number; quality?: number } = {},
): Promise<string> {
  const { maxDim = 960, quality = 0.82 } = options;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      } else {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

/**
 * Centralized media upload & file reading hook wrapping:
 * - `api.uploadMedia(dataUrl)` (`POST /api/v1/media/upload`)
 * - `FileReader.readAsDataURL` + optional canvas compression
 */
export function useMediaUpload(options: UseMediaUploadOptions = {}) {
  const {
    maxSizeBytes: defaultMaxSizeBytes = 5 * 1024 * 1024,
    notifyOnError = false,
    onError,
  } = options;

  const [reading, setReading] = useState(false);

  const uploadMutation = useAsyncMutation(
    async (dataUrl: string) => api.uploadMedia(dataUrl),
    {
      preventConcurrent: false,
      notifyOnError,
      onError,
      fallbackErrorMessage: "Failed to upload media.",
    },
  );

  const uploadDataUrl = useCallback(
    async (dataUrl: string): Promise<string | undefined> => {
      const res = await uploadMutation.run(dataUrl);
      return res?.url;
    },
    [uploadMutation],
  );

  const processFile = useCallback(
    async (
      file: File,
      callOpts: ProcessMediaFileOptions = {},
    ): Promise<ProcessedMediaFile | undefined> => {
      const limit = callOpts.maxSizeBytes ?? defaultMaxSizeBytes;
      if (file.size > limit) {
        const maxMb = (limit / (1024 * 1024)).toFixed(1);
        const err = new Error(`File exceeds ${maxMb}MB limit.`);
        onError?.(err);
        return undefined;
      }

      setReading(true);
      try {
        let dataUrl = await readBlobAsDataUrl(file);
        if (callOpts.compress) {
          dataUrl = await compressImageDataUrl(dataUrl, {
            maxDim: callOpts.maxDim,
            quality: callOpts.quality,
          });
        }

        let uploadedUrl: string | undefined;
        if (callOpts.uploadToServer) {
          uploadedUrl = await uploadDataUrl(dataUrl);
          if (!uploadedUrl) return undefined;
        }

        return {
          dataUrl,
          uploadedUrl,
          fileName: file.name,
          mimeType: file.type,
          sizeBytes: file.size,
        };
      } catch (err) {
        const normalized =
          err instanceof Error ? err : new Error("Failed to process media.");
        onError?.(normalized);
        return undefined;
      } finally {
        setReading(false);
      }
    },
    [defaultMaxSizeBytes, onError, uploadDataUrl],
  );

  return {
    uploadDataUrl,
    processFile,
    readAsDataUrl: readBlobAsDataUrl,
    compressImageDataUrl,
    uploading: reading || uploadMutation.loading,
    error: uploadMutation.error,
  };
}
