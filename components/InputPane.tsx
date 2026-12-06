"use client";

import { MAX_INPUT_CHARS, MIN_INPUT_CHARS } from "@/lib/constants";

interface InputPaneProps {
  value: string;
  onChange: (nextValue: string) => void;
  onAnalyse: () => void;
  onUseSample: () => void;
  isLoading: boolean;
}

const SHORT_INPUT_THRESHOLD = 40;

/**
 * Client request input pane with live character counter, 5,000-char hard stop,
 * and Analyse request action.
 */
export function InputPane({
  value,
  onChange,
  onAnalyse,
  onUseSample,
  isLoading,
}: InputPaneProps) {
  const charCount = value.length;
  const trimmedLength = value.trim().length;
  const isAtLimit = charCount >= MAX_INPUT_CHARS;
  const isEmpty = trimmedLength < MIN_INPUT_CHARS;
  const isShort = !isEmpty && trimmedLength < SHORT_INPUT_THRESHOLD;

  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const nextValue = event.target.value.slice(0, MAX_INPUT_CHARS);
    onChange(nextValue);
  };

  return (
    <section
      aria-labelledby="client-request-heading"
      className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <label
          id="client-request-heading"
          htmlFor="client-request-input"
          className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]"
        >
          Client Request
        </label>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onUseSample}
            disabled={isLoading}
            className="inline-flex min-h-11 items-center px-2 text-xs font-medium text-[var(--accent)] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:opacity-50"
          >
            Load sample
          </button>
          <span
            aria-live="polite"
            className={`font-mono text-xs ${
              isAtLimit ? "font-semibold text-[var(--missing)]" : "text-[var(--muted)]"
            }`}
          >
            {charCount}/{MAX_INPUT_CHARS}
          </span>
        </div>
      </div>

      <textarea
        id="client-request-input"
        value={value}
        onChange={handleChange}
        maxLength={MAX_INPUT_CHARS}
        rows={10}
        disabled={isLoading}
        placeholder="Paste a client email, WhatsApp message, Slack thread, or marketplace DM..."
        aria-describedby="input-limit-hint"
        className="w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 text-base leading-relaxed text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60 md:text-sm"
      />

      <div id="input-limit-hint" className="min-h-5 text-xs">
        {isAtLimit ? (
          <p className="text-[var(--missing)]">
            Character limit reached ({MAX_INPUT_CHARS.toLocaleString()} max). Extra
            text is blocked.
          </p>
        ) : isShort ? (
          <p className="text-[var(--muted)]">
            Tip: Adding more detail helps produce a clearer brief.
          </p>
        ) : (
          <p className="text-[var(--muted)]">
            Unstated details will be flagged as{" "}
            <strong className="text-[var(--text)]">TBC</strong>, never invented.
          </p>
        )}
      </div>

      <div className="flex items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={onAnalyse}
          disabled={isEmpty || isLoading}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {isLoading ? (
            <>
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
              />
              <span>Reading the request…</span>
            </>
          ) : (
            <span>Analyse request</span>
          )}
        </button>
      </div>
    </section>
  );
}
