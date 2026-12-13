import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Cookie & Local Storage Notice — BriefReady",
  description:
    "BriefReady uses no tracking or advertising cookies and stores up to 5 briefs locally in your browser's localStorage under briefready:v1.",
  alternates: {
    canonical: "/cookies",
  },
};

export default function CookiesPage() {
  return (
    <LegalPageShell
      title="Cookie & Local Storage Notice"
      lastUpdated="December 13, 2026"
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
          Browser storage (localStorage)
        </h2>
        <p className="text-[var(--muted)]">
          BriefReady stores up to 5 saved briefs, your drafts, edited brief
          fields, checklist state, active filters, and selected project profile
          in your browser&apos;s{" "}
          <code className="font-mono text-xs">localStorage</code> under the key{" "}
          <code className="font-mono text-xs">briefready:v1</code>. This data
          stays on your device and is never sent to our servers, except for the
          inquiry text you explicitly submit for analysis.
        </p>
        <p className="text-[var(--muted)]">
          You can clear your saved brief at any time by clicking{" "}
          <strong className="text-[var(--text)]">Start new brief</strong>,
          deleting individual briefs in the saved briefs bar, or clearing site
          data in your browser settings.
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
