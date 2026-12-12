"use client";

import { CATEGORY_TO_GROUP, type Group, type Item, type Status } from "@/lib/schema";

interface FilterBarProps {
  items: readonly Item[];
  selectedStatuses: readonly Status[];
  selectedGroups: readonly Group[];
  onToggleStatus: (status: Status) => void;
  onToggleGroup: (group: Group) => void;
  onClear: () => void;
}

const STATUS_OPTIONS: readonly { value: Status; label: string }[] = [
  { value: "confirmed", label: "Confirmed" },
  { value: "unclear", label: "Unclear" },
  { value: "missing", label: "Missing" },
];

const GROUP_OPTIONS: readonly Group[] = [
  "Deliverables",
  "Timeline",
  "Assets",
  "Technical Scope",
  "Other",
];

function statusPillClasses(status: Status, active: boolean): string {
  if (!active) {
    return "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--bg)] hover:text-[var(--text)]";
  }
  switch (status) {
    case "confirmed":
      return "border-[var(--confirmed)] bg-[var(--confirmed-bg)] text-[var(--confirmed)]";
    case "unclear":
      return "border-[var(--unclear)] bg-[var(--unclear-bg)] text-[var(--unclear)]";
    case "missing":
      return "border-[var(--missing)] bg-[var(--missing-bg)] text-[var(--missing)]";
  }
}

/**
 * Filter bar with Status and Group pills (AND-combined), live item counts,
 * and a Clear filters button.
 */
export function FilterBar({
  items,
  selectedStatuses,
  selectedGroups,
  onToggleStatus,
  onToggleGroup,
  onClear,
}: FilterBarProps) {
  const hasFilters = selectedStatuses.length > 0 || selectedGroups.length > 0;

  return (
    <div
      aria-label="Filter triage items"
      className="flex flex-col gap-2.5 rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by status">
          {STATUS_OPTIONS.map(({ value, label }) => {
            const count = items.filter((item) => item.status === value).length;
            const active = selectedStatuses.includes(value);
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => onToggleStatus(value)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${statusPillClasses(
                  value,
                  active
                )}`}
              >
                <span>{label}</span>
                <span className="font-mono opacity-80">{count}</span>
              </button>
            );
          })}
        </div>

        {hasFilters && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex min-h-9 items-center rounded-[8px] px-2.5 text-xs font-medium text-[var(--accent)] transition-colors hover:bg-[var(--surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Clear filters
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by group">
        {GROUP_OPTIONS.map((group) => {
          const count = items.filter(
            (item) => CATEGORY_TO_GROUP[item.category] === group
          ).length;
          const active = selectedGroups.includes(group);
          return (
            <button
              key={group}
              type="button"
              aria-pressed={active}
              onClick={() => onToggleGroup(group)}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                active
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:bg-[var(--bg)] hover:text-[var(--text)]"
              }`}
            >
              <span>{group}</span>
              <span className="font-mono opacity-80">{count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
