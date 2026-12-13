import Link from "next/link";

/**
 * Site-wide footer rendered across all pages (including legal pages and 404/error views).
 */
export function SiteFooter() {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-5 pb-24 md:pb-5">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-3 px-4 text-center sm:flex-row sm:text-left md:px-8">
        <p className="text-sm text-[var(--muted)]">
          Saved locally in your browser. Inquiries are only sent to AI when you click Analyse.
        </p>
        <nav
          aria-label="Legal and privacy links"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm"
        >
          <Link
            href="/privacy"
            className="rounded-[6px] px-1.5 py-1 text-[var(--muted)] transition-colors hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Privacy
          </Link>
          <Link
            href="/terms"
            className="rounded-[6px] px-1.5 py-1 text-[var(--muted)] transition-colors hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Terms
          </Link>
          <Link
            href="/cookies"
            className="rounded-[6px] px-1.5 py-1 text-[var(--muted)] transition-colors hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
          >
            Cookies
          </Link>
        </nav>
      </div>
    </footer>
  );
}
