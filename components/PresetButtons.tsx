"use client";

import { SAMPLE_PRESETS, type SamplePreset } from "@/lib/presets";

interface PresetButtonsProps {
  onSelectPreset: (preset: SamplePreset) => void;
  isLoading: boolean;
  activePresetLabel: string | null;
}

const PRESET_DESCRIPTIONS: Record<string, string> = {
  "vague-website":
    "A bakery inquiry using subjective words with no timeline or assets mentioned.",
  "rushed-redesign":
    "A software marketing redesign with a conference target and an open hosting choice.",
  "login-portal":
    "A fitness club member portal with brand assets ready but no backend setup chosen.",
  "payment-integration":
    "A checkout addition for workshop tickets with hosting, copy, and a target date.",
};

/**
 * "Try an example" section rendering the four built-in sample presets as equal cards.
 */
export function PresetButtons({
  onSelectPreset,
  isLoading,
  activePresetLabel,
}: PresetButtonsProps) {
  return (
    <section aria-labelledby="try-example-heading" className="flex flex-col gap-3">
      <h2
        id="try-example-heading"
        className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]"
      >
        Try an example
      </h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {SAMPLE_PRESETS.map((preset) => {
          const isCurrentLoading = isLoading && activePresetLabel === preset.label;
          const description = PRESET_DESCRIPTIONS[preset.id] ?? "";

          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset)}
              disabled={isLoading}
              className={`glass-surface flex min-h-12 flex-col items-start justify-start gap-1.5 rounded-2xl p-4 text-left transition-[transform,border-color,box-shadow] duration-150 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 ${
                isCurrentLoading
                  ? "!border-[var(--primary)] ring-2 ring-[var(--primary)]/20"
                  : "hover:!border-[var(--primary)]"
              }`}
            >
              <span className="text-sm font-semibold text-[var(--text)]">
                {isCurrentLoading ? `Loading ${preset.label}...` : preset.label}
              </span>
              {description ? (
                <span className="text-sm leading-snug text-[var(--muted)]">
                  {description}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </section>
  );
}
