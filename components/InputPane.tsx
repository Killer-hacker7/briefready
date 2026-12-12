"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { MAX_INPUT_CHARS, MIN_INPUT_CHARS } from "@/lib/constants";
import { DEFAULT_PROFILE_ID, PROJECT_PROFILES } from "@/lib/profiles";
import type { Item, ProfileId, Status } from "@/lib/schema";

interface InputPaneProps {
  value: string;
  onChange: (nextValue: string) => void;
  onAnalyse: () => void;
  onUseSample: () => void;
  isLoading: boolean;
  profile?: ProfileId;
  onChangeProfile?: (profile: ProfileId) => void;
  items?: readonly Item[];
  isStale?: boolean;
  activeItemId?: string | null;
  onHoverItem?: (itemId: string | null) => void;
  onSelectHighlight?: (itemId: string) => void;
}

type TextSegment =
  | { kind: "plain"; text: string; key: string }
  | { kind: "highlight"; text: string; item: Item; key: string };

function buildHighlightSegments(text: string, items: readonly Item[]): TextSegment[] {
  const ranges = items
    .filter(
      (item): item is Item & { quoteStart: number; quoteEnd: number } =>
        typeof item.quoteStart === "number" &&
        typeof item.quoteEnd === "number" &&
        item.quoteStart >= 0 &&
        item.quoteEnd > item.quoteStart &&
        item.quoteEnd <= text.length
    )
    .sort((a, b) => a.quoteStart - b.quoteStart || a.quoteEnd - b.quoteEnd);

  if (ranges.length === 0) {
    return [{ kind: "plain", text, key: "plain-0" }];
  }

  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const item of ranges) {
    const start = Math.max(item.quoteStart, cursor);
    if (start >= item.quoteEnd) {
      continue;
    }
    if (start > cursor) {
      segments.push({
        kind: "plain",
        text: text.slice(cursor, start),
        key: `plain-${cursor}-${start}`,
      });
    }
    segments.push({
      kind: "highlight",
      text: text.slice(start, item.quoteEnd),
      item,
      key: `hl-${item.id}-${start}-${item.quoteEnd}`,
    });
    cursor = item.quoteEnd;
  }

  if (cursor < text.length) {
    segments.push({
      kind: "plain",
      text: text.slice(cursor),
      key: `plain-${cursor}-end`,
    });
  }

  return segments;
}

function highlightClasses(status: Status, isActive: boolean): string {
  const activeRing = isActive
    ? "ring-2 ring-[var(--accent)] ring-offset-1 shadow-sm"
    : "hover:brightness-95";
  switch (status) {
    case "confirmed":
      return `bg-[var(--confirmed-bg)] text-[var(--confirmed)] border-b-2 border-[var(--confirmed)] ${activeRing}`;
    case "unclear":
      return `bg-[var(--unclear-bg)] text-[var(--unclear)] border-b-2 border-[var(--unclear)] ${activeRing}`;
    case "missing":
      return `bg-[var(--missing-bg)] text-[var(--missing)] border-b-2 border-[var(--missing)] ${activeRing}`;
  }
}

const SHORT_INPUT_THRESHOLD = 40;

/**
 * Client request input card with live character counter, 5,000-char limit,
 * contextual hints, and Analyse request button.
 */
