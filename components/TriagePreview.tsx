"use client";

import type { TriageResponse } from "@/lib/schema";
import { ConfirmedIcon, MissingIcon, UnclearIcon } from "./Icons";
import { StatusBadge } from "./StatusBadge";

interface TriagePreviewProps {
  result: TriageResponse | null;
  isLoading: boolean;
  loadingLabel?: string | null;
  isStale?: boolean;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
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
}: TriagePreviewProps) {
  const counts = result
    ? {
        confirmed: result.items.filter((i) => i.status === "confirmed").length,
        unclear: result.items.filter((i) => i.status === "unclear").length,
        missing: result.items.filter((i) => i.status === "missing").length,
      }
    : null;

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
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--unclear-bg)] px-3 py-1 text-xs font-semibold text-[var(--unclear)]">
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

          <ul className="flex flex-col gap-3">
            {result.items.map((item, index) => (
              <li
                key={item.id}
                style={{ animationDelay: `${Math.min(index, 12) * 40}ms` }}
                className="triage-card-enter flex flex-col gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] p-4"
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
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
