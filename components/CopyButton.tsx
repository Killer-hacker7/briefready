"use client";

import { useEffect, useRef, useState } from "react";
import { copyToClipboard } from "@/lib/clipboard";
import { CheckIcon, CopyIcon } from "./Icons";

interface CopyButtonProps {
  label: string;
  getText: () => string;
  onCopied: (label: string) => void;
  onFailed?: () => void;
  compact?: boolean;
}

/**
 * Copies formatted text to the clipboard, swapping its icon to a check mark
 * for 2 seconds and triggering a toast callback.
 */
export function CopyButton({
  label,
  getText,
  onCopied,
  onFailed,
  compact = false,
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = async () => {
    const ok = await copyToClipboard(getText());
    if (!ok) {
      onFailed?.();
      return;
    }

    setCopied(true);
    onCopied(label);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setCopied(false);
    }, 2000);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex min-h-12 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-[8px] border border-[var(--border)] bg-[var(--bg)] font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
        compact ? "w-full px-2 py-2 text-[11px] sm:text-xs" : "px-3.5 py-2 text-sm"
      }`}
    >
      {copied ? (
        <CheckIcon className="check-pop h-4 w-4 shrink-0 text-[var(--confirmed)]" />
      ) : (
        <CopyIcon className="h-4 w-4 shrink-0" />
      )}
      <span>{label}</span>
    </button>
  );
}
