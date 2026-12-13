import type { Metadata } from "next";
import Link from "next/link";
import { LegalPageShell } from "@/components/LegalPageShell";

export const metadata: Metadata = {
  title: "Privacy Policy — BriefReady",
  description:
    "How BriefReady handles the client inquiries you paste, what third parties process your text, and your rights under India's DPDP Act 2023.",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPage() {
  return (
    <LegalPageShell title="Privacy Policy" lastUpdated="December 13, 2026">
      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-[var(--text)]">
          1. Who we are
        </h2>
        <p className="text-[var(--muted)]">
          BriefReady is operated by{" "}
          <strong className="text-[var(--text)]">Team Elite Techies</strong>{" "}
          (a student hackathon project built in India). If you have any
          questions about this Privacy Policy or how your data is handled, you
          can reach us at{" "}
          <a
            href="mailto:www.gagan2008@gmail.com"
            className="font-medium text-[var(--accent)] underline underline-offset-2"
          >
            www.gagan2008@gmail.com
          </a>
          .
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-[var(--text)]">
          2. What data we collect
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-[var(--muted)]">
          <li>
            <strong className="text-[var(--text)]">Submitted inquiry text:</strong>{" "}
            The message you paste into the Client Request box (up to 5,000
            characters). Depending on what you paste, this may include names,
            email addresses, phone numbers, or business details.
          </li>
          <li>
            <strong className="text-[var(--text)]">Technical &amp; hosting logs:</strong>{" "}
            Our hosting provider (Vercel) automatically processes standard
            technical request data such as your IP address, browser type, and
            request timestamp to deliver the site and keep it secure.
          </li>
          <li>
            <strong className="text-[var(--text)]">Rate-limit memory:</strong>{" "}
            To prevent spam and abuse, our API temporarily holds your IP address
            and request timestamps in server memory for up to 60 seconds.
          </li>
          <li>
            <strong className="text-[var(--text)]">Browser storage:</strong>{" "}
            BriefReady uses no tracking or advertising cookies. Up to 5 briefs,
            drafts, and settings (filters, selected profile) are saved locally
            in your browser&apos;s{" "}
            <code className="font-mono text-xs">localStorage</code> under{" "}
            <code className="font-mono text-xs">briefready:v1</code> so your
            work survives refreshes. This data is never sent to our servers
            except the inquiry text you submit for analysis, and you can clear
            it anytime via{" "}
            <strong className="text-[var(--text)]">Start new brief</strong> or
            your browser&apos;s site data settings. See our{" "}
            <Link
              href="/cookies"
              className="font-medium text-[var(--accent)] underline underline-offset-2"
            >
              Cookie &amp; Local Storage Notice
            </Link>{" "}
            for details.
          </li>
        </ul>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-[var(--text)]">
          3. Why we use your data
        </h2>
        <p className="text-[var(--muted)]">
          We use the text you submit solely to analyse the inquiry and generate
          your structured project brief, deliverables checklist, and client
          clarification questions. We use your IP address temporarily to enforce
          rate limits on our API.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-[var(--text)]">
          4. Third parties that process data
        </h2>
        <ul className="list-disc space-y-1.5 pl-5 text-[var(--muted)]">
          <li>
            <strong className="text-[var(--text)]">Google (Gemini API):</strong>{" "}
            When you click &ldquo;Analyse request&rdquo; or select a sample
            preset, your submitted text is sent from our{" "}
            <code className="font-mono text-xs">/api/triage</code> server route
            to Google&apos;s Gemini API to generate the triage output.
          </li>
          <li>
            <strong className="text-[var(--text)]">Vercel (Hosting):</strong>{" "}
            BriefReady is hosted on Vercel, which serves the web pages and
            runs the <code className="font-mono text-xs">/api/triage</code>{" "}
            route.
          </li>
        </ul>
        <p className="text-[var(--muted)]">
          BriefReady does not use any third-party analytics, advertising
          networks, or tracking scripts. Fonts are self-hosted by Next.js at
          build time.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-[var(--text)]">
          5. Do we store submitted text?
        </h2>
        <p className="text-[var(--muted)]">
          <strong className="text-[var(--text)]">No.</strong> BriefReady has no
          database, does not save submitted text on our servers, and does not
          log request bodies in application code. Your text is processed in
          memory only for the duration of the request and returned to your
          browser. Any server access logs or API-level processing by our
          third-party providers are retained according to their own policies:
          see{" "}
          <a
            href="https://vercel.com/legal/privacy-policy"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[var(--accent)] underline underline-offset-2"
          >
            Vercel&apos;s Privacy Policy
          </a>{" "}
          and the{" "}
          <a
            href="https://ai.google.dev/gemini-api/terms"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[var(--accent)] underline underline-offset-2"
          >
            Google Gemini API Terms of Service
          </a>
          .
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-[var(--text)]">
          6. No data selling, no accounts, no tracking cookies
        </h2>
        <p className="text-[var(--muted)]">
          We never sell or rent personal data. BriefReady has no user accounts
          or logins, and we do not use tracking or advertising cookies.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-[var(--text)]">
          7. Your rights under India&apos;s DPDP Act 2023
        </h2>
        <p className="text-[var(--muted)]">
          Under India&apos;s Digital Personal Data Protection Act, 2023 (and
          general privacy best practices), you have the right to request access
          to, correction of, or erasure of any personal data we hold about you,
          and to withdraw consent at any time. Because BriefReady does not store
          your inquiries or maintain user accounts, we generally hold no stored
          personal data after your request completes. To exercise any right or
          raise a privacy grievance, contact us at{" "}
          <a
            href="mailto:www.gagan2008@gmail.com"
            className="font-medium text-[var(--accent)] underline underline-offset-2"
          >
            www.gagan2008@gmail.com
          </a>
          .
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-[var(--text)]">
          8. Security measures
        </h2>
        <p className="text-[var(--muted)]">
          We protect traffic using HTTPS encryption, enforce strict Content
          Security Policy and anti-framing security headers, validate and cap
          all inputs server-side, and apply per-IP rate limiting to guard
          against abuse.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-[var(--text)]">
          9. Do not paste sensitive personal data
        </h2>
        <p className="text-[var(--muted)]">
          Please <strong className="text-[var(--text)]">do not</strong> paste
          passwords, API keys, bank or card numbers, government IDs, health
          records, or other sensitive personal data into BriefReady. Remove or
          redact confidential client details before submitting.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-[var(--text)]">
          10. Children&apos;s privacy
        </h2>
        <p className="text-[var(--muted)]">
          BriefReady is intended for freelancers and professionals and is not
          directed at anyone under 18 years of age. We do not knowingly collect
          data from children under 18.
        </p>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-base font-semibold text-[var(--text)]">
          11. Changes to this policy
        </h2>
        <p className="text-[var(--muted)]">
          We may update this Privacy Policy from time to time as the service
          evolves. Any updates will be posted on this page with a revised
          &ldquo;Last updated&rdquo; date.
        </p>
      </section>
    </LegalPageShell>
  );
}
