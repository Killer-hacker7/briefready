import { BriefReadyWorkspace } from "@/components/BriefReadyWorkspace";
import { BriefReadyLogo } from "@/components/Icons";

export default function Home() {
  return (
    <div className="relative flex min-h-screen flex-col">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div
          className="absolute -top-32 left-[-8%] h-[420px] w-[420px] rounded-full blur-3xl"
          style={{ background: "rgba(79, 70, 229, 0.08)" }}
        />
        <div
          className="absolute top-[28%] right-[-10%] h-[380px] w-[380px] rounded-full blur-3xl"
          style={{ background: "rgba(100, 116, 139, 0.09)" }}
        />
        <div
          className="absolute bottom-[-12%] left-[25%] h-[360px] w-[360px] rounded-full blur-3xl"
          style={{ background: "rgba(79, 70, 229, 0.05)" }}
        />
      </div>

      <header className="glass-surface rise-enter sticky top-0 z-30 border-x-0 border-t-0">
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
        <section
          aria-labelledby="hero-heading"
          className="rise-enter flex flex-col gap-2"
          style={{ animationDelay: "60ms" }}
        >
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

        <div className="rise-enter" style={{ animationDelay: "120ms" }}>
          <BriefReadyWorkspace />
        </div>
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
