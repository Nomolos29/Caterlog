"use client";

import React, { useRef, useState } from "react";
import { ACCEPTED_IMAGE_TYPES } from "@/lib/products/sku-helpers";
import { Button } from "@/components/utility";

interface ProductMediaGalleryPickerProps {
  images: string[];
  onChange: React.Dispatch<React.SetStateAction<string[]>>;
}

export function ProductMediaGalleryPicker({
  images,
  onChange,
}: ProductMediaGalleryPickerProps) {
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [newImageUrl, setNewImageUrl] = useState("");
  const [showAddImage, setShowAddImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageUploadError(null);
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const rejected: string[] = [];
    for (const file of files) {
      if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        rejected.push(`${file.name} (unsupported format)`);
        continue;
      }
      if (file.size > 5 * 1024 * 1024) {
        rejected.push(`${file.name} (exceeds 5MB)`);
        continue;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result;
        if (typeof dataUrl === "string") {
          const img = new Image();
          img.onload = () => {
            const maxDim = 960;
            const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
            const canvas = document.createElement("canvas");
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);
            const ctx = canvas.getContext("2d");
            if (ctx) {
              ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
              const compressed = canvas.toDataURL("image/jpeg", 0.82);
              onChange((prev) => [...prev, compressed]);
            } else {
              onChange((prev) => [...prev, dataUrl]);
            }
          };
          img.onerror = () => onChange((prev) => [...prev, dataUrl]);
          img.src = dataUrl;
        }
      };
      reader.readAsDataURL(file);
    }

    if (rejected.length > 0) {
      setImageUploadError(
        `Skipped: ${rejected.join(", ")}. Accepted formats: JPG, PNG, WEBP, GIF (max 5MB each).`,
      );
    }
    e.target.value = "";
  };

  const handleSetCoverImage = (idx: number) => {
    if (idx <= 0 || idx >= images.length) return;
    onChange((prev) => {
      const target = prev[idx];
      if (!target) return prev;
      return [target, ...prev.filter((_, i) => i !== idx)];
    });
  };

  const handleAddImageUrl = () => {
    if (!newImageUrl.trim()) return;
    onChange((prev) => [...prev, newImageUrl.trim()]);
    setNewImageUrl("");
    setShowAddImage(false);
  };

  return (
    <div className="space-y-3">
      <label className="block text-xs font-bold uppercase tracking-wider text-gray-500">
        Product Image Gallery (WhatsApp Catalog Sync)
      </label>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {images.map((img, idx) => (
          <div
            key={idx}
            className={`relative group rounded-2xl overflow-hidden border aspect-square bg-gray-50 flex items-center justify-center ${
              idx === 0
                ? "border-emerald-600 ring-2 ring-emerald-500/30"
                : "border-gray-200"
            }`}
          >
            <img
              src={img}
              alt={`Product ${idx + 1}`}
              className="w-full h-full object-cover"
            />
            {idx === 0 ? (
              <span className="absolute top-2 left-2 bg-[#0d5c3a] text-white text-[9px] font-bold px-2 py-0.5 rounded-full shadow-xs">
                ★ Cover
              </span>
            ) : (
              <button
                type="button"
                onClick={() => handleSetCoverImage(idx)}
                className="absolute bottom-2 left-2 right-2 bg-slate-900/80 hover:bg-[#0d5c3a] text-white text-[10px] font-bold py-1 px-2 rounded-lg transition-colors cursor-pointer shadow-xs text-center"
                title="Use this image as the main storefront cover"
              >
                Set as Cover
              </button>
            )}
            <button
              type="button"
              onClick={() => onChange(images.filter((_, i) => i !== idx))}
              className="absolute top-2 right-2 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity cursor-pointer shadow-xs"
              title="Remove image"
            >
              ✕
            </button>
          </div>
        ))}

        <input
          type="file"
          multiple
          ref={fileInputRef}
          accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden"
          onChange={handleImageFileChange}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="rounded-2xl border-2 border-dashed border-emerald-300 hover:border-emerald-600 hover:bg-emerald-50/50 aspect-square flex flex-col items-center justify-center text-emerald-700 transition-all cursor-pointer p-4 text-center group"
        >
          <span className="text-xl font-bold group-hover:scale-110 transition-transform">
            📷
          </span>
          <span className="text-[11px] font-bold mt-1">Upload Photos</span>
          <span className="text-[9px] text-gray-400 mt-0.5">
            Select multiple · JPG, PNG, WEBP, GIF
          </span>
        </button>
        <button
          type="button"
          onClick={() => setShowAddImage(true)}
          className="rounded-2xl border-2 border-dashed border-gray-200 hover:border-emerald-500 hover:bg-emerald-50/30 aspect-square flex flex-col items-center justify-center text-gray-400 hover:text-emerald-700 transition-all cursor-pointer p-4 text-center"
        >
          <span className="text-xl font-bold">🔗</span>
          <span className="text-[11px] font-semibold mt-1">Add URL</span>
        </button>
      </div>

      {imageUploadError && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold flex items-center justify-between gap-2">
          <span>⚠️ {imageUploadError}</span>
          <button
            type="button"
            onClick={() => setImageUploadError(null)}
            className="text-rose-500 hover:text-rose-800 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {showAddImage && (
        <div className="flex gap-2 mt-2">
          <input
            type="text"
            placeholder="Paste original product image URL (https://...)"
            value={newImageUrl}
            onChange={(e) => setNewImageUrl(e.target.value)}
            className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-1.5 text-xs text-gray-900 focus:outline-none focus:border-emerald-500"
          />
          <Button variant="solid" size="xs" onClick={handleAddImageUrl}>
            Attach
          </Button>
          <Button
            variant="default"
            size="xs"
            onClick={() => setShowAddImage(false)}
          >
            Cancel
          </Button>
        </div>
      )}
    </div>
  );
}

export default ProductMediaGalleryPicker;
