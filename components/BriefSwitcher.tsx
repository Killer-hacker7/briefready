"use client";

import { useState } from "react";
import {
  BRIEF_LIMIT_MESSAGE,
  MAX_BRIEFS,
  type SavedBriefEntry,
} from "@/lib/storage";

interface BriefSwitcherProps {
  briefs: readonly SavedBriefEntry[];
  activeBriefId: string;
  disabled?: boolean;
  onSelect: (id: string) => void;
  onNew: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
}

/**
 * Tab strip for switching between up to 5 locally saved briefs, with
 * New (enforcing the 5-brief limit), Rename, and Delete (with confirm).
 */
export function BriefSwitcher({
  briefs,
  activeBriefId,
  disabled = false,
  onSelect,
  onNew,
  onRename,
  onDelete,
}: BriefSwitcherProps) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [limitNotice, setLimitNotice] = useState(false);

  const activeBrief =
    briefs.find((b) => b.id === activeBriefId) ?? briefs[0] ?? null;
  const isAtLimit = briefs.length >= MAX_BRIEFS;

  const handleNewClick = () => {
    setConfirmDeleteId(null);
    setRenamingId(null);
    if (isAtLimit) {
      setLimitNotice(true);
      return;
    }
    setLimitNotice(false);
    onNew();
  };

  const startRename = () => {
    if (!activeBrief) return;
    setConfirmDeleteId(null);
    setLimitNotice(false);
    setRenamingId(activeBrief.id);
    setDraftTitle(activeBrief.title);
  };

  const commitRename = (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!renamingId) return;
    const trimmed = draftTitle.trim();
    if (trimmed) {
      onRename(renamingId, trimmed);
    }
    setRenamingId(null);
    setDraftTitle("");
  };

  const handleSelect = (id: string) => {
    setConfirmDeleteId(null);
    setRenamingId(null);
    setLimitNotice(false);
    onSelect(id);
  };

  const handleConfirmDelete = (id: string) => {
    setConfirmDeleteId(null);
    setLimitNotice(false);
    onDelete(id);
  };

  return (
    <section
      aria-label="Saved briefs"
      className="glass-surface flex flex-col gap-2.5 rounded-[12px] p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          role="tablist"
          aria-label="Saved leads"
          className="flex flex-wrap items-center gap-1.5"
        >
          {briefs.map((entry, idx) => {
            const isActive = entry.id === activeBriefId;
            return (
              <button
                key={entry.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                disabled={disabled}
                onClick={() => handleSelect(entry.id)}
                title={entry.title}
                className={`inline-flex min-h-9 max-w-[200px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 ${
                  isActive
                    ? "border-[var(--accent)] bg-[var(--accent)] font-semibold text-white"
                    : "border-[var(--border)] bg-[var(--surface)] font-medium text-[var(--text)] hover:bg-[var(--bg)]"
                }`}
              >
                <span className="font-mono text-[11px] opacity-75">
                  #{idx + 1}
                </span>
                <span className="truncate">{entry.title}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-xs text-[var(--muted)]">
            {briefs.length}/{MAX_BRIEFS}
          </span>
          <button
            type="button"
            disabled={disabled}
            onClick={handleNewClick}
            className="inline-flex min-h-9 items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            + New
          </button>
          {activeBrief && renamingId !== activeBrief.id && (
            <button
              type="button"
              disabled={disabled}
              onClick={startRename}
              className="inline-flex min-h-9 items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Rename
            </button>
          )}
          {activeBrief && confirmDeleteId !== activeBrief.id && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setRenamingId(null);
                setLimitNotice(false);
                setConfirmDeleteId(activeBrief.id);
              }}
              className="inline-flex min-h-9 items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--bg)] hover:text-[var(--missing)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Delete
            </button>
          )}
        </div>
      </div>

      {renamingId && (
        <form
          onSubmit={commitRename}
          className="flex flex-wrap items-center gap-2 pt-0.5"
        >
          <input
            type="text"
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            maxLength={60}
            autoFocus
            aria-label="New brief title"
            placeholder="Brief title..."
            className="min-h-9 min-w-0 flex-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={!draftTitle.trim()}
            className="inline-flex min-h-9 items-center rounded-[8px] bg-[var(--accent)] px-3 text-xs font-semibold text-white hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setRenamingId(null)}
            className="inline-flex min-h-9 items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text)] hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Cancel
          </button>
        </form>
      )}

      {confirmDeleteId && activeBrief && (
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <span className="text-xs font-medium text-[var(--muted)]">
            Delete &ldquo;{activeBrief.title}&rdquo;?
          </span>
          <button
            type="button"
            onClick={() => handleConfirmDelete(confirmDeleteId)}
            className="inline-flex min-h-9 items-center rounded-[8px] border border-[var(--missing)] bg-[var(--missing-bg)] px-3 text-xs font-semibold text-[var(--missing)] hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Confirm delete
          </button>
          <button
            type="button"
            onClick={() => setConfirmDeleteId(null)}
            className="inline-flex min-h-9 items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text)] hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Cancel
          </button>
        </div>
      )}

      {limitNotice && isAtLimit && (
        <p role="status" className="text-xs font-medium text-[var(--unclear)]">
          {BRIEF_LIMIT_MESSAGE}
        </p>
      )}
    </section>
  );
}
