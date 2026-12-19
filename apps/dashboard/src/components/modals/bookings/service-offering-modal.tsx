"use client";

import React from "react";
import {
  Button,
  MediaDropzone,
  ModalShell,
  StatusBadge,
} from "@/components/utility";
import { notify } from "@/components/utility/feedback-provider";
import {
  formatLocationLabel,
  type ServiceFormDraft,
} from "@/lib/bookings/bookings-helpers";

export interface ServiceOfferingModalProps {
  open: boolean;
  onClose: () => void;
  draft: ServiceFormDraft;
  onDraftChange: (next: ServiceFormDraft) => void;
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => Promise<void>;
}

export function ServiceOfferingModal({
  open,
  onClose,
  draft,
  onDraftChange,
  submitting,
  onSubmit,
}: ServiceOfferingModalProps) {
  const handleAddGalleryPhoto = (url: string) => {
    if (!url) return;
    const nextGallery = Array.from(
      new Set([draft.imageUrl, ...draft.imageGallery, url].filter(Boolean)),
    ).slice(0, 8);
    onDraftChange({
      ...draft,
      imageUrl: draft.imageUrl || url,
      imageGallery: nextGallery,
    });
  };

  const handleRemoveGalleryPhoto = (url: string) => {
    const nextGallery = draft.imageGallery.filter((u) => u !== url);
    const nextPrimary =
      draft.imageUrl === url ? nextGallery[0] || "" : draft.imageUrl;
    onDraftChange({
      ...draft,
      imageUrl: nextPrimary,
      imageGallery: nextGallery,
    });
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="xl"
      title={draft.id ? "Edit Bookable Service" : "Create Bookable Service"}
      subtitle="Configure pricing, commitment fee, photos, booking cutoff windows, and availability."
    >
      <form onSubmit={onSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left 7 Cols: Details, Pricing, Policies */}
          <div className="md:col-span-7 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-gray-700 block mb-1">
                  Service Name *
                </label>
                <input
                  type="text"
                  required
                  value={draft.name}
                  onChange={(e) =>
                    onDraftChange({ ...draft, name: e.target.value })
                  }
                  placeholder="e.g. Signature Gel Manicure"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
                />
              </div>
              <div>
                <label className="font-semibold text-gray-700 block mb-1">
                  Category
                </label>
                <input
                  type="text"
                  value={draft.category}
                  onChange={(e) =>
                    onDraftChange({ ...draft, category: e.target.value })
                  }
                  placeholder="e.g. Nail Studio, Consultation"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-gray-700 block mb-1">
                Description
              </label>
              <textarea
                rows={2}
                value={draft.description}
                onChange={(e) =>
                  onDraftChange({ ...draft, description: e.target.value })
                }
                placeholder="What is included, how customers should prepare..."
                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-gray-700 block mb-1">
                  Duration (mins)
                </label>
                <input
                  type="number"
                  min={15}
                  max={480}
                  step={5}
                  value={draft.durationMinutes}
                  onChange={(e) =>
                    onDraftChange({
                      ...draft,
                      durationMinutes: Number(e.target.value) || 60,
                    })
                  }
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
                />
              </div>
              <div>
                <label className="font-semibold text-gray-700 block mb-1">
                  Prep Buffer (mins)
                </label>
                <input
                  type="number"
                  min={0}
                  max={180}
                  step={5}
                  value={draft.bufferMinutes}
                  onChange={(e) =>
                    onDraftChange({
                      ...draft,
                      bufferMinutes: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
                />
              </div>
              <div>
                <label className="font-semibold text-gray-700 block mb-1">
                  Capacity / Slot
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={draft.slotCapacity}
                  onChange={(e) =>
                    onDraftChange({
                      ...draft,
                      slotCapacity: Number(e.target.value) || 1,
                    })
                  }
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-gray-700 block mb-1">
                  Price (₦)
                </label>
                <input
                  type="number"
                  min={0}
                  value={draft.priceNaira}
                  onChange={(e) =>
                    onDraftChange({
                      ...draft,
                      priceNaira: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900 font-bold"
                />
              </div>
              <div>
                <label className="font-semibold text-gray-700 block mb-1">
                  Commitment Fee (₦)
                </label>
                <input
                  type="number"
                  min={0}
                  value={draft.depositNaira}
                  onChange={(e) =>
                    onDraftChange({
                      ...draft,
                      depositNaira: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900 font-bold"
                />
              </div>
              <div>
                <label className="font-semibold text-gray-700 block mb-1">
                  Deposit Hold (mins)
                </label>
                <input
                  type="number"
                  min={10}
                  max={1440}
                  value={draft.depositHoldMinutes}
                  onChange={(e) =>
                    onDraftChange({
                      ...draft,
                      depositHoldMinutes: Number(e.target.value) || 30,
                    })
                  }
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="font-semibold text-gray-700 block mb-1">
                  Min Notice (hrs)
                </label>
                <input
                  type="number"
                  min={0}
                  max={720}
                  value={draft.minNoticeHours}
                  onChange={(e) =>
                    onDraftChange({
                      ...draft,
                      minNoticeHours: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
                />
              </div>
              <div>
                <label className="font-semibold text-gray-700 block mb-1">
                  Max Advance (days)
                </label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={draft.maxAdvanceDays}
                  onChange={(e) =>
                    onDraftChange({
                      ...draft,
                      maxAdvanceDays: Math.max(1, Number(e.target.value) || 60),
                    })
                  }
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
                />
              </div>
              <div>
                <label className="font-semibold text-gray-700 block mb-1">
                  Cancel Cutoff (hrs)
                </label>
                <input
                  type="number"
                  min={0}
                  max={168}
                  value={draft.cancelCutoffHours}
                  onChange={(e) =>
                    onDraftChange({
                      ...draft,
                      cancelCutoffHours: Math.max(
                        0,
                        Number(e.target.value) || 0,
                      ),
                    })
                  }
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-gray-700 block mb-1">
                  Delivery / Location Mode
                </label>
                <select
                  value={draft.locationType}
                  onChange={(e) =>
                    onDraftChange({
                      ...draft,
                      locationType: e.target
                        .value as ServiceFormDraft["locationType"],
                    })
                  }
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
                >
                  <option value="IN_STORE">In-Store / Studio</option>
                  <option value="ONLINE">Online / Video Session</option>
                  <option value="HOME_VISIT">Home / On-Site Visit</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-gray-700 block mb-1">
                  Address / Meeting Link Note
                </label>
                <input
                  type="text"
                  value={draft.locationDetails}
                  onChange={(e) =>
                    onDraftChange({
                      ...draft,
                      locationDetails: e.target.value,
                    })
                  }
                  placeholder="Studio address or Zoom/Meet instructions"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-gray-900"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.autoConfirm}
                  onChange={(e) =>
                    onDraftChange({ ...draft, autoConfirm: e.target.checked })
                  }
                  className="rounded border-gray-300 text-emerald-700"
                />
                <span className="font-semibold text-gray-700">
                  Auto-confirm bookings
                </span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.isActive}
                  onChange={(e) =>
                    onDraftChange({ ...draft, isActive: e.target.checked })
                  }
                  className="rounded border-gray-300 text-emerald-700"
                />
                <span className="font-semibold text-gray-700">
                  Published on Storefront
                </span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.useCustomHours}
                  onChange={(e) =>
                    onDraftChange({
                      ...draft,
                      useCustomHours: e.target.checked,
                    })
                  }
                  className="rounded border-gray-300 text-emerald-700"
                />
                <span className="font-semibold text-gray-700">
                  Custom service hours
                </span>
              </label>
            </div>

            {draft.useCustomHours && (
              <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-2">
                <div className="text-[11px] font-bold text-gray-700">
                  Per-Service Weekly Hours Override
                </div>
                {draft.customHours.map((rule) => (
                  <div
                    key={rule.dayOfWeek}
                    className="flex items-center justify-between gap-2 text-[11px]"
                  >
                    <label className="inline-flex items-center gap-1.5 min-w-[95px] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rule.isOpen}
                        onChange={(e) =>
                          onDraftChange({
                            ...draft,
                            customHours: draft.customHours.map((r) =>
                              r.dayOfWeek === rule.dayOfWeek
                                ? { ...r, isOpen: e.target.checked }
                                : r,
                            ),
                          })
                        }
                      />
                      <span className="font-semibold text-gray-800">
                        {rule.dayLabel}
                      </span>
                    </label>
                    {rule.isOpen ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="time"
                          value={rule.startTime}
                          onChange={(e) =>
                            onDraftChange({
                              ...draft,
                              customHours: draft.customHours.map((r) =>
                                r.dayOfWeek === rule.dayOfWeek
                                  ? { ...r, startTime: e.target.value }
                                  : r,
                              ),
                            })
                          }
                          className="bg-white border border-gray-200 rounded-lg px-2 py-1"
                        />
                        <span>–</span>
                        <input
                          type="time"
                          value={rule.endTime}
                          onChange={(e) =>
                            onDraftChange({
                              ...draft,
                              customHours: draft.customHours.map((r) =>
                                r.dayOfWeek === rule.dayOfWeek
                                  ? { ...r, endTime: e.target.value }
                                  : r,
                              ),
                            })
                          }
                          className="bg-white border border-gray-200 rounded-lg px-2 py-1"
                        />
                      </div>
                    ) : (
                      <span className="text-gray-400">Closed</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right 5 Cols: Service Media Uploader & Live Storefront Preview */}
          <div className="md:col-span-5 space-y-3">
            <div>
              <label className="font-semibold text-gray-700 block mb-1">
                Service Hero &amp; Gallery Photos
              </label>
              <MediaDropzone
                value={draft.imageUrl || undefined}
                uploadToServer
                label="Upload service photo"
                helperText="PNG, JPG or WebP up to 5MB (powers hero & circular showcase)"
                onSelect={(res) =>
                  handleAddGalleryPhoto(res.uploadedUrl || res.dataUrl)
                }
                onClear={() =>
                  onDraftChange({ ...draft, imageUrl: "", imageGallery: [] })
                }
                onError={(msg) => notify.error(msg)}
              />
            </div>

            {draft.imageGallery.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-gray-600">
                  Gallery ({draft.imageGallery.length}/8) — click to set primary
                </div>
                <div className="flex flex-wrap gap-2">
                  {draft.imageGallery.map((img) => {
                    const isPrimary = draft.imageUrl === img;
                    return (
                      <div key={img} className="relative group">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={img}
                          alt=""
                          onClick={() =>
                            onDraftChange({ ...draft, imageUrl: img })
                          }
                          className={`w-14 h-14 rounded-xl object-cover border-2 cursor-pointer ${
                            isPrimary
                              ? "border-[#0d5c3a]"
                              : "border-gray-200"
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveGalleryPhoto(img)}
                          className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-gray-900 text-white text-[9px] flex items-center justify-center cursor-pointer"
                          title="Remove image"
                        >
                          ✕
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Live Storefront Card Preview */}
            <div className="rounded-2xl border border-gray-200 bg-gray-50/70 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Storefront Card Preview
                </span>
                <StatusBadge
                  label={formatLocationLabel(draft.locationType)}
                  tone="neutral"
                />
              </div>
              {draft.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={draft.imageUrl}
                  alt={draft.name || "Preview"}
                  className="w-full h-28 rounded-xl object-cover border border-gray-200"
                />
              )}
              <div>
                <div className="font-bold text-gray-900 text-sm">
                  {draft.name || "Untitled Service"}
                </div>
                <div className="text-[11px] text-gray-500 mt-0.5">
                  {draft.durationMinutes}m
                  {draft.bufferMinutes > 0
                    ? ` (+${draft.bufferMinutes}m prep)`
                    : ""}{" "}
                  ·{" "}
                  {draft.priceNaira > 0
                    ? `₦${draft.priceNaira.toLocaleString()}`
                    : "Free"}
                </div>
                {draft.depositNaira > 0 && (
                  <div className="text-[11px] font-semibold text-emerald-700 mt-1">
                    Commitment Fee: ₦{draft.depositNaira.toLocaleString()} (
                    {draft.depositHoldMinutes}m hold)
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-3 flex justify-end gap-2 border-t border-gray-100">
          <Button variant="default" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="solid"
            size="sm"
            loading={submitting}
            loadingText="Saving..."
          >
            {draft.id ? "Save Service Changes" : "Publish Service"}
          </Button>
        </div>
      </form>
    </ModalShell>
  );
}
