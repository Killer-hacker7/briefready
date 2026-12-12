"use client";

import { useState } from "react";
import type { Brief } from "@/lib/schema";
import { MissingIcon } from "./Icons";

interface BriefEditorProps {
  brief: Brief;
  onUpdateSummary: (summary: string) => void;
  onUpdateField: (key: string, value: string) => void;
}

/**
 * Editable project brief with clickable red-tinted TBC chips for unstated fields.
 */
export function BriefEditor({
  brief,
  onUpdateSummary,
  onUpdateField,
}: BriefEditorProps) {
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [tbcDraft, setTbcDraft] = useState("");

  const startEditingTbc = (key: string) => {
    setEditingKey(key);
    setTbcDraft("");
  };

  const handleFieldBlur = (key: string, currentValue: string, wasTbc: boolean) => {
    if (!currentValue.trim()) {
      if (!wasTbc) {
        onUpdateField(key, "TBC");
      }
    }
    setEditingKey(null);
    setTbcDraft("");
  };

  return (
    <div data-undo-scope="true" className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="brief-project-summary"
          className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]"
        >
          Project Summary
        </label>
        <textarea
          id="brief-project-summary"
          value={brief.projectSummary}
          onChange={(e) => onUpdateSummary(e.target.value)}
          rows={3}
          className="w-full resize-y rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3 text-base leading-relaxed text-[var(--text)] focus:border-[var(--accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--accent)] md:text-sm"
        />
      </div>

      <dl className="grid gap-3">
        {brief.fields.map((field) => {
          const isTbc = field.value.trim().toUpperCase() === "TBC";
          const isEditing = editingKey === field.key;

          return (
            <div
              key={field.key}
              className="flex flex-col gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3"
            >
              <dt>
                <label
                  htmlFor={`brief-field-${field.key}`}
                  className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]"
                >
                  {field.label}
                </label>
              </dt>
              <dd>
                {isTbc && !isEditing ? (
                  <button
                    type="button"
                    aria-label={`${field.label}: TBC, tap to edit`}
                    onClick={() => startEditingTbc(field.key)}
                    className="inline-flex min-h-12 items-center gap-1.5 rounded-full bg-[var(--missing-bg)] px-3.5 py-2 text-xs font-semibold text-[var(--missing)] transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    title="Click to replace TBC with confirmed details"
                  >
                    <MissingIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>TBC</span>
                    <span className="font-normal">· Tap to edit</span>
                  </button>
                ) : (
                  <textarea
                    id={`brief-field-${field.key}`}
                    aria-label={field.label}
                    rows={2}
                    autoFocus={isEditing}
                    value={isTbc && isEditing ? tbcDraft : field.value}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      if (isTbc && isEditing) {
                        setTbcDraft(nextVal);
                        if (nextVal.trim().length > 0) {
                          onUpdateField(field.key, nextVal);
                        }
                      } else {
                        onUpdateField(field.key, nextVal);
                      }
                    }}
                    onBlur={(e) =>
                      handleFieldBlur(field.key, e.target.value, isTbc)
                    }
                    placeholder="Enter confirmed detail or leave blank for TBC"
                    className="min-h-12 w-full resize-y rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-base leading-relaxed text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--accent)] md:text-sm"
                  />
                )}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}
