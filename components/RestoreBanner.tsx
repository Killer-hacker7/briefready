"use client";

interface RestoreBannerProps {
  visible: boolean;
  isLoading: boolean;
  onStartNewBrief: () => void;
  onDismiss: () => void;
}

/**
 * Slim, accessible sunset-coral banner shown when saved brief data is
 * restored from localStorage on page load.
 */
export function RestoreBanner({
  visible,
  isLoading,
  onStartNewBrief,
  onDismiss,
}: RestoreBannerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-hidden={!visible}
      className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
        visible
          ? "grid-rows-[1fr] opacity-100"
          : "pointer-events-none grid-rows-[0fr] opacity-0"
      }`}
    >
      <div className="overflow-hidden">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--peach)] bg-[linear-gradient(90deg,rgba(255,225,209,0.55)_0%,rgba(255,248,243,0.95)_100%)] px-4 py-2 text-xs text-[var(--text)]">
          <p className="font-medium">
            Welcome back. We restored your last brief from this browser.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              tabIndex={visible ? 0 : -1}
              disabled={!visible || isLoading}
              onClick={onStartNewBrief}
              className="inline-flex min-h-11 items-center rounded-[8px] bg-[var(--primary)] px-3.5 text-xs font-semibold text-white transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:opacity-50"
            >
              Start new brief
            </button>
            <button
              type="button"
              tabIndex={visible ? 0 : -1}
              disabled={!visible}
              onClick={onDismiss}
              className="inline-flex min-h-11 items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--muted)] transition-colors hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
