"use client";

import { SAMPLE_PRESETS, type SamplePreset } from "@/lib/presets";

interface PresetButtonsProps {
  onSelectPreset: (preset: SamplePreset) => void;
  isLoading: boolean;
  activePresetLabel: string | null;
}

/**
 * One-click demo preset buttons backed by lib/presets.ts.
 */
export function PresetButtons({
  onSelectPreset,
  isLoading,
  activePresetLabel,
}: PresetButtonsProps) {
  return (
    <section
      aria-label="Sample presets"
      className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
    >
      <span className="mr-1 text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
        Presets
      </span>
      {SAMPLE_PRESETS.map((preset) => {
        const isCurrentLoading = isLoading && activePresetLabel === preset.label;
        return (
          <button
            key={preset.id}
            type="button"
            onClick={() => onSelectPreset(preset)}
            disabled={isLoading}
            className={`min-h-11 rounded-lg border px-3 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60 ${
              isCurrentLoading
                ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            }`}
          >
            {isCurrentLoading ? `Loading ${preset.label}…` : preset.label}
          </button>
        );
      })}
    </section>
  );
}
