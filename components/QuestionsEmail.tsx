"use client";

import type { ClientQuestion } from "@/lib/schema";

interface QuestionsEmailProps {
  questions: ClientQuestion[];
  emailDraft: string;
  onUpdateEmail: (nextDraft: string) => void;
}

/**
 * Displays the 3-4 prioritised clarification questions as a numbered list
 * (one per line) and the client email draft in an editable textarea.
 */
export function QuestionsEmail({
  questions,
  emailDraft,
  onUpdateEmail,
}: QuestionsEmailProps) {
  const sorted = [...questions].sort((a, b) => a.priority - b.priority);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--muted)]">
          Priority Questions ({sorted.length})
        </h3>
        <ol className="flex flex-col gap-2">
          {sorted.map((item, index) => (
            <li
              key={`${item.itemId}-${item.priority}`}
              className="flex items-start gap-2.5 rounded-[8px] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-3 text-sm leading-relaxed text-[var(--text)]"
            >
              <span className="pt-0.5 font-mono text-xs font-semibold text-[var(--accent)]">
                {index + 1}.
              </span>
              <span className="break-words">{item.question}</span>
            </li>
          ))}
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
