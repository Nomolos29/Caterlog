"use client";

import React, { useState } from "react";
import type { MarketingState } from "@/hooks/use-marketing-state";
import {
  DEFAULT_FORM_AUTO_REPLY,
  DEFAULT_FORM_FIELDS,
  FORM_TEMPLATES,
  normalizeLeadFormFields,
  type DynamicFieldDraft,
  type LeadSubmissionStatus,
} from "@/lib/marketing/marketing-helpers";
import { Button, CopyButton, StatusBadge } from "@/components/utility";
import { notify } from "@/components/utility/feedback-provider";

interface LeadFormsBuilderTabProps {
  marketing: MarketingState;
  vendorBusinessName: string;
}

export function LeadFormsBuilderTab({
  marketing,
  vendorBusinessName,
}: LeadFormsBuilderTabProps) {
  const {
    forms,
    submissions,
    storefrontBaseUrl,
    busy,
    saveLeadForm,
    deleteLeadForm,
    updateSubmissionStatus,
    toggleItem,
  } = marketing;

  const [editingFormId, setEditingFormId] = useState<string | undefined>(
    undefined,
  );
  const [formTitle, setFormTitle] = useState("");
  const [formDesc, setFormDesc] = useState("");
  const [formAutoReply, setFormAutoReply] = useState(DEFAULT_FORM_AUTO_REPLY);
  const [formFields, setFormFields] =
    useState<DynamicFieldDraft[]>(DEFAULT_FORM_FIELDS);

  const handleSaveLeadForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;
    const ok = await saveLeadForm(
      {
        id: editingFormId,
        title: formTitle.trim(),
        description: formDesc.trim(),
        autoReplyMessage: formAutoReply.trim(),
        fields: normalizeLeadFormFields(formFields),
      },
      Boolean(editingFormId),
    );
    if (ok) {
      setEditingFormId(undefined);
      setFormTitle("");
      setFormDesc("");
      setFormFields(DEFAULT_FORM_FIELDS);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              {editingFormId
                ? "Edit Lead Capture Form"
                : "Flexible Lead Form Builder"}
            </h3>
            <p className="text-[11px] text-slate-500">
              Add custom text, number, dropdown, checkbox, or textarea
              fields—or start from a template.
            </p>
          </div>
          {editingFormId && (
            <Button
              variant="ghost"
              size="xs"
              onClick={() => {
                setEditingFormId(undefined);
                setFormTitle("");
                setFormDesc("");
              }}
            >
              Cancel Edit
            </Button>
          )}
        </div>

        {/* 1-Click Starter Templates */}
        <div className="flex flex-wrap gap-1.5">
          {(["wholesale", "custom", "waitlist"] as const).map((tplKey) => (
            <button
              key={tplKey}
              type="button"
              onClick={() => {
                const tpl = FORM_TEMPLATES[tplKey]!;
                setFormTitle(tpl.title);
                setFormDesc(tpl.description);
                setFormAutoReply(tpl.autoReply);
                setFormFields(tpl.fields);
                notify.info(
                  `Loaded "${tpl.title}" template — customize any field below!`,
                );
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-800 text-[10px] font-bold text-slate-700 cursor-pointer"
            >
              ✨ Use {FORM_TEMPLATES[tplKey]!.title}
            </button>
          ))}
        </div>

        <form onSubmit={handleSaveLeadForm} className="space-y-3">
          <input
            type="text"
            required
            placeholder="Form Title *"
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 font-semibold"
          />
          <textarea
            rows={2}
            placeholder="Description shown at the top of the form..."
            value={formDesc}
            onChange={(e) => setFormDesc(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
          />

          {/* Dynamic Custom Fields List */}
          <div className="space-y-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold text-slate-700">
                Custom Form Fields (Full Name, WhatsApp &amp; Email are always
                included)
              </span>
              <Button
                variant="solid"
                size="xs"
                onClick={() =>
                  setFormFields((prev) => [
                    ...prev,
                    {
                      key: `field_${prev.length + 1}`,
                      label: "",
                      type: "text",
                      required: false,
                      placeholder: "",
                      optionsText: "",
                    },
                  ])
                }
              >
                + Add Field
              </Button>
            </div>

            {formFields.map((field, idx) => (
              <div
                key={idx}
                className="p-2.5 rounded-xl bg-white border border-slate-200 space-y-2"
              >
                <div className="grid grid-cols-12 gap-2">
                  <input
                    type="text"
                    placeholder="Field Label *"
                    value={field.label}
                    onChange={(e) =>
                      setFormFields((prev) =>
                        prev.map((f, i) =>
                          i === idx ? { ...f, label: e.target.value } : f,
                        ),
                      )
                    }
                    className="col-span-6 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
                  />
                  <select
                    value={field.type}
                    onChange={(e) =>
                      setFormFields((prev) =>
                        prev.map((f, i) =>
                          i === idx
                            ? {
                                ...f,
                                type: e.target
                                  .value as DynamicFieldDraft["type"],
                              }
                            : f,
                        ),
                      )
                    }
                    className="col-span-4 px-2 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="text">Short Text</option>
                    <option value="textarea">Long Text</option>
                    <option value="number">Number</option>
                    <option value="select">Dropdown Select</option>
                    <option value="checkbox">Checkbox</option>
                    <option value="phone">Phone</option>
                    <option value="email">Email</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      setFormFields((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="col-span-2 text-[11px] font-bold text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder={
                      field.type === "select"
                        ? "Options (comma-separated, e.g. Small, Medium, Large)"
                        : "Placeholder hint (optional)"
                    }
                    value={
                      field.type === "select"
                        ? field.optionsText || ""
                        : field.placeholder || ""
                    }
                    onChange={(e) =>
                      setFormFields((prev) =>
                        prev.map((f, i) =>
                          i === idx
                            ? field.type === "select"
                              ? { ...f, optionsText: e.target.value }
                              : { ...f, placeholder: e.target.value }
                            : f,
                        ),
                      )
                    }
                    className="flex-1 px-2.5 py-1 text-[11px] rounded-lg border border-slate-200"
                  />
                  <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) =>
                        setFormFields((prev) =>
                          prev.map((f, i) =>
                            i === idx
                              ? { ...f, required: e.target.checked }
                              : f,
                          ),
                        )
                      }
                    />
                    Required
                  </label>
                </div>
              </div>
            ))}
          </div>

          <input
            type="text"
            placeholder="Thank-you / auto-reply message after submission"
            value={formAutoReply}
            onChange={(e) => setFormAutoReply(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
          />
          <Button type="submit" variant="solid" fullWidth disabled={busy}>
            {editingFormId ? "Save Form Changes" : "+ Publish Dynamic Form"}
          </Button>
        </form>

        {/* Published Forms List */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="text-[11px] font-bold text-slate-500 uppercase">
            Published Forms ({forms.length})
          </div>
          {forms.map((f) => {
            const publicUrl = `${storefrontBaseUrl}/form/${encodeURIComponent(f.slug)}`;
            return (
              <div
                key={f.id}
                className="p-3 rounded-xl border border-slate-200 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {f.title}{" "}
                      <span className="text-[10px] font-normal text-slate-400">
                        ({f.fields.length} custom fields)
                      </span>
                    </span>
                    <StatusBadge
                      tone={f.active ? "success" : "neutral"}
                      label={f.active ? "Active" : "Paused"}
                    />
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant={f.active ? "default" : "solid"}
                      size="xs"
                      disabled={busy}
                      onClick={() =>
                        void toggleItem("forms", f.id, !f.active, "Form")
                      }
                    >
                      {f.active ? "Pause" : "Activate"}
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      onClick={() => {
                        setEditingFormId(f.id);
                        setFormTitle(f.title);
                        setFormDesc(f.description);
                        setFormAutoReply(f.autoReplyMessage);
                        setFormFields(
                          f.fields.map((fld) => ({
                            key: fld.key,
                            label: fld.label,
                            type: fld.type,
                            required: fld.required,
                            placeholder: fld.placeholder,
                            optionsText: (fld.options || []).join(", "),
                          })),
                        );
                      }}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="xs"
                      disabled={busy}
                      onClick={() => void deleteLeadForm(f.id)}
                      className="text-rose-600 hover:text-rose-700"
                    >
                      Delete
                    </Button>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <code className="flex-1 text-[10px] bg-slate-50 px-2 py-1 rounded truncate text-slate-600">
                    {publicUrl}
                  </code>
                  <CopyButton
                    value={publicUrl}
                    label="Copy Link"
                    copiedLabel="Copied!"
                    variant="highlight"
                    size="xs"
                    onCopied={() =>
                      notify.success("Form link copied to clipboard!")
                    }
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Submissions Inbox */}
      <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h3 className="text-sm font-bold text-slate-900">
          Lead Submissions Pipeline ({submissions.length})
        </h3>
        {submissions.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
            No lead submissions yet. Copy any published form link above and
            share it on Instagram or WhatsApp!
          </div>
        ) : (
          <div className="space-y-3 max-h-[600px] overflow-y-auto">
            {submissions.map((sub) => {
              const waClean = sub.phone.replace(/\D/g, "");
              return (
                <div
                  key={sub.id}
                  className="p-4 rounded-xl border border-slate-200 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        {sub.name} ·{" "}
                        <span className="text-emerald-700">{sub.phone}</span>
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Form: <strong>{sub.formTitle}</strong> ·{" "}
                        {new Date(sub.submittedAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <select
                        value={sub.status}
                        onChange={(e) =>
                          void updateSubmissionStatus(
                            sub.id,
                            e.target.value as LeadSubmissionStatus,
                          )
                        }
                        className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-slate-200 bg-slate-50"
                      >
                        <option value="NEW">NEW</option>
                        <option value="CONTACTED">CONTACTED</option>
                        <option value="QUALIFIED">QUALIFIED</option>
                        <option value="CONVERTED">CONVERTED</option>
                        <option value="ARCHIVED">ARCHIVED</option>
                      </select>
                      {waClean && (
                        <a
                          href={`https://wa.me/${waClean}?text=${encodeURIComponent(`Hi ${sub.name}, thanks for reaching out to ${vendorBusinessName} via "${sub.formTitle}"!`)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-[#0d5c3a] text-white text-[11px] font-bold"
                        >
                          WhatsApp →
                        </a>
                      )}
                    </div>
                  </div>
                  {Object.keys(sub.answers || {}).length > 0 && (
                    <div className="p-2.5 rounded-lg bg-slate-50 text-[11px] text-slate-700 space-y-1">
                      {Object.entries(sub.answers).map(([k, v]) => (
                        <div key={k}>
                          <span className="font-bold capitalize">
                            {k.replace(/_/g, " ")}:
                          </span>{" "}
                          {v}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default LeadFormsBuilderTab;
