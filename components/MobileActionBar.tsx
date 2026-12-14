"use client";

import { formatBriefMarkdown, formatChecklistMarkdown, formatQuestionsMarkdown } from "@/lib/format";
import type { Brief, ChecklistEntry, ClientQuestion } from "@/lib/schema";
import { CopyButton } from "./CopyButton";
import { ExportMenu } from "./ExportMenu";

interface MobileActionBarProps {
  hasResult: boolean;
  isEmpty: boolean;
  isLoading: boolean;
  onAnalyse: () => void;
  brief: Brief | null;
  checklist: ChecklistEntry[];
  questions: ClientQuestion[];
  emailDraft: string;
  onCopied: (label: string) => void;
  onCopyFailed: () => void;
  onExportWord?: () => Promise<void>;
  onExportPdf?: () => Promise<void>;
}

/**
 * Sticky bottom action bar for mobile (< 768px):
 * shows Analyse request before results exist, and the three Copy buttons once results arrive.
 */
export function MobileActionBar({
  hasResult,
  isEmpty,
  isLoading,
  onAnalyse,
  brief,
  checklist,
  questions,
  emailDraft,
  onCopied,
  onCopyFailed,
  onExportWord,
  onExportPdf,
}: MobileActionBarProps) {
  return (
    <div
      data-mobile-action-bar
      className="glass-surface fixed inset-x-0 z-40 border-x-0 border-b-0 px-4 pt-3 md:hidden"
      style={{
        bottom: "env(keyboard-inset-height, 0px)",
        paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))",
      }}
    >
      {!hasResult || !brief ? (
        <button
          type="button"
          onClick={onAnalyse}
          disabled={isEmpty || isLoading}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white transition-[transform,opacity,background-color] duration-150 hover:opacity-95 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:bg-[var(--border)] disabled:text-[var(--muted)] disabled:active:scale-100"
        >
          {isLoading ? (
            <>
              <span
                aria-hidden="true"
                className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
              />
              <span>Reading the request...</span>
            </>
          ) : (
            <span>Analyse request</span>
          )}
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <CopyButton
            label="Copy brief"
            getText={() => formatBriefMarkdown(brief)}
            onCopied={onCopied}
            onFailed={onCopyFailed}
            compact
          />
          <CopyButton
            label="Copy checklist"
            getText={() => formatChecklistMarkdown(checklist)}
            onCopied={onCopied}
            onFailed={onCopyFailed}
            compact
          />
          <CopyButton
            label="Copy questions"
            getText={() => formatQuestionsMarkdown(questions, emailDraft)}
            onCopied={onCopied}
            onFailed={onCopyFailed}
            compact
          />
          {onExportWord && onExportPdf && (
            <ExportMenu
              disabled={!hasResult || !brief}
              onExportWord={onExportWord}
              onExportPdf={onExportPdf}
              compact
              dropUp
            />
          )}
        </div>
      )}
    </div>
  );
}
