"use client";

import type { TriageResponse } from "@/lib/schema";
import { StatusBadge } from "./StatusBadge";

interface TriagePreviewProps {
  result: TriageResponse | null;
  isLoading: boolean;
  loadingLabel?: string | null;
  isStale?: boolean;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}

/**
 * Right-pane triage display: empty state, loading skeleton, or verified items.
 */
export function TriagePreview({
  result,
  isLoading,
  loadingLabel = null,
  isStale = false,
  headingRef,
}: TriagePreviewProps) {
  return (
    <section
      aria-labelledby="triage-heading"
      className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
    >
      <div className="flex items-center justify-between gap-2">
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
        <p className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-xs text-[var(--muted)]">
          Results are for a previous message. Click{" "}
          <strong className="text-[var(--text)]">Analyse request</strong> to
          update.
        </p>
      )}

      {isLoading ? (
        <div aria-busy="true" className="flex flex-col gap-3">
          <p className="text-sm text-[var(--muted)]">
            {loadingLabel ? `Reading ${loadingLabel}…` : "Reading the request…"}
          </p>
          {[1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="h-20 animate-pulse rounded-lg border border-[var(--border)] bg-[var(--bg)]"
            />
          ))}
        </div>
      ) : !result ? (
        <div className="flex flex-col gap-3 rounded-lg border border-dashed border-[var(--border)] bg-[var(--bg)] p-4 text-sm text-[var(--muted)]">
          <p>
            Paste a client inquiry (or click{" "}
            <strong className="text-[var(--text)]">Load sample</strong>) and
            press <strong className="text-[var(--text)]">Analyse request</strong>.
          </p>
          <ul className="flex flex-col gap-2 text-xs">
            <li className="flex items-center gap-2">
              <StatusBadge status="confirmed" />
              <span>Explicitly stated in the client&apos;s words</span>
            </li>
            <li className="flex items-center gap-2">
              <StatusBadge status="unclear" />
              <span>Subjective or ambiguous wording needing alignment</span>
            </li>
            <li className="flex items-center gap-2">
              <StatusBadge status="missing" />
              <span>Not mentioned — marked TBC instead of guessed</span>
            </li>
          </ul>
        </div>
      ) : (
        <ul
          className={`flex flex-col gap-2 transition-opacity ${
            isStale ? "opacity-60" : ""
          }`}
        >
          {result.items.map((item) => (
            <li
              key={item.id}
              className="flex flex-col gap-1.5 rounded-lg border border-[var(--border)] p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-[var(--text)]">
                  {item.label}
                </span>
                <StatusBadge status={item.status} />
              </div>
              {item.quote ? (
                <blockquote className="break-words border-l-2 border-[var(--border)] pl-2.5 font-mono text-xs text-[var(--muted)]">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
              ) : null}
              {item.reason ? (
                <p className="break-words text-xs text-[var(--muted)]">
                  {item.status === "missing" ? `TBC — ${item.reason}` : item.reason}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
