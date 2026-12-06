"use client";

interface ToastProps {
  message: string | null;
}

/**
 * Accessible polite live-region toast notification for copy feedback.
 */
export function Toast({ message }: ToastProps) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-4 bottom-36 z-50 flex justify-center sm:inset-x-auto sm:right-6 sm:justify-end md:bottom-4"
    >
      {message ? (
        <div
          role="status"
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--text)] px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          <span aria-hidden="true" className="text-[var(--confirmed-bg)]">
            ✓
          </span>
          <span>{message}</span>
        </div>
      ) : null}
    </div>
  );
}
