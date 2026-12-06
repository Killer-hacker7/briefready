"use client";

import { AlertIcon } from "./Icons";

interface ErrorBannerProps {
  message: string;
  onRetry: () => void;
  isRetrying: boolean;
}

/**
 * Plain-language inline error banner with a Retry action. Preserves user input.
 */
export function ErrorBanner({
  message,
  onRetry,
  isRetrying,
}: ErrorBannerProps) {
  return (
    <div
      role="alert"
      className="fade-in-180 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--missing)]/30 bg-[var(--missing-bg)] px-4 py-3 text-sm text-[var(--missing)]"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2.5 break-words">
        <AlertIcon className="h-4 w-4 shrink-0" />
        <span className="font-medium">{message}</span>
      </div>
      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className="min-h-12 rounded-[8px] border border-[var(--missing)]/40 bg-[var(--surface)] px-4 py-2 text-sm font-semibold text-[var(--missing)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
      >
        Retry
      </button>
    </div>
  );
}
