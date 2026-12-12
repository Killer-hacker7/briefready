"use client";

import { useEffect, useRef } from "react";
import {
  CATEGORY_TO_GROUP,
  type Group,
  type Status,
  type TriageResponse,
} from "@/lib/schema";
import { FilterBar } from "./FilterBar";
import { ConfirmedIcon, MissingIcon, UnclearIcon } from "./Icons";
import { StatusBadge } from "./StatusBadge";

interface TriagePreviewProps {
  result: TriageResponse | null;
  isLoading: boolean;
  loadingLabel?: string | null;
  isStale?: boolean;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
  selectedStatuses?: readonly Status[];
  selectedGroups?: readonly Group[];
  onToggleStatus?: (status: Status) => void;
  onToggleGroup?: (group: Group) => void;
  onClearFilters?: () => void;
  activeItemId?: string | null;
  flashedItemId?: string | null;
  onHoverItem?: (itemId: string | null) => void;
  onSelectItem?: (itemId: string) => void;
}

const EMPTY_DEFINITIONS = [
  {
    status: "confirmed" as const,
    definition: "Explicitly stated by the client; carries an exact quote.",
  },
  {
    status: "unclear" as const,
    definition: "Subjective or open-ended wording flagged with a reason.",
  },
  {
    status: "missing" as const,
    definition: "Essential decision not mentioned at all; labelled TBC.",
  },
];

/**
 * Right-pane triage display: empty definition cards, loading skeleton,
 * or verified triage items with status summary counts.
 */
