import { BriefReadyWorkspace } from "@/components/BriefReadyWorkspace";
import { BriefReadyLogo } from "@/components/Icons";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center px-4 md:px-8">
          <div className="flex items-center gap-2.5">
            <BriefReadyLogo className="h-7 w-7 shrink-0" />
            <span className="text-base font-semibold tracking-tight text-[var(--text)]">
              BriefReady
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 pb-28 md:px-8 md:py-10 md:pb-12">
        <section aria-labelledby="hero-heading" className="flex flex-col gap-2">
          <h1
            id="hero-heading"
            className="text-[28px] font-semibold leading-tight tracking-tight text-[var(--text)]"
          >
            Turn a vague client message into a clear brief
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[var(--muted)]">
            Paste the message. Get what is confirmed, what is unclear and what
            is missing, plus the questions to ask.
          </p>
        </section>

        <BriefReadyWorkspace />
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--surface)] py-5 pb-24 md:pb-5">
        <div className="mx-auto w-full max-w-6xl px-4 text-center md:px-8">
          <p className="text-sm text-[var(--muted)]">
            Nothing is stored or sent. You stay in control of every message.
          </p>
        </div>
      </footer>
    </div>
  );
}
