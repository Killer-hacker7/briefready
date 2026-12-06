"use client";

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
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--missing)]/30 bg-[var(--missing-bg)] px-4 py-3 text-sm text-[var(--missing)]"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 break-words">
        <span aria-hidden="true" className="font-bold leading-none">
          ×
        </span>
        <span>{message}</span>
      </div>
      <button
        type="button"
        onClick={onRetry}
        disabled={isRetrying}
        className="min-h-11 rounded-lg border border-[var(--missing)]/40 bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--missing)] transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50"
      >
        Retry
      </button>
    </div>
  );
}
