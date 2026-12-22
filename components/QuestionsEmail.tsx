"use client";

import { useState } from "react";
import {
  findMatchingBriefField,
  QUESTION_QUICK_ANSWERS,
} from "@/lib/readiness";
import type { Brief, ClientQuestion, Item } from "@/lib/schema";
import { CheckIcon } from "./Icons";

interface QuestionsEmailProps {
  questions: ClientQuestion[];
  emailDraft: string;
  onUpdateEmail: (nextDraft: string) => void;
  items?: readonly Item[];
  brief?: Brief;
  onResolveQuestion?: (question: ClientQuestion, answer: string) => void;
}

/**
 * Displays the 3-4 prioritised clarification questions with interactive
 * quick-answer chips (and custom input) to resolve TBC brief fields in place,
 * alongside the editable client email draft.
 */
export function QuestionsEmail({
  questions,
  emailDraft,
  onUpdateEmail,
  items,
  brief,
  onResolveQuestion,
}: QuestionsEmailProps) {
  const [customDrafts, setCustomDrafts] = useState<Record<string, string>>({});
  const sorted = [...questions].sort((a, b) => a.priority - b.priority);

  const handleApplyAnswer = (question: ClientQuestion, answer: string) => {
    const trimmed = answer.trim();
    if (!trimmed || !onResolveQuestion) return;
    onResolveQuestion(question, trimmed);
    setCustomDrafts((prev) => ({ ...prev, [question.itemId]: "" }));
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
            Priority Questions ({sorted.length})
          </h3>
          {onResolveQuestion && (
            <span className="text-[11px] text-[var(--muted)]">
              Tap an answer to update the brief &amp; readiness score
            </span>
          )}
        </div>
        <ol className="flex flex-col gap-2.5">
          {sorted.map((item, index) => {
            const sourceItem = items?.find((i) => i.id === item.itemId);
            const category = sourceItem?.category ?? "other";
            const quickAnswers = QUESTION_QUICK_ANSWERS[category];
            const matchedField = brief
              ? findMatchingBriefField(brief, item, items)
              : null;
            const resolvedValue =
              matchedField &&
              matchedField.value.trim().length > 0 &&
              matchedField.value.trim().toUpperCase() !== "TBC"
                ? matchedField.value
                : null;
            const customValue = customDrafts[item.itemId] ?? "";

            return (
              <li
                key={`${item.itemId}-${item.priority}`}
                className="flex flex-col gap-2.5 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3 text-sm leading-relaxed text-[var(--text)]"
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <span className="pt-0.5 font-mono text-xs font-semibold text-[var(--accent)]">
                      {index + 1}.
                    </span>
                    <span className="break-words">{item.question}</span>
                  </div>
                  {resolvedValue && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--confirmed-bg)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--confirmed)]">
                      <CheckIcon className="h-3 w-3 shrink-0" />
                      <span>Resolved</span>
                    </span>
                  )}
                </div>

                {resolvedValue && (
                  <p className="ml-5 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--text)]">
                    <span className="font-semibold text-[var(--confirmed)]">
                      Brief updated:
                    </span>{" "}
                    {resolvedValue}
                  </p>
                )}

                {onResolveQuestion && (
                  <div className="ml-5 flex flex-col gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {quickAnswers.map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => handleApplyAnswer(item, option)}
                          className={`inline-flex min-h-8 items-center rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                            resolvedValue === option
                              ? "border-[var(--confirmed)] bg-[var(--confirmed-bg)] text-[var(--confirmed)]"
                              : "border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--peach)] hover:bg-[var(--highlight)]"
                          }`}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleApplyAnswer(item, customValue);
                      }}
                      className="flex items-center gap-1.5"
                    >
                      <input
                        type="text"
                        aria-label={`Custom answer for question ${index + 1}`}
                        value={customValue}
                        onChange={(e) =>
                          setCustomDrafts((prev) => ({
                            ...prev,
                            [item.itemId]: e.target.value,
                          }))
                        }
                        placeholder="Or type client's answer..."
                        className="min-h-8 flex-1 rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!customValue.trim()}
                        className="inline-flex min-h-8 items-center rounded-[6px] border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-semibold text-[var(--text)] hover:bg-[var(--highlight)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        Apply
                      </button>
                    </form>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="client-email-draft"
          className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]"
        >
          Client Email Draft
        </label>
        <textarea
          id="client-email-draft"
          value={emailDraft}
          onChange={(e) => onUpdateEmail(e.target.value)}
          rows={9}
          className="w-full resize-y rounded-[8px] border border-[var(--border)] bg-[var(--bg)] p-3 text-base leading-relaxed text-[var(--text)] focus:border-[var(--accent)] focus:outline-2 focus:outline-offset-0 focus:outline-[var(--accent)] md:text-sm"
        />
      </div>
    </div>
  );
}