export function TriagePreview({
  result,
  isLoading,
  loadingLabel = null,
  isStale = false,
  headingRef,
  selectedStatuses = [],
  selectedGroups = [],
  onToggleStatus,
  onToggleGroup,
  onClearFilters,
  activeItemId = null,
  flashedItemId = null,
  onHoverItem,
  onSelectItem,
}: TriagePreviewProps) {
  const cardRefs = useRef<Record<string, HTMLLIElement | null>>({});

  useEffect(() => {
    if (!flashedItemId) return;
    const el = cardRefs.current[flashedItemId];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [flashedItemId]);

  const counts = result
    ? {
        confirmed: result.items.filter((i) => i.status === "confirmed").length,
        unclear: result.items.filter((i) => i.status === "unclear").length,
        missing: result.items.filter((i) => i.status === "missing").length,
      }
    : null;

  const filteredItems = result
    ? result.items.filter((item) => {
        const statusOk =
          selectedStatuses.length === 0 ||
          selectedStatuses.includes(item.status);
        const groupOk =
          selectedGroups.length === 0 ||
          selectedGroups.includes(CATEGORY_TO_GROUP[item.category]);
        return statusOk && groupOk;
      })
    : [];

  return (
    <section
      aria-labelledby="triage-heading"
      aria-live="polite"
      className="card-surface flex flex-col gap-4 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="triage-heading"
          ref={headingRef}
          tabIndex={-1}
          className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)] focus:outline-none"
        >
          Triage{result ? ` (${result.items.length} items)` : ""}
        </h2>
        {result && (
          <span className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 font-mono text-xs text-[var(--muted)]">
            Model: {result.meta.model}
            {result.meta.latencyMs > 0
              ? ` · ${(result.meta.latencyMs / 1000).toFixed(1)}s`
              : ""}
          </span>
        )}
      </div>

      {result && isStale && !isLoading && (
        <p className="rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--muted)]">
          Results are for a previous message. Click{" "}
          <strong className="text-[var(--text)]">Analyse request</strong> to
          update.
        </p>
      )}

      {isLoading ? (
        <div aria-busy="true" className="flex flex-col gap-3">
          <p className="text-sm font-medium text-[var(--muted)]">
            {loadingLabel
              ? `Reading ${loadingLabel}...`
              : "Reading the request..."}
          </p>
          {[1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="skeleton-shimmer h-20 rounded-[12px] border border-[var(--border)] bg-[var(--bg)]"
            />
          ))}
        </div>
      ) : !result ? (
        <div className="flex flex-col gap-3">
          <div className="grid gap-3">
            {EMPTY_DEFINITIONS.map((entry) => (
              <div
                key={entry.status}
                className="flex flex-col gap-1.5 rounded-[12px] border border-[var(--border)] bg-[var(--bg)] p-4"
              >
                <div>
                  <StatusBadge status={entry.status} />
                </div>
                <p className="text-sm leading-relaxed text-[var(--text)]">
                  {entry.definition}
                </p>
              </div>
            ))}
          </div>
          <p className="text-sm text-[var(--muted)]">
            Unknown details are marked{" "}
            <strong className="text-[var(--text)]">TBC</strong> and never
            guessed.
          </p>
        </div>
      ) : (
        <div
          className={`fade-in-180 flex flex-col gap-4 transition-opacity duration-150 ${
            isStale ? "opacity-60" : ""
          }`}
        >
          {counts && (
            <div
              aria-label="Triage status summary"
              className="glass-surface flex flex-wrap items-center gap-2 rounded-[12px] p-2.5"
            >
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--confirmed-bg)] px-3 py-1 text-xs font-semibold text-[var(--confirmed)]">
                <ConfirmedIcon className="h-3.5 w-3.5 shrink-0" />
                <span>Confirmed:</span>
                <span className="font-mono">{counts.confirmed}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--unclear-bg)] px-3 py-1 text-xs font-semibold text-[var(--unclear-text)]">
                <UnclearIcon className="h-3.5 w-3.5 shrink-0" />
                <span>Unclear:</span>
                <span className="font-mono">{counts.unclear}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--missing-bg)] px-3 py-1 text-xs font-semibold text-[var(--missing)]">
                <MissingIcon className="h-3.5 w-3.5 shrink-0" />
                <span>Missing:</span>
                <span className="font-mono">{counts.missing}</span>
              </span>
            </div>
          )}

          {onToggleStatus && onToggleGroup && onClearFilters && (
            <FilterBar
              items={result.items}
              selectedStatuses={selectedStatuses}
              selectedGroups={selectedGroups}
              onToggleStatus={onToggleStatus}
              onToggleGroup={onToggleGroup}
              onClear={onClearFilters}
            />
          )}

          {filteredItems.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-4 py-8 text-center">
              <p className="text-sm font-medium text-[var(--text)]">
                No items match these filters
              </p>
              {onClearFilters && (
                <button
                  type="button"
                  onClick={onClearFilters}
                  className="inline-flex min-h-9 items-center rounded-[8px] px-3 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--surface)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <ul className="flex flex-col gap-3">
              {filteredItems.map((item, index) => {
                const isActive = activeItemId === item.id;
                const isFlashed = flashedItemId === item.id;
                const hasOffset =
                  typeof item.quoteStart === "number" &&
                  typeof item.quoteEnd === "number";

                const statusBorder =
                  item.status === "confirmed"
                    ? "border-l-4 border-l-[var(--confirmed)]"
                    : item.status === "unclear"
                      ? "border-l-4 border-l-[var(--unclear)]"
                      : "border-l-4 border-l-[var(--missing)]";

                return (
                  <li
                    key={item.id}
                    ref={(el) => {
                      cardRefs.current[item.id] = el;
                    }}
                    tabIndex={hasOffset ? 0 : undefined}
                    onMouseEnter={() => {
                      if (hasOffset) onHoverItem?.(item.id);
                    }}
                    onMouseLeave={() => {
                      if (hasOffset) onHoverItem?.(null);
                    }}
                    onClick={() => {
                      if (hasOffset) onSelectItem?.(item.id);
                    }}
                    onKeyDown={(event) => {
                      if (
                        hasOffset &&
                        (event.key === "Enter" || event.key === " ")
                      ) {
                        event.preventDefault();
                        onSelectItem?.(item.id);
                      }
                    }}
                    style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
                    className={`triage-card-enter flex flex-col gap-2 rounded-2xl border p-4 transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] ${statusBorder} ${
                      hasOffset ? "cursor-pointer" : ""
                    } ${
                      isFlashed
                        ? "border-[var(--primary)] bg-[var(--bg)] ring-2 ring-[var(--primary)]"
                        : isActive
                          ? "border-[var(--primary)] bg-[var(--surface)]"
                          : "border-[var(--border)] bg-[var(--surface)]"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-[var(--text)]">
                        {item.label}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>
                    {item.quote ? (
                      <blockquote className="break-words border-l-2 border-[var(--border)] pl-3 font-mono text-xs leading-relaxed text-[var(--text)]">
                        &ldquo;{item.quote}&rdquo;
                      </blockquote>
                    ) : null}
                    {item.reason ? (
                      <p className="break-words text-sm leading-relaxed text-[var(--muted)]">
                        {item.status === "missing"
                          ? `TBC — ${item.reason}`
                          : item.reason}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
