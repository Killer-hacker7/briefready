"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  formatBriefMarkdown,
  formatChecklistMarkdown,
  formatQuestionsMarkdown,
} from "@/lib/format";
import { computeReadiness } from "@/lib/readiness";
import type {
  Brief,
  ChecklistEntry,
  ChecklistOwner,
  ClientQuestion,
  Item,
} from "@/lib/schema";
import { BriefEditor } from "./BriefEditor";
import { Checklist } from "./Checklist";
import { CopyButton } from "./CopyButton";
import { ExportMenu } from "./ExportMenu";
import { CheckIcon } from "./Icons";
import { QuestionsEmail } from "./QuestionsEmail";

type OutputTab = "brief" | "checklist" | "questions";
type BriefViewMode = "internal" | "client";

interface OutputTabsProps {
  brief: Brief;
  items?: readonly Item[];
  checklist: ChecklistEntry[];
  questions: ClientQuestion[];
  emailDraft: string;
  isStale: boolean;
  onUpdateSummary: (summary: string) => void;
  onUpdateField: (key: string, value: string) => void;
  onResolveQuestion?: (question: ClientQuestion, answer: string) => void;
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
  items,
  checklist,
  questions,
  emailDraft,
  isStale,
  onUpdateSummary,
  onUpdateField,
  onResolveQuestion,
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
  const [briefView, setBriefView] = useState<BriefViewMode>("internal");
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });
  const readiness = computeReadiness(brief);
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

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Readiness
          </span>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
              readiness.tier === "ready"
                ? "bg-[var(--confirmed-bg)] text-[var(--confirmed)]"
                : readiness.tier === "needs-clarification"
                  ? "bg-[var(--unclear-bg)] text-[var(--unclear-text)]"
                  : "bg-[var(--missing-bg)] text-[var(--missing)]"
            }`}
          >
            {readiness.score}% · {readiness.label}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-xs text-[var(--muted)]">
            {readiness.resolvedCount}/{readiness.totalCount} fields confirmed
          </span>
          <div
            aria-hidden="true"
            className="h-1.5 w-20 overflow-hidden rounded-full bg-[var(--border)]"
          >
            <div
              className={`h-full rounded-full transition-[width] duration-300 ${
                readiness.tier === "ready"
                  ? "bg-[var(--confirmed)]"
                  : readiness.tier === "needs-clarification"
                    ? "bg-[var(--unclear)]"
                    : "bg-[var(--missing)]"
              }`}
              style={{ width: `${readiness.score}%` }}
            />
          </div>
        </div>
      </div>

      <div
        role="tabpanel"
        id={`tabpanel-${activeTab}`}
        aria-labelledby={`tab-${activeTab}`}
      >
        {activeTab === "brief" ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[var(--muted)]">
                {briefView === "internal"
                  ? "Internal edit mode — click TBC chips to fill gaps"
                  : "Client-ready preview — clean summary without internal editor controls"}
              </span>
              <div
                role="group"
                aria-label="Brief view mode"
                className="inline-flex rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-0.5"
              >
                <button
                  type="button"
                  aria-pressed={briefView === "internal"}
                  onClick={() => setBriefView("internal")}
                  className={`min-h-8 rounded-[6px] px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                    briefView === "internal"
                      ? "bg-[var(--surface)] font-semibold text-[var(--text)] shadow-xs"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  Internal Edit
                </button>
                <button
                  type="button"
                  aria-pressed={briefView === "client"}
                  onClick={() => setBriefView("client")}
                  className={`min-h-8 rounded-[6px] px-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                    briefView === "client"
                      ? "bg-[var(--surface)] font-semibold text-[var(--text)] shadow-xs"
                      : "text-[var(--muted)] hover:text-[var(--text)]"
                  }`}
                >
                  Client View
                </button>
              </div>
            </div>

            {briefView === "internal" ? (
              <BriefEditor
                brief={brief}
                onUpdateSummary={onUpdateSummary}
                onUpdateField={onUpdateField}
              />
            ) : (
              <div className="flex flex-col gap-4 rounded-[10px] border border-[var(--border)] bg-[var(--bg)] p-4">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Project Overview
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--text)]">
                    {brief.projectSummary}
                  </p>
                </div>

                <div className="flex flex-col gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
                    Agreed Scope &amp; Details
                  </h3>
                  <dl className="grid gap-2">
                    {brief.fields.map((field) => {
                      const isPending =
                        !field.value.trim() ||
                        field.value.trim().toUpperCase() === "TBC";
                      return (
                        <div
                          key={field.key}
                          className="flex flex-wrap items-baseline justify-between gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5"
                        >
                          <dt className="text-xs font-semibold text-[var(--muted)]">
                            {field.label}
                          </dt>
                          <dd className="text-sm text-[var(--text)]">
                            {isPending ? (
                              <span className="text-xs italic text-[var(--muted)]">
                                Pending confirmation
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 font-medium">
                                <CheckIcon className="h-3.5 w-3.5 shrink-0 text-[var(--confirmed)]" />
                                <span>{field.value}</span>
                              </span>
                            )}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>
              </div>
            )}
          </div>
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
            items={items}
            brief={brief}
            onResolveQuestion={onResolveQuestion}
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
