"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  formatBriefMarkdown,
  formatChecklistMarkdown,
  formatQuestionsMarkdown,
} from "@/lib/format";
import type {
  Brief,
  ChecklistEntry,
  ChecklistOwner,
  ClientQuestion,
} from "@/lib/schema";
import { BriefEditor } from "./BriefEditor";
import { Checklist } from "./Checklist";
import { CopyButton } from "./CopyButton";
import { ExportMenu } from "./ExportMenu";
import { QuestionsEmail } from "./QuestionsEmail";

type OutputTab = "brief" | "checklist" | "questions";

interface OutputTabsProps {
  brief: Brief;
  checklist: ChecklistEntry[];
  questions: ClientQuestion[];
  emailDraft: string;
  isStale: boolean;
  onUpdateSummary: (summary: string) => void;
  onUpdateField: (key: string, value: string) => void;
  onToggleChecklist: (id: string) => void;
  onAddChecklist: (owner: ChecklistOwner, text: string) => void;
  onRemoveChecklist: (id: string) => void;
  onUpdateEmail: (nextDraft: string) => void;
  onCopied: (label: string) => void;
  onCopyFailed: () => void;
  activeItemId?: string | null;
  flashedItemId?: string | null;
  onHoverItem?: (itemId: string | null) => void;
  onSelectItem?: (itemId: string) => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  onExportWord?: () => Promise<void>;
  onExportPdf?: () => Promise<void>;
  exportDisabled?: boolean;
}

/**
 * Tabbed output panel: Brief, Checklist, and Client questions, with a sliding
 * active indicator and desktop Copy buttons.
 */
export function OutputTabs({
  brief,
  checklist,
  questions,
  emailDraft,
  isStale,
  onUpdateSummary,
  onUpdateField,
  onToggleChecklist,
  onAddChecklist,
  onRemoveChecklist,
  onUpdateEmail,
  onCopied,
  onCopyFailed,
  activeItemId = null,
  flashedItemId = null,
  onHoverItem,
  onSelectItem,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  onExportWord,
  onExportPdf,
  exportDisabled = false,
}: OutputTabsProps) {
  const [activeTab, setActiveTab] = useState<OutputTab>("brief");
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });
  const tabRefs = useRef<Record<OutputTab, HTMLButtonElement | null>>({
    brief: null,
    checklist: null,
    questions: null,
  });

  const updateIndicator = useCallback(() => {
    const el = tabRefs.current[activeTab];
    if (!el) return;
    setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
  }, [activeTab]);

  useEffect(() => {
    updateIndicator();
    window.addEventListener("resize", updateIndicator);
    return () => window.removeEventListener("resize", updateIndicator);
  }, [updateIndicator, checklist.length, questions.length]);

  const tabs: { id: OutputTab; label: string }[] = [
    { id: "brief", label: "Brief" },
    { id: "checklist", label: `Checklist (${checklist.length})` },
    { id: "questions", label: `Client questions (${questions.length})` },
  ];

  const handleTabKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    const nextTab = tabs[nextIndex];
    setActiveTab(nextTab.id);
    tabRefs.current[nextTab.id]?.focus();
  };

  return (
    <section
      aria-label="Editable project outputs"
      className={`card-surface fade-in-180 flex flex-col gap-4 p-5 transition-opacity duration-150 ${
        isStale ? "opacity-60" : ""
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)]">
        <div
          role="tablist"
          aria-label="Output sections"
          className="relative flex items-center gap-2 overflow-x-auto"
        >
          {tabs.map((tab, index) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`tab-${tab.id}`}
                ref={(node) => {
                  tabRefs.current[tab.id] = node;
                }}
                role="tab"
                type="button"
                aria-selected={selected}
                aria-controls={`tabpanel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, index)}
                className={`min-h-12 shrink-0 whitespace-nowrap px-3.5 py-2.5 text-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                  selected
                    ? "font-semibold text-[var(--accent)]"
                    : "font-medium text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 h-0.5 rounded-full bg-[var(--accent)] transition-[transform,width] duration-200 ease-out"
            style={{
              transform: `translateX(${indicator.left}px)`,
              width: `${indicator.width}px`,
            }}
          />
        </div>

        {onUndo && onRedo && (
          <div data-undo-scope="true" className="flex items-center gap-1 pb-1">
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              aria-label="Undo edit"
              title="Undo (Ctrl/Cmd+Z)"
              className="inline-flex min-h-9 items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              Undo
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              aria-label="Redo edit"
              title="Redo (Ctrl/Cmd+Shift+Z)"
              className="inline-flex min-h-9 items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-45"
            >
              Redo
            </button>
          </div>
        )}
      </div>

      <div
        role="tabpanel"
        id={`tabpanel-${activeTab}`}
        aria-labelledby={`tab-${activeTab}`}
      >
        {activeTab === "brief" ? (
          <BriefEditor
            brief={brief}
            onUpdateSummary={onUpdateSummary}
            onUpdateField={onUpdateField}
          />
        ) : activeTab === "checklist" ? (
          <div data-undo-scope="true">
            <Checklist
              entries={checklist}
              onToggle={onToggleChecklist}
              onAdd={onAddChecklist}
              onRemove={onRemoveChecklist}
              activeItemId={activeItemId}
              flashedItemId={flashedItemId}
              onHoverItem={onHoverItem}
              onSelectItem={onSelectItem}
            />
          </div>
        ) : (
          <QuestionsEmail
            questions={questions}
            emailDraft={emailDraft}
            onUpdateEmail={onUpdateEmail}
          />
        )}
      </div>

      <div className="hidden flex-wrap items-center gap-2 border-t border-[var(--border)] pt-4 md:flex">
        <CopyButton
          label="Copy brief"
          getText={() => formatBriefMarkdown(brief)}
          onCopied={onCopied}
          onFailed={onCopyFailed}
        />
        <CopyButton
          label="Copy checklist"
          getText={() => formatChecklistMarkdown(checklist)}
          onCopied={onCopied}
          onFailed={onCopyFailed}
        />
        <CopyButton
          label="Copy questions"
          getText={() => formatQuestionsMarkdown(questions, emailDraft)}
          onCopied={onCopied}
          onFailed={onCopyFailed}
        />
        {onExportWord && onExportPdf && (
          <div className="ml-auto">
            <ExportMenu
              disabled={exportDisabled}
              onExportWord={onExportWord}
              onExportPdf={onExportPdf}
            />
          </div>
        )}
      </div>
    </section>
  );
}
