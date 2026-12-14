"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface ExportMenuProps {
  disabled?: boolean;
  onExportWord: () => Promise<void>;
  onExportPdf: () => Promise<void>;
  compact?: boolean;
  dropUp?: boolean;
}

const MENU_MIN_WIDTH = 176;
const ESTIMATED_MENU_HEIGHT = 172;

/**
 * Accessible Export dropdown (Word .docx / PDF .pdf) used in both the desktop
 * output panel and the mobile sticky action bar. Rendered in a portal so it is
 * never clipped or overlapped by sibling glass-surface stacking contexts.
 */
export function ExportMenu({
  disabled = false,
  onExportWord,
  onExportPdf,
  compact = false,
  dropUp = false,
}: ExportMenuProps) {
  const [open, setOpen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const viewportW = window.innerWidth;
    const viewportH = window.innerHeight;
    const width = Math.max(MENU_MIN_WIDTH, rect.width);
    const left = Math.max(8, Math.min(rect.right - width, viewportW - width - 8));

    const spaceBelow = viewportH - rect.bottom;
    const placeAbove =
      dropUp || (spaceBelow < ESTIMATED_MENU_HEIGHT && rect.top > ESTIMATED_MENU_HEIGHT);
    const menuHeight = menuRef.current?.offsetHeight ?? ESTIMATED_MENU_HEIGHT;
    const anchorTop = dropUp
      ? (trigger.closest("[data-mobile-action-bar]")?.getBoundingClientRect().top ?? rect.top)
      : rect.top;
    const top = placeAbove
      ? Math.max(8, anchorTop - menuHeight - 6)
      : Math.min(viewportH - menuHeight - 8, rect.bottom + 6);

    setMenuPosition({ top, left });
  }, [dropUp]);

  useEffect(() => {
    if (!open) return;

    updatePosition();

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        triggerRef.current?.contains(target) ||
        menuRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        requestAnimationFrame(() => triggerRef.current?.focus());
      }
    };

    const handleReposition = () => updatePosition();

    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open, updatePosition]);

  const handleToggle = () => {
    if (!open) {
      updatePosition();
    }
    setOpen((prev) => !prev);
  };

  const handleSelect = async (action: () => Promise<void>) => {
    setOpen(false);
    setIsExporting(true);
    try {
      await action();
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="relative inline-flex">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled || isExporting}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={handleToggle}
        className={`inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] font-medium text-[var(--text)] transition-colors hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 ${
          compact ? "min-h-12 w-full px-2.5 text-xs" : "min-h-12 px-3.5 text-sm"
        }`}
      >
        <span>{isExporting ? "Exporting..." : "Export"}</span>
        <span aria-hidden="true" className="text-[10px] opacity-70">
          {dropUp ? "▲" : "▼"}
        </span>
      </button>

      {open &&
        menuPosition &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label="Export brief format"
            style={{
              top: menuPosition.top,
              left: menuPosition.left,
              minWidth: MENU_MIN_WIDTH,
            }}
            className="fixed z-50 max-w-[220px] rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-1 shadow-lg"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => void handleSelect(onExportWord)}
              className="flex min-h-10 w-full items-center rounded-[8px] px-3 text-left text-xs font-medium text-[var(--text)] hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              Word (.docx)
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => void handleSelect(onExportPdf)}
              className="flex min-h-10 w-full items-center rounded-[8px] px-3 text-left text-xs font-medium text-[var(--text)] hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              PDF (.pdf)
            </button>
            <p className="mt-1 border-t border-[var(--border)] px-3 pt-1.5 pb-1 text-[11px] leading-snug text-[var(--muted)]">
              PDF supports Latin text and ₹ becomes INR. Use Word (.docx) for other scripts and emoji.
            </p>
          </div>,
          document.body
        )}
    </div>
  );
}
