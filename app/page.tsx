import { BriefReadyWorkspace } from "@/components/BriefReadyWorkspace";
import { DEFAULT_GEMINI_MODEL, MAX_INPUT_CHARS } from "@/lib/constants";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-10 md:px-8">
      <header className="flex flex-col gap-2 border-b border-[var(--border)] pb-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold tracking-tight">BriefReady</h1>
          <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 font-mono text-xs text-[var(--muted)]">
            {DEFAULT_GEMINI_MODEL}
          </span>
        </div>
        <p className="max-w-2xl text-sm text-[var(--muted)]">
          Paste-to-brief triage supports up to{" "}
          {MAX_INPUT_CHARS.toLocaleString()} characters per request, with
          unstated details marked as{" "}
          <strong className="text-[var(--text)]">TBC</strong>.
        </p>
      </header>

      <BriefReadyWorkspace />
    </main>
  );
}
