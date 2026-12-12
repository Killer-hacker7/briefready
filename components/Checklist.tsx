"use client";

import { useEffect, useRef, useState } from "react";
import type { ChecklistEntry, ChecklistOwner } from "@/lib/schema";

interface ChecklistProps {
  entries: ChecklistEntry[];
  onToggle: (id: string) => void;
  onAdd: (owner: ChecklistOwner, text: string) => void;
  onRemove: (id: string) => void;
  activeItemId?: string | null;
  flashedItemId?: string | null;
  onHoverItem?: (itemId: string | null) => void;
  onSelectItem?: (itemId: string) => void;
}

interface ChecklistGroupProps {
  title: string;
  owner: ChecklistOwner;
  entries: ChecklistEntry[];
  onToggle: (id: string) => void;
  onAdd: (owner: ChecklistOwner, text: string) => void;
  onRemove: (id: string) => void;
  activeItemId?: string | null;
  flashedItemId?: string | null;
  onHoverItem?: (itemId: string | null) => void;
  onSelectItem?: (itemId: string) => void;
}

function ChecklistGroup({
  title,
  owner,
  entries,
  onToggle,
  onAdd,
  onRemove,
  activeItemId = null,
  flashedItemId = null,
  onHoverItem,
  onSelectItem,
}: ChecklistGroupProps) {
  const [draft, setDraft] = useState("");
  const rowRefs = useRef<Record<string, HTMLLIElement | null>>({});

  useEffect(() => {
    if (!flashedItemId) return;
    const matched = entries.find((e) => e.itemIds.includes(flashedItemId));
    if (matched && rowRefs.current[matched.id]) {
      rowRefs.current[matched.id]?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [flashedItemId, entries]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) {
      return;
    }
    onAdd(owner, trimmed);
    setDraft("");
  };

  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
          {title}
        </h3>
        <span className="font-mono text-xs text-[var(--muted)]">
          {entries.filter((item) => item.done).length}/{entries.length}
        </span>
      </div>

      {entries.length === 0 ? (
        <p className="text-sm text-[var(--muted)]">No items yet.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {entries.map((entry) => {
            const linkedItemId = entry.itemIds[0] ?? null;
            const isActive =
              activeItemId !== null && entry.itemIds.includes(activeItemId);
            const isFlashed =
              flashedItemId !== null && entry.itemIds.includes(flashedItemId);

            return (
              <li
                key={entry.id}
                ref={(el) => {
                  rowRefs.current[entry.id] = el;
                }}
                onMouseEnter={() => {
                  if (linkedItemId) onHoverItem?.(linkedItemId);
                }}
                onMouseLeave={() => {
                  if (linkedItemId) onHoverItem?.(null);
                }}
                onClick={() => {
                  if (linkedItemId) onSelectItem?.(linkedItemId);
                }}
                className={`flex items-start justify-between gap-2 rounded-[8px] border px-3 py-2 transition-all ${
                  isFlashed
                    ? "border-[var(--accent)] bg-[var(--bg)] ring-2 ring-[var(--accent)]"
                    : isActive
                      ? "border-[var(--accent)] bg-[var(--surface)]"
                      : "border-[var(--border)] bg-[var(--surface)]"
                }`}
              >
                <label className="flex min-h-12 flex-1 cursor-pointer items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={entry.done}
                    onChange={() => onToggle(entry.id)}
                    className="h-5 w-5 shrink-0 rounded border-[var(--border)] accent-[var(--accent)]"
                  />
                  <span
                    className={`break-words ${
                      entry.done
                        ? "text-[var(--muted)] line-through"
                        : "text-[var(--text)]"
                    }`}
                  >
                    {entry.text}
                  </span>
                </label>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    onRemove(entry.id);
                  }}
                  aria-label={`Remove "${entry.text}"`}
                  className="min-h-12 shrink-0 rounded-[8px] px-3 py-2 text-xs font-medium text-[var(--muted)] transition-colors hover:bg-[var(--bg)] hover:text-[var(--missing)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  Remove
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="flex w-full min-w-0 gap-2 pt-1">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Add to ${title.toLowerCase()}...`}
          aria-label={`Add item to ${title}`}
          className="min-h-12 min-w-0 flex-1 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-base text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--accent)] md:text-sm"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          className="min-h-12 shrink-0 rounded-[8px] bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:bg-[var(--border)] disabled:text-[var(--muted)]"
        >
          Add
        </button>
      </form>
    </div>
  );
}

/**
 * Two-group deliverables checklist: "You deliver" (builder) and "Client provides" (client).
 */
export function Checklist({
  entries,
  onToggle,
  onAdd,
  onRemove,
  activeItemId = null,
  flashedItemId = null,
  onHoverItem,
  onSelectItem,
}: ChecklistProps) {
  const builderItems = entries.filter((item) => item.owner === "builder");
  const clientItems = entries.filter((item) => item.owner === "client");

  return (
    <div className="grid gap-4">
      <ChecklistGroup
        title="You deliver"
        owner="builder"
        entries={builderItems}
        onToggle={onToggle}
        onAdd={onAdd}
        onRemove={onRemove}
        activeItemId={activeItemId}
        flashedItemId={flashedItemId}
        onHoverItem={onHoverItem}
        onSelectItem={onSelectItem}
      />
      <ChecklistGroup
        title="Client provides"
        owner="client"
        entries={clientItems}
        onToggle={onToggle}
        onAdd={onAdd}
        onRemove={onRemove}
        activeItemId={activeItemId}
        flashedItemId={flashedItemId}
        onHoverItem={onHoverItem}
        onSelectItem={onSelectItem}
      />
    </div>
  );
}
