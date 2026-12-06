"use client";

import { useState } from "react";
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
}

/**
 * Tabbed output panel: Brief, Checklist, and Client questions, plus Markdown copy buttons.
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
}: OutputTabsProps) {
  const [activeTab, setActiveTab] = useState<OutputTab>("brief");

  const tabs: { id: OutputTab; label: string }[] = [
    { id: "brief", label: "Brief" },
    { id: "checklist", label: `Checklist (${checklist.length})` },
    { id: "questions", label: `Client questions (${questions.length})` },
  ];

  return (
    <section
      aria-label="Editable project outputs"
      className={`flex flex-col gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-opacity ${
        isStale ? "opacity-60" : ""
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div role="tablist" aria-label="Output sections" className="flex flex-wrap items-center gap-2">
          {tabs.map((tab) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                  selected
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--muted)] hover:bg-[var(--bg)] hover:text-[var(--text)]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
        </div>
      </div>

      {activeTab === "brief" ? (
        <BriefEditor
          brief={brief}
          onUpdateSummary={onUpdateSummary}
          onUpdateField={onUpdateField}
        />
      ) : activeTab === "checklist" ? (
        <Checklist
          entries={checklist}
          onToggle={onToggleChecklist}
          onAdd={onAddChecklist}
          onRemove={onRemoveChecklist}
        />
      ) : (
        <QuestionsEmail
          questions={questions}
          emailDraft={emailDraft}
          onUpdateEmail={onUpdateEmail}
        />
      )}
    </section>
  );
}
