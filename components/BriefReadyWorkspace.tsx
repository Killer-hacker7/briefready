"use client";

import { useEffect, useRef, useState } from "react";
import { MIN_INPUT_CHARS } from "@/lib/constants";
import { formatEmailDraftForDisplay } from "@/lib/format";
import type { SamplePreset } from "@/lib/presets";
import { SAMPLE_CLIENT_REQUEST } from "@/lib/sample-response";
import {
  TriageResponseSchema,
  type Brief,
  type ChecklistEntry,
  type ChecklistOwner,
  type TriageResponse,
} from "@/lib/schema";
import { ErrorBanner } from "./ErrorBanner";
import { InputPane } from "./InputPane";
import { MobileActionBar } from "./MobileActionBar";
import { OutputTabs } from "./OutputTabs";
import { PresetButtons } from "./PresetButtons";
import { Toast } from "./Toast";
import { TriagePreview } from "./TriagePreview";

const CLIENT_TIMEOUT_MS = 55_000;

function mapHttpError(status: number, serverMessage?: string): string {
  if (status === 400) {
    return serverMessage || "Please check your request text (1–5,000 characters).";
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
 * Main interactive workspace: pairs InputPane on the left with TriagePreview
 * and OutputTabs on the right, backed by POST /api/triage.
 */
export function BriefReadyWorkspace() {
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [loadingPresetLabel, setLoadingPresetLabel] = useState<string | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<TriageResponse | null>(null);
  const [analysedText, setAnalysedText] = useState<string | null>(null);
  const [brief, setBrief] = useState<Brief | null>(null);
  const [checklist, setChecklist] = useState<ChecklistEntry[]>([]);
  const [emailDraft, setEmailDraft] = useState("");
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triageHeadingRef = useRef<HTMLHeadingElement | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  const handleUseSample = () => {
    setInputText(SAMPLE_CLIENT_REQUEST);
    setErrorMessage(null);
  };

  const runAnalysis = async (
    requestText: string,
    presetLabel: string | null
  ) => {
    if (!requestText.trim() || isLoading) return;

    setIsLoading(true);
    setLoadingPresetLabel(presetLabel);
    setErrorMessage(null);
    setResult(null);
    setAnalysedText(null);
    setBrief(null);
    setChecklist([]);
    setEmailDraft("");

    try {
      const response = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: requestText }),
        signal: AbortSignal.timeout(CLIENT_TIMEOUT_MS),
      });

      const payload: unknown = await response.json().catch(() => null);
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
      setEmailDraft(formatEmailDraftForDisplay(parsed.data.emailDraft));
      requestAnimationFrame(() => triageHeadingRef.current?.focus());
    } catch (err) {
      setErrorMessage(
        err instanceof Error && err.name === "TimeoutError"
          ? "The request took too long and timed out. Please try again."
          : "No connection to the server. Check your internet connection and try again."
      );
    } finally {
      setIsLoading(false);
      setLoadingPresetLabel(null);
    }
  };

  const handleAnalyse = () => runAnalysis(inputText, null);

  const handleSelectPreset = (preset: SamplePreset) => {
    if (isLoading) return;
    setInputText(preset.text);
    void runAnalysis(preset.text, preset.label);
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
    setChecklist((prev) => [
      ...prev,
      { id: `c-${Date.now()}`, text, owner, done: false, itemIds: [] },
    ]);
  };

  const handleRemoveChecklist = (id: string) => {
    setChecklist((prev) => prev.filter((item) => item.id !== id));
  };

  const isEmpty = inputText.trim().length < MIN_INPUT_CHARS;
  const isStale = Boolean(
    result && analysedText !== null && inputText !== analysedText
  );

  return (
    <div className="flex flex-col gap-6">
      <PresetButtons
        onSelectPreset={handleSelectPreset}
        isLoading={isLoading}
        activePresetLabel={loadingPresetLabel}
      />

      {errorMessage && (
        <ErrorBanner
          message={errorMessage}
          onRetry={handleAnalyse}
          isRetrying={isLoading}
        />
      )}

      <div className="grid gap-6 md:grid-cols-2 md:items-start">
        <div className="md:sticky md:top-6">
          <InputPane
            value={inputText}
            onChange={setInputText}
            onAnalyse={handleAnalyse}
            onUseSample={handleUseSample}
            isLoading={isLoading}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <TriagePreview
            result={result}
            isLoading={isLoading}
            loadingLabel={loadingPresetLabel}
            isStale={isStale}
            headingRef={triageHeadingRef}
          />

          {result && brief && (
            <OutputTabs
              brief={brief}
              checklist={checklist}
              questions={result.clientQuestions}
              emailDraft={emailDraft}
              isStale={isStale}
              onUpdateSummary={handleUpdateSummary}
              onUpdateField={handleUpdateField}
              onToggleChecklist={handleToggleChecklist}
              onAddChecklist={handleAddChecklist}
              onRemoveChecklist={handleRemoveChecklist}
              onUpdateEmail={setEmailDraft}
              onCopied={(label) => showToast(`${label} copied to clipboard`)}
              onCopyFailed={() => showToast("Could not copy to clipboard")}
            />
          )}
        </div>
      </div>

      <MobileActionBar
        hasResult={Boolean(result && brief)}
        isEmpty={isEmpty}
        isLoading={isLoading}
        onAnalyse={handleAnalyse}
        brief={brief}
        checklist={checklist}
        questions={result?.clientQuestions ?? []}
        emailDraft={emailDraft}
        onCopied={(label) => showToast(`${label} copied to clipboard`)}
        onCopyFailed={() => showToast("Could not copy to clipboard")}
      />

      <Toast message={toastMessage} />
    </div>
  );
}
