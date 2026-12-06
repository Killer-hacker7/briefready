"use client";

import { CheckIcon } from "./Icons";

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
      className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex justify-center sm:inset-x-auto sm:right-6 sm:justify-end md:top-16 md:bottom-auto"
    >
      {message ? (
        <div
          key={message}
          role="status"
          className="glass-toast toast-motion inline-flex items-center gap-2 rounded-[8px] px-4 py-2.5 text-sm font-medium text-white"
        >
          <CheckIcon className="h-4 w-4 shrink-0 text-[var(--confirmed-bg)]" />
          <span>{message}</span>
        </div>
      ) : null}
    </div>
  );
}
