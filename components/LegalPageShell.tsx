import Link from "next/link";
import { BriefReadyLogo } from "./Icons";

interface LegalPageShellProps {
  title: string;
  lastUpdated: string;
  children: React.ReactNode;
}

/**
 * Shared layout shell for /privacy, /terms, and /cookies matching the main BriefReady theme.
 */
export function LegalPageShell({
  title,
  lastUpdated,
  children,
}: LegalPageShellProps) {
  return (
    <div className="relative flex flex-1 flex-col">
      <header className="glass-surface sticky top-0 z-30 border-x-0 border-t-0">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 md:px-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-[8px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            <BriefReadyLogo className="h-7 w-7 shrink-0" />
            <span className="text-base font-semibold tracking-tight text-[var(--text)]">
              BriefReady
            </span>
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-10 items-center rounded-[8px] px-3 text-sm font-medium text-[var(--accent)] transition-colors hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            &larr; Back to workspace
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 md:px-8 md:py-10">
        <article className="card-surface flex flex-col gap-6 p-6 md:p-8">
          <header className="flex flex-col gap-2 border-b border-[var(--border)] pb-5">
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)] md:text-[28px]">
              {title}
            </h1>
            <p className="text-sm text-[var(--muted)]">
              Last updated: {lastUpdated}
            </p>
          </header>
          <div className="flex flex-col gap-6 text-sm leading-relaxed text-[var(--text)]">
            {children}
          </div>
        </article>
      </main>
    </div>
  );
}
