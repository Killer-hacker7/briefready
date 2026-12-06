"use client";

import { useState } from "react";
import type { Brief } from "@/lib/schema";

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

  const startEditingTbc = (key: string) => {
    setEditingKey(key);
    onUpdateField(key, "");
  };

  const handleFieldBlur = (key: string, currentValue: string) => {
    if (!currentValue.trim()) {
      onUpdateField(key, "TBC");
    }
    setEditingKey(null);
  };

  return (
    <div className="flex flex-col gap-4">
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
          rows={2}
          className="w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--bg)] p-2.5 text-base leading-relaxed text-[var(--text)] focus:border-[var(--accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--accent)] md:text-sm"
        />
      </div>

      <dl className="grid gap-3 sm:grid-cols-2">
        {brief.fields.map((field) => {
          const isTbc = field.value.trim().toUpperCase() === "TBC";
          const isEditing = editingKey === field.key;

          return (
            <div
              key={field.key}
              className="flex flex-col gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3"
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
                    onClick={() => startEditingTbc(field.key)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-[var(--missing-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--missing)] transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    title="Click to replace TBC with confirmed details"
                  >
                    <span aria-hidden="true">×</span>
                    <span>TBC</span>
                    <span className="font-normal opacity-80">· Click to edit</span>
                  </button>
                ) : (
                  <input
                    id={`brief-field-${field.key}`}
                    type="text"
                    autoFocus={isEditing}
                    value={field.value}
                    onChange={(e) => onUpdateField(field.key, e.target.value)}
                    onBlur={(e) => handleFieldBlur(field.key, e.target.value)}
                    placeholder="Enter confirmed detail or leave blank for TBC"
                    className="min-h-11 w-full rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-2 text-base text-[var(--text)] focus:border-[var(--accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--accent)] md:text-sm"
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
