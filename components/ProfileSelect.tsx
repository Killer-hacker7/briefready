"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PROJECT_PROFILES } from "@/lib/profiles";
import type { ProfileId } from "@/lib/schema";
import { CheckIcon } from "./Icons";

interface ProfileSelectProps {
  id?: string;
  ariaLabelledBy?: string;
  value: ProfileId;
  onChange: (profile: ProfileId) => void;
  disabled?: boolean;
}

const PROFILE_META: Record<
  ProfileId,
  { description: string; iconPath: string }
> = {
  general: {
    description: "Balanced checks for any project",
    iconPath: "M8 2.5a5.5 5.5 0 1 0 0 11 5.5 5.5 0 0 0 0-11ZM8 5v3l2 1.5",
  },
  "web-dev": {
    description: "Hosting, pages, integrations",
    iconPath: "M5.5 5 2.5 8l3 3M10.5 5l3 3-3 3M9 3.5l-2 9",
  },
  "ui-ux": {
    description: "Platforms, deliverables, revisions",
    iconPath: "M3 4.5A1.5 1.5 0 0 1 4.5 3h7A1.5 1.5 0 0 1 13 4.5v7a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 3 11.5v-7ZM6.5 3v10M3 7h3.5",
  },
  copywriting: {
    description: "Word count, tone, SEO",
    iconPath: "M3.5 4.5h9M3.5 8h9M3.5 11.5h5.5",
  },
  branding: {
    description: "Logos, guidelines, file formats",
    iconPath: "M8 2.5 10 6l3.5.5-2.5 2.5.5 3.5L8 10.8 4.5 12.5 5 9 2.5 6.5 6 6 8 2.5Z",
  },
};

function ProfileGlyph({
  profileId,
  className = "h-4 w-4 shrink-0",
}: {
  profileId: ProfileId;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d={PROFILE_META[profileId].iconPath} />
    </svg>
  );
}

/**
 * Accessible custom listbox dropdown for selecting a scoping profile,
 * rendered in a portal so it is never clipped by parent overflow.
 */
