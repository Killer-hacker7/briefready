import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Cookie & Local Storage Notice — BriefReady",
  description:
    "BriefReady uses no tracking or advertising cookies and no localStorage. Learn what browser storage and hosting technologies are used.",
};

export default function CookiesPage() {
  return (
    <LegalPageShell
      title="Cookie & Local Storage Notice"
      lastUpdated="December 7, 2026"
    >
      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-[var(--text)]">
          No tracking or advertising cookies
        </h2>
        <p className="text-[var(--muted)]">
          BriefReady does <strong className="text-[var(--text)]">not</strong>{" "}
          set any cookies and does{" "}
          <strong className="text-[var(--text)]">not</strong> use any tracking,
          analytics, or advertising scripts.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-[var(--text)]">
          Browser storage
        </h2>
        <p className="text-[var(--muted)]">
          BriefReady does not currently use{" "}
          <code className="font-mono text-xs">localStorage</code> or{" "}
          <code className="font-mono text-xs">sessionStorage</code>. All
          text you paste and edit lives only in your browser tab&apos;s active
          memory and is cleared when you refresh or close the tab.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-[var(--text)]">
          Fonts &amp; hosting
        </h2>
        <p className="text-[var(--muted)]">
          Our typography (Inter and JetBrains Mono) is self-hosted by Next.js at
          build time, so your browser does not contact external font servers.
          Our hosting provider (Vercel) handles standard network requests to
          serve the site. For more information, see our{" "}
          <Link
            href="/privacy"
            className="font-medium text-[var(--accent)] underline underline-offset-2"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </section>
    </LegalPageShell>
  );
}
