import { DEFAULT_GEMINI_MODEL, MAX_INPUT_CHARS } from "@/lib/constants";
import {
  SAMPLE_CLIENT_REQUEST,
  SAMPLE_TRIAGE_RESPONSE,
} from "@/lib/sample-response";
import { TriageResponseSchema } from "@/lib/schema";

const validatedSample = TriageResponseSchema.parse(SAMPLE_TRIAGE_RESPONSE);

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-10 md:px-8">
      <header className="flex flex-col gap-2 border-b border-[var(--border)] pb-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight">BriefReady</h1>
          <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-xs text-[var(--muted)]">
            Skeleton · {DEFAULT_GEMINI_MODEL}
          </span>
        </div>
        <p className="max-w-2xl text-sm text-[var(--muted)]">
          Project skeleton ready. Paste-to-brief triage supports up to{" "}
          {MAX_INPUT_CHARS.toLocaleString()} characters per request, with
          unstated details marked as <strong className="text-[var(--text)]">TBC</strong>.
        </p>
      </header>

      <section className="grid gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
              Sample Client Request
            </h2>
            <span className="font-mono text-xs text-[var(--muted)]">
              {SAMPLE_CLIENT_REQUEST.length}/{MAX_INPUT_CHARS}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-[var(--text)]">
            {SAMPLE_CLIENT_REQUEST}
          </p>
        </div>

        <div className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Sample Triage Preview ({validatedSample.items.length} items)
          </h2>
          <ul className="flex flex-col gap-2">
            {validatedSample.items.map((item) => {
              const badgeStyles =
                item.status === "confirmed"
                  ? "bg-[var(--confirmed-bg)] text-[var(--confirmed)]"
                  : item.status === "unclear"
                    ? "bg-[var(--unclear-bg)] text-[var(--unclear)]"
                    : "bg-[var(--missing-bg)] text-[var(--missing)]";

              return (
                <li
                  key={item.id}
                  className="flex flex-col gap-1 rounded-lg border border-[var(--border)] p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">{item.label}</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${badgeStyles}`}
                    >
                      {item.status}
                    </span>
                  </div>
                  {item.quote ? (
                    <blockquote className="border-l-2 border-[var(--border)] pl-2 font-mono text-xs text-[var(--muted)]">
                      &ldquo;{item.quote}&rdquo;
                    </blockquote>
                  ) : (
                    <p className="text-xs text-[var(--muted)]">
                      TBC — {item.reason}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </main>
  );
}