export function ProfileSelect({
  id,
  ariaLabelledBy,
  value,
  onChange,
  disabled = false,
}: ProfileSelectProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(
      0,
      PROJECT_PROFILES.findIndex((p) => p.id === value)
    )
  );
  const [panelStyle, setPanelStyle] = useState<{
    top: number;
    left: number;
    width: number;
  } | null>(null);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const listboxId = useId();

  const selectedProfile =
    PROJECT_PROFILES.find((p) => p.id === value) ?? PROJECT_PROFILES[0];

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const maxAllowedWidth = Math.max(200, viewportW - 16);
    const desiredWidth = Math.max(rect.width, 264);
    const width = Math.min(desiredWidth, maxAllowedWidth);
    const left = Math.max(8, Math.min(rect.right - width, viewportW - width - 8));

    const estimatedHeight = 290;
    const spaceBelow = viewportH - rect.bottom;
    const placeAbove =
      spaceBelow < estimatedHeight && rect.top > estimatedHeight;
    const top = placeAbove
      ? Math.max(8, rect.top - estimatedHeight - 6)
      : rect.bottom + 6;

    setPanelStyle({ top, left, width });
  }, []);

  const openMenu = useCallback(
    (initialIndex?: number) => {
      if (disabled) return;
      const currentIdx = Math.max(
        0,
        PROJECT_PROFILES.findIndex((p) => p.id === value)
      );
      setActiveIndex(initialIndex ?? currentIdx);
      updatePosition();
      setOpen(true);
    },
    [disabled, updatePosition, value]
  );

  const closeMenu = useCallback((returnFocus = false) => {
    setOpen(false);
    if (returnFocus) {
      requestAnimationFrame(() => triggerRef.current?.focus());
    }
  }, []);

  const selectByIndex = useCallback(
    (index: number) => {
      const target = PROJECT_PROFILES[index];
      if (!target) return;
      onChange(target.id);
      closeMenu(true);
    },
    [onChange, closeMenu]
  );

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        panelRef.current?.contains(target)
      ) {
        return;
      }
      closeMenu(false);
    };

    const handleReposition = () => updatePosition();

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open, closeMenu, updatePosition]);

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => panelRef.current?.focus());
    }
  }, [open]);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (disabled) return;

    if (!open) {
      if (
        event.key === "Enter" ||
        event.key === " " ||
        event.key === "ArrowDown" ||
        event.key === "ArrowUp"
      ) {
        event.preventDefault();
        openMenu();
      }
      return;
    }

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActiveIndex((prev) => (prev + 1) % PROJECT_PROFILES.length);
        break;
      case "ArrowUp":
        event.preventDefault();
        setActiveIndex(
          (prev) =>
            (prev - 1 + PROJECT_PROFILES.length) % PROJECT_PROFILES.length
        );
        break;
      case "Home":
        event.preventDefault();
        setActiveIndex(0);
        break;
      case "End":
        event.preventDefault();
        setActiveIndex(PROJECT_PROFILES.length - 1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        selectByIndex(activeIndex);
        break;
      case "Escape":
        event.preventDefault();
        closeMenu(true);
        break;
      case "Tab":
        closeMenu(false);
        break;
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-labelledby={ariaLabelledBy}
        onClick={() => (open ? closeMenu(false) : openMenu())}
        onKeyDown={handleKeyDown}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--peach)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)] disabled:cursor-not-allowed disabled:opacity-60"
      >
        <ProfileGlyph
          profileId={selectedProfile.id}
          className="h-4 w-4 shrink-0 text-[var(--primary)]"
        />
        <span>{selectedProfile.label}</span>
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`h-3.5 w-3.5 shrink-0 text-[var(--muted)] transition-transform duration-150 ${
            open ? "rotate-180" : ""
          }`}
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>

      {open &&
        panelStyle &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={panelRef}
            id={listboxId}
            role="listbox"
            tabIndex={-1}
            aria-labelledby={ariaLabelledBy}
            aria-activedescendant={`${listboxId}-opt-${activeIndex}`}
            onKeyDown={handleKeyDown}
            style={{
              top: panelStyle.top,
              left: panelStyle.left,
              width: panelStyle.width,
            }}
            className="fade-in-180 fixed z-50 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-[var(--glass-shadow)] focus:outline-none"
          >
            <ul className="flex flex-col gap-0.5">
              {PROJECT_PROFILES.map((profile, idx) => {
                const isSelected = profile.id === value;
                const isActive = idx === activeIndex;
                return (
                  <li
                    key={profile.id}
                    id={`${listboxId}-opt-${idx}`}
                    role="option"
                    aria-selected={isSelected}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => selectByIndex(idx)}
                    className={`flex min-h-11 cursor-pointer items-center justify-between gap-2.5 rounded-xl px-2.5 py-2 transition-colors ${
                      isSelected
                        ? "bg-[var(--highlight)] text-[var(--ink)]"
                        : isActive
                          ? "bg-[var(--peach)]/25 text-[var(--ink)]"
                          : "text-[var(--ink)] hover:bg-[var(--peach)]/25"
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <ProfileGlyph
                        profileId={profile.id}
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          isSelected
                            ? "text-[var(--primary)]"
                            : "text-[var(--muted)]"
                        }`}
                      />
                      <div className="flex min-w-0 flex-col">
                        <span className="text-xs font-semibold leading-snug text-[var(--ink)]">
                          {profile.label}
                        </span>
                        <span className="truncate text-xs leading-snug text-[var(--muted)]">
                          {PROFILE_META[profile.id].description}
                        </span>
                      </div>
                    </div>
                    {isSelected && (
                      <CheckIcon className="h-4 w-4 shrink-0 text-[var(--primary)]" />
                    )}
                  </li>
                );
              })}
            </ul>
          </div>,
          document.body
        )}
    </>
  );
}
