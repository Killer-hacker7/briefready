"use client";

import Link from "next/link";
import { AlertIcon } from "@/components/Icons";

interface ErrorPageProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function ErrorPage({ reset }: ErrorPageProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div
        role="alert"
        className="card-surface flex w-full max-w-md flex-col items-center gap-4 p-8 text-center"
      >
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--missing-bg)] text-[var(--missing)]">
          <AlertIcon className="h-5 w-5" />
        </div>
        <h1 className="text-xl font-semibold text-[var(--text)]">
          Something went wrong
        </h1>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          An unexpected error occurred in the workspace. You can try reloading
          the view below.
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-12 items-center justify-center rounded-[8px] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Try again
          </button>
          <Link
            href="/"
            className="inline-flex min-h-12 items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-5 py-2.5 text-sm font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}