export function InputPane({
  value,
  onChange,
  onAnalyse,
  onUseSample,
  isLoading,
  profile = DEFAULT_PROFILE_ID,
  onChangeProfile,
  items = [],
  isStale = false,
  activeItemId = null,
  onHoverItem,
  onSelectHighlight,
}: InputPaneProps) {
  const [editingItems, setEditingItems] = useState<readonly Item[] | null>(null);
  const highlightRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const isEditing = editingItems === items;
  const charCount = value.length;
  const trimmedLength = value.trim().length;
  const isAtLimit = charCount >= MAX_INPUT_CHARS;
  const isEmpty = trimmedLength < MIN_INPUT_CHARS;
  const isShort = !isEmpty && trimmedLength < SHORT_INPUT_THRESHOLD;

  const hasHighlights = useMemo(
    () =>
      !isStale &&
      items.some(
        (item) =>
          typeof item.quoteStart === "number" &&
          typeof item.quoteEnd === "number" &&
          item.quoteEnd > item.quoteStart &&
          item.quoteEnd <= value.length
      ),
    [items, isStale, value.length]
  );

  const showHighlightView = hasHighlights && !isEditing && !isLoading;

  useEffect(() => {
    if (!activeItemId || !showHighlightView) return;
    const el = highlightRefs.current[activeItemId];
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [activeItemId, showHighlightView]);

  const segments = useMemo(
    () => (showHighlightView ? buildHighlightSegments(value, items) : []),
    [showHighlightView, value, items]
  );

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextValue = event.target.value.slice(0, MAX_INPUT_CHARS);
    onChange(nextValue);
  };

  return (
    <section
      aria-labelledby="client-request-heading"
      className="glass-surface flex flex-col gap-2.5 rounded-[12px] p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <label
          id="client-request-heading"
          htmlFor="client-request-input"
          className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]"
        >
          Client Request
        </label>
        <div className="flex items-center gap-2">
          {hasHighlights && !isLoading && (
            <button
              type="button"
              onClick={() => setEditingItems(isEditing ? null : items)}
              className="inline-flex min-h-12 items-center rounded-[8px] px-3 text-sm font-medium text-[var(--accent)] transition-colors hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              {isEditing ? "Show highlights" : "Edit text"}
            </button>
          )}
          <button
            type="button"
            onClick={onUseSample}
            disabled={isLoading}
            className="inline-flex min-h-12 items-center rounded-[8px] px-3 text-sm font-medium text-[var(--accent)] transition-colors hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Load sample
          </button>
          <span
            aria-live="polite"
            className={`font-mono text-xs transition-colors duration-200 ${
              isAtLimit
                ? "font-semibold text-[var(--missing)]"
                : charCount >= MAX_INPUT_CHARS * 0.9
                  ? "font-medium text-[var(--unclear)]"
                  : "text-[var(--muted)]"
            }`}
          >
            {charCount}/{MAX_INPUT_CHARS}
          </span>
        </div>
      </div>

      {onChangeProfile && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label
            htmlFor="project-profile-select"
            className="text-xs font-medium text-[var(--muted)]"
          >
            Project profile
          </label>
          <select
            id="project-profile-select"
            aria-label="Project profile"
            value={profile}
            disabled={isLoading}
            onChange={(e) => onChangeProfile(e.target.value as ProfileId)}
            className="min-h-9 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--text)] focus:border-[var(--accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {PROJECT_PROFILES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      )}

      {showHighlightView ? (
        <div
          aria-label="Analysed client request with highlighted quotes"
          className="max-h-80 w-full overflow-y-auto whitespace-pre-wrap break-words rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-3 text-base leading-relaxed text-[var(--text)] md:text-sm"
        >
          {segments.map((seg) =>
            seg.kind === "plain" ? (
              <span key={seg.key}>{seg.text}</span>
            ) : (
              <button
                key={seg.key}
                ref={(el) => {
                  highlightRefs.current[seg.item.id] = el;
                }}
                type="button"
                data-quote-item-id={seg.item.id}
                onMouseEnter={() => onHoverItem?.(seg.item.id)}
                onMouseLeave={() => onHoverItem?.(null)}
                onFocus={() => onHoverItem?.(seg.item.id)}
                onBlur={() => onHoverItem?.(null)}
                onClick={() => onSelectHighlight?.(seg.item.id)}
                title={`${seg.item.label} (${seg.item.status}) — click to jump to item`}
                className={`inline cursor-pointer rounded-[4px] px-1 py-0.5 text-left font-inherit transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${highlightClasses(
                  seg.item.status,
                  activeItemId === seg.item.id
                )}`}
              >
                {seg.text}
              </button>
            )
          )}
        </div>
      ) : (
        <textarea
          id="client-request-input"
          value={value}
          onChange={handleChange}
          maxLength={MAX_INPUT_CHARS}
          rows={4}
          disabled={isLoading}
          placeholder="Paste a client email, WhatsApp message, Slack thread, or marketplace DM..."
          aria-describedby="input-limit-hint"
          className="w-full resize-y rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-3 text-base leading-relaxed text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60 md:text-sm"
        />
      )}

      {isStale && items.length > 0 && !isLoading && (
        <p className="text-xs font-medium text-[var(--unclear)]">
          Highlights cleared — text edited since last analysis.
        </p>
      )}

      <div id="input-limit-hint" className="min-h-5 text-sm">
        {isAtLimit ? (
          <p className="font-medium text-[var(--missing)]">
            Character limit reached ({MAX_INPUT_CHARS.toLocaleString()} max). Extra
            text is blocked.
          </p>
        ) : isEmpty ? (
          <p className="text-[var(--muted)]">Paste a request to begin.</p>
        ) : isShort ? (
          <p className="text-[var(--muted)]">
            Tip: Adding more detail helps produce a clearer brief.
          </p>
        ) : (
          <p className="text-[var(--muted)]">
            Unstated details will be marked{" "}
            <strong className="text-[var(--text)]">TBC</strong>, never guessed.
          </p>
        )}
      </div>

      <div className="hidden items-center justify-between gap-3 pt-1 md:flex">
        <button
          type="button"
          onClick={onAnalyse}
          disabled={isEmpty || isLoading}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-[8px] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition-[transform,opacity,background-color] duration-150 hover:opacity-95 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:bg-[var(--border)] disabled:text-[var(--muted)] disabled:active:scale-100"
        >
          {isLoading ? (
            <>
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
              />
              <span>Reading the request...</span>
            </>
          ) : (
            <span>Analyse request</span>
          )}
        </button>
      </div>

      <p className="text-xs leading-relaxed text-[var(--muted)]">
        Your text is sent to Google Gemini to generate your brief. Don&apos;t
        include passwords or sensitive personal data. By continuing you agree to
        our{" "}
        <Link
          href="/privacy"
          className="font-medium text-[var(--text)] underline underline-offset-2 hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          Privacy Policy
        </Link>{" "}
        and{" "}
        <Link
          href="/terms"
          className="font-medium text-[var(--text)] underline underline-offset-2 hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          Terms
        </Link>
        .
      </p>
    </section>
  );
}
