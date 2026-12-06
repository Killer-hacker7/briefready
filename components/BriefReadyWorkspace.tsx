"use client";

import { useRef, useState } from "react";
import { SAMPLE_CLIENT_REQUEST } from "@/lib/sample-response";
import {
  TriageResponseSchema,
  type Brief,
  type ChecklistEntry,
  type ChecklistOwner,
  type TriageResponse,
} from "@/lib/schema";
import { BriefEditor } from "./BriefEditor";
import { Checklist } from "./Checklist";
import { ErrorBanner } from "./ErrorBanner";
import { InputPane } from "./InputPane";
import { TriagePreview } from "./TriagePreview";

type OutputTab = "brief" | "checklist";

const CLIENT_TIMEOUT_MS = 55_000;

function mapHttpError(status: number, serverMessage?: string): string {
  if (status === 400) {
    return (
      serverMessage ||
      "Please check your request text (it must be between 1 and 5,000 characters)."
    );
  }
  if (status === 429) {
    return "Too many requests right now. Please wait a moment and try again.";
  }
  if (status === 504) {
    return "The request took too long and timed out. Please try again.";
  }
  if (status === 502) {
    return (
      serverMessage ||
      "The AI service returned an invalid or unavailable response. Please try again."
    );
  }
  return serverMessage || "Something went wrong while analysing the request.";
}

/**
 * Main interactive workspace: pairs InputPane with TriagePreview and the
 * tabbed Brief / Checklist output editors, backed by POST /api/triage.
 */
export function BriefReadyWorkspace() {
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<TriageResponse | null>(null);
  const [analysedText, setAnalysedText] = useState<string | null>(null);
  const [brief, setBrief] = useState<Brief | null>(null);
  const [checklist, setChecklist] = useState<ChecklistEntry[]>([]);
  const [activeTab, setActiveTab] = useState<OutputTab>("brief");
  const triageHeadingRef = useRef<HTMLHeadingElement | null>(null);

  const handleUseSample = () => {
    setInputText(SAMPLE_CLIENT_REQUEST);
    setErrorMessage(null);
  };

  const handleAnalyse = async () => {
    if (!inputText.trim() || isLoading) return;

    const requestText = inputText;
    setIsLoading(true);
    setErrorMessage(null);
    setResult(null);
    setAnalysedText(null);
    setBrief(null);
    setChecklist([]);

    try {
      const response = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: requestText }),
        signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
      });

      let payload: unknown = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok) {
        const apiMessage =
          payload &&
          typeof payload === "object" &&
          "error" in payload &&
          payload.error &&
          typeof (payload.error as { message?: unknown }).message === "string"
            ? (payload.error as { message: string }).message
            : undefined;
        setErrorMessage(mapHttpError(response.status, apiMessage));
        return;
      }

      const parsed = TriageResponseSchema.safeParse(payload);
      if (!parsed.success) {
        setErrorMessage(
          "The server returned an unexpected response format. Please try again."
        );
        return;
      }

      setResult(parsed.data);
      setAnalysedText(requestText);
      setBrief(structuredClone(parsed.data.brief));
      setChecklist(structuredClone(parsed.data.checklist));
      requestAnimationFrame(() => triageHeadingRef.current?.focus());
    } catch (err) {
      if (err instanceof Error && err.name === "TimeoutError") {
        setErrorMessage(
          "The request took too long and timed out. Please try again."
        );
      } else {
        setErrorMessage(
          "No connection to the server. Check your internet connection and try again."
        );
      }
    } finally {
      setIsLoading(false);
    }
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

  const isStale = Boolean(
    result && analysedText !== null && inputText !== analysedText
  );

  return (
    <div className="flex flex-col gap-6">
      {errorMessage && (
        <ErrorBanner
          message={errorMessage}
          onRetry={handleAnalyse}
          isRetrying={isLoading}
        />
      )}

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
          isStale={isStale}
          headingRef={triageHeadingRef}
        />
      </div>

      {result && brief && (
        <section
          aria-label="Editable project outputs"
          className={`flex flex-col gap-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-opacity ${
            isStale ? "opacity-60" : ""
          }`}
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
