import { BriefReadyWorkspace } from "@/components/BriefReadyWorkspace";
import { BriefReadyLogo } from "@/components/Icons";

export default function Home() {
  return (
    <div className="relative flex flex-1 flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-[8px] focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:outline-none"
      >
        Skip to main content
      </a>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div
          className="absolute -top-28 left-[-6%] h-[440px] w-[440px] rounded-full blur-3xl"
          style={{ background: "rgba(249, 115, 22, 0.16)" }}
        />
        <div
          className="absolute top-[24%] right-[-8%] h-[420px] w-[420px] rounded-full blur-3xl"
          style={{ background: "rgba(225, 29, 72, 0.12)" }}
        />
        <div
          className="absolute bottom-[-10%] left-[22%] h-[380px] w-[380px] rounded-full blur-3xl"
          style={{ background: "rgba(245, 158, 11, 0.14)" }}
        />
      </div>

      <header className="glass-surface rise-enter sticky top-0 z-30 border-x-0 border-t-0">
        <div className="sunset-accent-bar h-1 w-full" aria-hidden="true" />
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center px-4 md:px-8">
          <div className="flex items-center gap-2.5">
            <BriefReadyLogo className="h-7 w-7 shrink-0" />
            <span className="text-base font-semibold tracking-tight text-[var(--ink)]">
              BriefReady
            </span>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 pb-28 md:px-8 md:py-8 md:pb-12"
      >
        <section
          aria-labelledby="hero-heading"
          className="rise-enter flex flex-col gap-1.5"
          style={{ animationDelay: "60ms" }}
        >
          <h1
            id="hero-heading"
            className="text-[28px] font-semibold leading-tight tracking-tight text-[var(--ink)] md:text-[32px]"
          >
            Turn a vague client message into a clear brief
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[var(--muted)]">
            Turn a vague client message into a clear brief in seconds —
            confirmed facts carry exact quotes, unstated details stay TBC.
          </p>
        </section>

        <div>
          <BriefReadyWorkspace />
        </div>
      </main>
    </div>
  );
}
