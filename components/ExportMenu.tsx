"use client";

import { useEffect, useRef, useState } from "react";

interface ExportMenuProps {
  disabled?: boolean;
  onExportWord: () => Promise<void>;
  onExportPdf: () => Promise<void>;
  compact?: boolean;
  dropUp?: boolean;
}

/**
 * Accessible Export dropdown (Word .docx / PDF .pdf) used in both the desktop
 * output panel and the mobile sticky action bar.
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
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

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
    <div ref={containerRef} className="relative inline-flex">
      <button
        type="button"
        disabled={disabled || isExporting}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`inline-flex items-center justify-center gap-1.5 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] font-medium text-[var(--text)] transition-colors hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-50 ${
          compact ? "min-h-12 w-full px-2.5 text-xs" : "min-h-12 px-3.5 text-sm"
        }`}
      >
        <span>{isExporting ? "Exporting..." : "Export"}</span>
        <span aria-hidden="true" className="text-[10px] opacity-70">
          {dropUp ? "▲" : "▼"}
        </span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Export brief format"
          className={`absolute right-0 z-50 min-w-[156px] rounded-[10px] border border-[var(--border)] bg-[var(--surface)] p-1 shadow-lg ${
            dropUp ? "bottom-full mb-1.5" : "top-full mt-1.5"
          }`}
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
        </div>
      )}
    </div>
  );
}
