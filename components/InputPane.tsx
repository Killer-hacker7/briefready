"use client";

import Link from "next/link";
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
 * Client request input card with live character counter, 5,000-char limit,
 * contextual hints, and Analyse request button.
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
      className="glass-surface flex flex-col gap-3 rounded-[12px] p-5"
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

      <textarea
        id="client-request-input"
        value={value}
        onChange={handleChange}
        maxLength={MAX_INPUT_CHARS}
        rows={10}
        disabled={isLoading}
        placeholder="Paste a client email, WhatsApp message, Slack thread, or marketplace DM..."
        aria-describedby="input-limit-hint"
        className="w-full resize-y rounded-[8px] border border-[var(--border)] bg-[var(--surface)] p-3 text-base leading-relaxed text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60 md:text-sm"
      />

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
