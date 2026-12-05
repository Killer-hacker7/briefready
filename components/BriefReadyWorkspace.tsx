"use client";

import { useEffect, useRef, useState } from "react";
import {
  SAMPLE_CLIENT_REQUEST,
  SAMPLE_TRIAGE_RESPONSE,
} from "@/lib/sample-response";
import {
  TriageResponseSchema,
  type Brief,
  type ChecklistEntry,
  type ChecklistOwner,
  type TriageResponse,
} from "@/lib/schema";
import { BriefEditor } from "./BriefEditor";
import { Checklist } from "./Checklist";
import { InputPane } from "./InputPane";
import { TriagePreview } from "./TriagePreview";

const validatedSample = TriageResponseSchema.parse(SAMPLE_TRIAGE_RESPONSE);

type OutputTab = "brief" | "checklist";

/**
 * Main interactive workspace: pairs InputPane with TriagePreview and the
 * tabbed Brief / Checklist output editors.
 */
export function BriefReadyWorkspace() {
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<TriageResponse | null>(null);
  const [brief, setBrief] = useState<Brief | null>(null);
  const [checklist, setChecklist] = useState<ChecklistEntry[]>([]);
  const [activeTab, setActiveTab] = useState<OutputTab>("brief");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triageHeadingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleUseSample = () => {
    setInputText(SAMPLE_CLIENT_REQUEST);
  };

  const handleAnalyse = () => {
    if (!inputText.trim() || isLoading) return;

    setIsLoading(true);
    timerRef.current = setTimeout(() => {
      setResult(validatedSample);
      setBrief(structuredClone(validatedSample.brief));
      setChecklist(structuredClone(validatedSample.checklist));
      setIsLoading(false);
      requestAnimationFrame(() => triageHeadingRef.current?.focus());
    }, 350);
  };

  const handleUpdateSummary = (projectSummary: string) => {
    setBrief((prev) => (prev ? { ...prev, projectSummary } : prev));
  };

  const handleUpdateField = (key: string, value: string) => {
    setBrief((prev) =>
      prev
        ? {
            ...prev,
            fields: prev.fields.map((f) => (f.key === key ? { ...f, value } : f)),
          }
        : prev
    );
  };

  const handleToggleChecklist = (id: string) => {
    setChecklist((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const handleAddChecklist = (owner: ChecklistOwner, text: string) => {
    const newItem: ChecklistEntry = {
      id: `c-${Date.now()}`,
      text,
      owner,
      done: false,
      itemIds: [],
    };
    setChecklist((prev) => [...prev, newItem]);
  };

  const handleRemoveChecklist = (id: string) => {
    setChecklist((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 md:grid-cols-2 md:items-start">
        <InputPane
          value={inputText}
          onChange={setInputText}
          onAnalyse={handleAnalyse}
          onUseSample={handleUseSample}
          isLoading={isLoading}
        />
        <TriagePreview
          result={result}
          isLoading={isLoading}
          headingRef={triageHeadingRef}
        />
      </div>

      {result && brief && (
        <section
          aria-label="Editable project outputs"
          className="flex flex-col gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
        >
          <div
            role="tablist"
            aria-label="Output sections"
            className="flex items-center gap-2 border-b border-[var(--border)] pb-3"
          >
            {(
              [
                { id: "brief", label: "Brief" },
                { id: "checklist", label: `Checklist (${checklist.length})` },
              ] as const
            ).map((tab) => {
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

          {activeTab === "brief" ? (
            <BriefEditor
              brief={brief}
              onUpdateSummary={handleUpdateSummary}
              onUpdateField={handleUpdateField}
            />
          ) : (
            <Checklist
              entries={checklist}
              onToggle={handleToggleChecklist}
              onAdd={handleAddChecklist}
              onRemove={handleRemoveChecklist}
            />
          )}
        </section>
      )}
    </div>
  );
}
