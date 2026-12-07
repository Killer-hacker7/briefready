import Link from "next/link";
import { BriefReadyLogo } from "@/components/Icons";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="card-surface flex w-full max-w-md flex-col items-center gap-4 p-8 text-center">
        <BriefReadyLogo className="h-10 w-10" />
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
          404 · Page not found
        </p>
        <h1 className="text-xl font-semibold text-[var(--text)]">
          We couldn&apos;t find that page
        </h1>
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          The link may be broken or the page may have moved. Head back to the
          BriefReady workspace to analyse a client inquiry.
        </p>
        <Link
          href="/"
          className="mt-2 inline-flex min-h-12 items-center justify-center rounded-[8px] bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        >
          Back to BriefReady
        </Link>
      </div>
    </div>
  );
}
