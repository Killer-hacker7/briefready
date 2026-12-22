"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useUndoRedo } from "@/hooks/useUndoRedo";
import { getUndoRedoShortcutAction } from "@/lib/history";
import { MIN_INPUT_CHARS } from "@/lib/constants";
import { formatEmailDraftForDisplay } from "@/lib/format";
import type { SamplePreset } from "@/lib/presets";
import { SAMPLE_CLIENT_REQUEST } from "@/lib/sample-response";
import { DEFAULT_PROFILE_ID } from "@/lib/profiles";
import { exportDocx, exportPdf } from "@/lib/export";
import { findMatchingBriefField } from "@/lib/readiness";
import {
  ProfileIdSchema,
  TriageResponseSchema,
  type Brief,
  type ChecklistEntry,
  type ChecklistOwner,
  type ClientQuestion,
  type Group,
  type ProfileId,
  type Status,
  type TriageResponse,
} from "@/lib/schema";
import {
  addBriefToStore,
  AUTOSAVE_DEBOUNCE_MS,
  createEmptyWorkspacePayload,
  createExternalStorageHandler,
  createInitialBriefStore,
  deleteBriefFromStore,
  loadMultiBriefStore,
  renameBriefInStore,
  saveMultiBriefStore,
  updateActiveBriefData,
  type MultiBriefStore,
  type WorkspaceSavePayload,
} from "@/lib/storage";
import { attachQuoteOffsets } from "@/lib/verify";
import { hasRestoredBriefData } from "@/lib/restore-banner";
import { BriefSwitcher } from "./BriefSwitcher";
import { ErrorBanner } from "./ErrorBanner";
import { InputPane } from "./InputPane";
import { MobileActionBar } from "./MobileActionBar";
import { OutputTabs } from "./OutputTabs";
import { PresetButtons } from "./PresetButtons";
import { RestoreBanner } from "./RestoreBanner";
import { Toast } from "./Toast";
import { TriagePreview } from "./TriagePreview";

const CLIENT_TIMEOUT_MS = 55_000;

function mapHttpError(status: number, serverMessage?: string): string {
  if (status === 400) {
    return serverMessage || "Please check your request text (1–5,000 characters).";
  }
  if (status === 429) {
    return (
      serverMessage ||
      "Too many requests, wait 60 seconds"
    );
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
  const [externalUpdatePending, setExternalUpdatePending] = useState(false);
  const [confirmingNewBrief, setConfirmingNewBrief] = useState(false);
  const [showRestoreBanner, setShowRestoreBanner] = useState(false);
  const [selectedStatuses, setSelectedStatuses] = useState<Status[]>([]);
  const [selectedGroups, setSelectedGroups] = useState<Group[]>([]);
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const [flashedItemId, setFlashedItemId] = useState<string | null>(null);
  const [selectedProfile, setSelectedProfile] =
    useState<ProfileId>(DEFAULT_PROFILE_ID);
  const [briefStore, setBriefStore] = useState<MultiBriefStore>(() =>
    createInitialBriefStore(0)
  );
  const briefStoreRef = useRef<MultiBriefStore>(briefStore);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const triageHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const confirmClearRef = useRef<HTMLButtonElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);
  const hasHydratedRef = useRef(false);
  const {
    canUndo,
    canRedo,
    record: recordHistory,
    undo: undoHistory,
    redo: redoHistory,
    reset: resetHistory,
  } = useUndoRedo<string | ChecklistEntry[]>();

  const applyHistoryPatch = useCallback(
    (field: string, value: string | ChecklistEntry[]) => {
      if (field === "summary" && typeof value === "string") {
        setBrief((prev) => (prev ? { ...prev, projectSummary: value } : prev));
        return;
      }
      if (field.startsWith("field:") && typeof value === "string") {
        const key = field.slice("field:".length);
        setBrief((prev) =>
          prev
            ? {
                ...prev,
                fields: prev.fields.map((f) =>
                  f.key === key ? { ...f, value } : f
                ),
              }
            : prev
        );
        return;
      }
      if (field === "checklist" && Array.isArray(value)) {
        setChecklist(value);
      }
    },
    []
  );

  const handleUndo = useCallback(() => {
    const patch = undoHistory();
    if (patch) {
      applyHistoryPatch(patch.field, patch.before);
    }
  }, [undoHistory, applyHistoryPatch]);

  const handleRedo = useCallback(() => {
    const patch = redoHistory();
    if (patch) {
      applyHistoryPatch(patch.field, patch.after);
    }
  }, [redoHistory, applyHistoryPatch]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const active = document.activeElement;
      const isInsideEditor =
        active instanceof HTMLElement &&
        Boolean(active.closest("[data-undo-scope='true']"));

      const action = getUndoRedoShortcutAction(event, isInsideEditor);
      if (!action) return;

      event.preventDefault();
      if (action === "redo") {
        handleRedo();
      } else {
        handleUndo();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleUndo, handleRedo]);

  const triggerFlash = (itemId: string) => {
    setActiveItemId(itemId);
    setFlashedItemId(itemId);
    if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => {
      setFlashedItemId(null);
    }, 1400);
  };

  const handleToggleStatus = (status: Status) => {
    setSelectedStatuses((prev) =>
      prev.includes(status) ? prev.filter((s) => s !== status) : [...prev, status]
    );
  };

  const handleToggleGroup = (group: Group) => {
    setSelectedGroups((prev) =>
      prev.includes(group) ? prev.filter((g) => g !== group) : [...prev, group]
    );
  };

  const handleClearFilters = () => {
    setSelectedStatuses([]);
    setSelectedGroups([]);
  };

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  };

  const applyWorkspaceData = useCallback(
    (data: WorkspaceSavePayload, restoreFilters: boolean) => {
      const restoredResult =
        data.result && data.analysedText !== null
          ? {
              ...data.result,
              items: attachQuoteOffsets(data.result.items, data.analysedText),
            }
          : data.result;

      setInputText(data.inputText);
      setAnalysedText(data.analysedText);
      setResult(restoredResult);
      setBrief(data.brief);
      setChecklist(data.checklist);
      setEmailDraft(data.emailDraft);
      setSelectedStatuses(
        restoreFilters ? (data.activeFilters?.statuses ?? []) : []
      );
      setSelectedGroups(
        restoreFilters ? (data.activeFilters?.groups ?? []) : []
      );
      const parsedProfile = ProfileIdSchema.safeParse(data.selectedProfile);
      setSelectedProfile(
        parsedProfile.success ? parsedProfile.data : DEFAULT_PROFILE_ID
      );
      setActiveItemId(null);
      setFlashedItemId(null);
      setErrorMessage(null);
      setConfirmingNewBrief(false);
    },
    []
  );

  useEffect(() => {
    const restoreTimer = setTimeout(() => {
      const loaded = loadMultiBriefStore();
      if (loaded) {
        briefStoreRef.current = loaded;
        setBriefStore(loaded);
        const active =
          loaded.briefs.find((b) => b.id === loaded.activeBriefId) ??
          loaded.briefs[0];
        if (active) {
          applyWorkspaceData(active.data, true);
          if (hasRestoredBriefData(active.data)) {
            setShowRestoreBanner(true);
          }
        }
      } else {
        const fresh = createInitialBriefStore();
        briefStoreRef.current = fresh;
        setBriefStore(fresh);
      }
      hasHydratedRef.current = true;
    }, 0);

    return () => {
      clearTimeout(restoreTimer);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      abortControllerRef.current?.abort();
    };
  }, [applyWorkspaceData]);

  useEffect(() => {
    const handleStorage = createExternalStorageHandler(() => {
      setExternalUpdatePending(true);
    });
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const handleReloadFromOtherTab = () => {
    const loaded = loadMultiBriefStore();
    if (loaded) {
      briefStoreRef.current = loaded;
      setBriefStore(loaded);
      const active =
        loaded.briefs.find((b) => b.id === loaded.activeBriefId) ??
        loaded.briefs[0];
      if (active) {
        applyWorkspaceData(active.data, true);
      }
    }
    resetHistory();
    setExternalUpdatePending(false);
  };

  useEffect(() => {
    if (!hasHydratedRef.current || externalUpdatePending) return;

    const timer = setTimeout(() => {
      const nextStore = updateActiveBriefData(briefStoreRef.current, {
        inputText,
        analysedText,
        result,
        brief,
        checklist,
        emailDraft,
        activeFilters: {
          statuses: selectedStatuses,
          groups: selectedGroups,
        },
        selectedProfile,
      });
      briefStoreRef.current = nextStore;
      setBriefStore(nextStore);

      const saveResult = saveMultiBriefStore(nextStore);
      if (!saveResult.ok && saveResult.quotaExceeded) {
        showToast("Couldn't save locally");
      }
    }, AUTOSAVE_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [
    inputText,
    analysedText,
    result,
    brief,
    checklist,
    emailDraft,
    selectedStatuses,
    selectedGroups,
    selectedProfile,
    externalUpdatePending,
  ]);

  const flushCurrentToStore = (): MultiBriefStore => {
    const flushed = updateActiveBriefData(briefStoreRef.current, {
      inputText,
      analysedText,
      result,
      brief,
      checklist,
      emailDraft,
      activeFilters: {
        statuses: selectedStatuses,
        groups: selectedGroups,
      },
      selectedProfile,
    });
    briefStoreRef.current = flushed;
    return flushed;
  };

  const commitStoreUpdate = (nextStore: MultiBriefStore) => {
    briefStoreRef.current = nextStore;
    setBriefStore(nextStore);
    if (externalUpdatePending) return;
    const saveResult = saveMultiBriefStore(nextStore);
    if (!saveResult.ok && saveResult.quotaExceeded) {
      showToast("Couldn't save locally");
    }
  };

  const handleSelectBrief = (id: string) => {
    if (isLoading || id === briefStoreRef.current.activeBriefId) return;
    const flushed = flushCurrentToStore();
    const target = flushed.briefs.find((b) => b.id === id);
    if (!target) return;

    abortControllerRef.current?.abort();
    resetHistory();
    const nextStore: MultiBriefStore = { ...flushed, activeBriefId: id };
    commitStoreUpdate(nextStore);
    applyWorkspaceData(target.data, false);
  };

  const handleNewBrief = () => {
    if (isLoading) return;
    const flushed = flushCurrentToStore();
    const added = addBriefToStore(flushed);
    if (!added.ok) return;

    abortControllerRef.current?.abort();
    resetHistory();
    commitStoreUpdate(added.store);
    applyWorkspaceData(added.created.data, false);
  };

  const handleRenameBrief = (id: string, title: string) => {
    const flushed = flushCurrentToStore();
    const nextStore = renameBriefInStore(flushed, id, title);
    commitStoreUpdate(nextStore);
  };

  const handleDeleteBrief = (id: string) => {
    if (isLoading) return;
    const flushed = flushCurrentToStore();
    const wasActive = flushed.activeBriefId === id;
    const nextStore = deleteBriefFromStore(flushed, id);
    commitStoreUpdate(nextStore);

    if (wasActive) {
      abortControllerRef.current?.abort();
      resetHistory();
      const nextActive =
        nextStore.briefs.find((b) => b.id === nextStore.activeBriefId) ??
        nextStore.briefs[0];
      applyWorkspaceData(
        nextActive ? nextActive.data : createEmptyWorkspacePayload(),
        false
      );
    }
  };

  const handleStartNewBrief = () => {
    abortControllerRef.current?.abort();
    resetHistory();
    const emptyData = createEmptyWorkspacePayload();
    applyWorkspaceData(emptyData, false);
    const nextStore = updateActiveBriefData(briefStoreRef.current, emptyData);
    commitStoreUpdate(nextStore);
    setShowRestoreBanner(false);
    showToast("Started a new brief");
  };

  const handleBannerStartNewBrief = () => {
    setConfirmingNewBrief(true);
    requestAnimationFrame(() => confirmClearRef.current?.focus());
  };

  const handleUseSample = () => {
    setInputText(SAMPLE_CLIENT_REQUEST);
    setErrorMessage(null);
  };

  const runAnalysis = async (
    requestText: string,
    presetLabel: string | null
  ) => {
    if (!requestText.trim()) return;

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const requestId = ++requestIdRef.current;

    let timedOut = false;
    const timeoutTimer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CLIENT_TIMEOUT_MS);

    setIsLoading(true);
    setLoadingPresetLabel(presetLabel);
    setErrorMessage(null);
    setResult(null);
    setAnalysedText(null);
    setBrief(null);
    setChecklist([]);
    setEmailDraft("");
    setSelectedStatuses([]);
    setSelectedGroups([]);
    setActiveItemId(null);
    setFlashedItemId(null);
    resetHistory();

    try {
      const response = await fetch("/api/triage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: requestText, profile: selectedProfile }),
        signal: controller.signal,
      });

      if (requestId !== requestIdRef.current) return;

      const payload: unknown = await response.json().catch(() => null);
      if (requestId !== requestIdRef.current) return;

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
      if (requestId !== requestIdRef.current) return;
      if (err instanceof Error && err.name === "AbortError" && !timedOut) {
        return;
      }
      setErrorMessage(
        timedOut || (err instanceof Error && err.name === "TimeoutError")
          ? "The request took too long and timed out. Please try again."
          : "No connection to the server. Check your internet connection and try again."
      );
    } finally {
      clearTimeout(timeoutTimer);
      if (requestId === requestIdRef.current) {
        setIsLoading(false);
        setLoadingPresetLabel(null);
      }
    }
  };

  const handleAnalyse = () => {
    if (isLoading) return;
    void runAnalysis(inputText, null);
  };

  const handleSelectPreset = (preset: SamplePreset) => {
    if (isLoading) return;
    setInputText(preset.text);
    void runAnalysis(preset.text, preset.label);
  };

  const handleUpdateSummary = (projectSummary: string) => {
    if (brief) {
      recordHistory("summary", brief.projectSummary, projectSummary);
    }
    setBrief((prev) => (prev ? { ...prev, projectSummary } : prev));
  };

  const handleUpdateField = (key: string, value: string) => {
    const currentField = brief?.fields.find((f) => f.key === key);
    if (currentField) {
      recordHistory(`field:${key}`, currentField.value, value);
    }
    setBrief((prev) =>
      prev
        ? {
            ...prev,
            fields: prev.fields.map((f) => (f.key === key ? { ...f, value } : f)),
          }
        : prev
    );
  };

  const handleResolveQuestion = (question: ClientQuestion, answer: string) => {
    if (!brief) return;
    const matched = findMatchingBriefField(brief, question, result?.items);
    if (matched) {
      handleUpdateField(matched.key, answer);
      showToast(`Updated ${matched.label}`);
      return;
    }

    const sourceItem = result?.items.find((i) => i.id === question.itemId);
    const newKey = `q-${question.itemId}`;
    const newLabel = sourceItem?.label ?? `Clarification ${question.priority}`;
    recordHistory(`field:${newKey}`, "TBC", answer);
    setBrief((prev) =>
      prev
        ? {
            ...prev,
            fields: [
              ...prev.fields,
              {
                key: newKey,
                label: newLabel,
                value: answer,
                itemIds: [question.itemId],
              },
            ],
          }
        : prev
    );
    showToast(`Updated ${newLabel}`);
  };

  const handleToggleChecklist = (id: string) => {
    const next = checklist.map((item) =>
      item.id === id ? { ...item, done: !item.done } : item
    );
    recordHistory("checklist", checklist, next);
    setChecklist(next);
  };

  const handleAddChecklist = (owner: ChecklistOwner, text: string) => {
    const next: ChecklistEntry[] = [
      ...checklist,
      { id: `c-${Date.now()}`, text, owner, done: false, itemIds: [] },
    ];
    recordHistory("checklist", checklist, next);
    setChecklist(next);
  };

  const handleRemoveChecklist = (id: string) => {
    const next = checklist.filter((item) => item.id !== id);
    recordHistory("checklist", checklist, next);
    setChecklist(next);
  };

  const getExportData = () => {
    if (!result || !brief) return null;
    const activeEntry = briefStore.briefs.find(
      (b) => b.id === briefStore.activeBriefId
    );
    return {
      title: activeEntry?.title || brief.projectSummary || "Project Brief",
      brief,
      items: result.items,
      questions: result.clientQuestions,
      emailDraft,
    };
  };

  const handleExportWord = async () => {
    const data = getExportData();
    if (!data) return;
    try {
      await exportDocx(data);
      showToast("Exported Word (.docx)");
    } catch {
      showToast("Could not export brief");
    }
  };

  const handleExportPdf = async () => {
    const data = getExportData();
    if (!data) return;
    try {
      await exportPdf(data);
      showToast("Exported PDF (.pdf)");
    } catch {
      showToast("Could not export brief");
    }
  };

  const isEmpty = inputText.trim().length < MIN_INPUT_CHARS;
  const isStale = Boolean(
    result && analysedText !== null && inputText !== analysedText
  );

  return (
    <div>
      <RestoreBanner
        visible={showRestoreBanner}
        isLoading={isLoading}
        onStartNewBrief={handleBannerStartNewBrief}
        onDismiss={() => setShowRestoreBanner(false)}
      />

      <div className="flex flex-col gap-4">
      {externalUpdatePending && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs text-[var(--text)]"
        >
          <span>
            BriefReady was updated in another tab. Reload to see the latest.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReloadFromOtherTab}
              className="inline-flex min-h-9 items-center rounded-[8px] bg-[var(--accent)] px-3 text-xs font-semibold text-white hover:opacity-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              Reload
            </button>
            <button
              type="button"
              onClick={() => setExternalUpdatePending(false)}
              className="inline-flex min-h-9 items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--muted)] hover:text-[var(--text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <BriefSwitcher
        briefs={briefStore.briefs}
        activeBriefId={briefStore.activeBriefId}
        disabled={isLoading}
        onSelect={handleSelectBrief}
        onNew={handleNewBrief}
        onRename={handleRenameBrief}
        onDelete={handleDeleteBrief}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <PresetButtons
          onSelectPreset={handleSelectPreset}
          isLoading={isLoading}
          activePresetLabel={loadingPresetLabel}
        />

        {(inputText.trim().length > 0 || result !== null) && !isLoading && (
          <div className="flex items-center gap-2">
            {confirmingNewBrief ? (
              <>
                <span className="text-xs font-medium text-[var(--muted)]">
                  Clear current brief?
                </span>
                <button
                  ref={confirmClearRef}
                  type="button"
                  onClick={handleStartNewBrief}
                  className="inline-flex min-h-9 items-center rounded-[8px] border border-[var(--missing)] bg-[var(--missing-bg)] px-3 text-xs font-semibold text-[var(--missing)] transition-colors hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  Confirm clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingNewBrief(false)}
                  className="inline-flex min-h-9 items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingNewBrief(true)}
                className="inline-flex min-h-9 items-center rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text)] transition-colors hover:bg-[var(--bg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                Start new brief
              </button>
            )}
          </div>
        )}
      </div>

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
            profile={selectedProfile}
            onChangeProfile={setSelectedProfile}
            items={result?.items}
            isStale={isStale}
            activeItemId={activeItemId}
            onHoverItem={setActiveItemId}
            onSelectHighlight={triggerFlash}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <TriagePreview
            result={result}
            isLoading={isLoading}
            loadingLabel={loadingPresetLabel}
            isStale={isStale}
            headingRef={triageHeadingRef}
            selectedStatuses={selectedStatuses}
            selectedGroups={selectedGroups}
            onToggleStatus={handleToggleStatus}
            onToggleGroup={handleToggleGroup}
            onClearFilters={handleClearFilters}
            activeItemId={activeItemId}
            flashedItemId={flashedItemId}
            onHoverItem={setActiveItemId}
            onSelectItem={triggerFlash}
          />

          {result && brief && (
            <OutputTabs
              brief={brief}
              items={result.items}
              checklist={checklist}
              questions={result.clientQuestions}
              emailDraft={emailDraft}
              isStale={isStale}
              onUpdateSummary={handleUpdateSummary}
              onUpdateField={handleUpdateField}
              onResolveQuestion={handleResolveQuestion}
              onToggleChecklist={handleToggleChecklist}
              onAddChecklist={handleAddChecklist}
              onRemoveChecklist={handleRemoveChecklist}
              onUpdateEmail={setEmailDraft}
              onCopied={(label) => showToast(`${label} copied to clipboard`)}
              onCopyFailed={() => showToast("Could not copy to clipboard")}
              activeItemId={activeItemId}
              flashedItemId={flashedItemId}
              onHoverItem={setActiveItemId}
              onSelectItem={triggerFlash}
              canUndo={canUndo}
              canRedo={canRedo}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onExportWord={handleExportWord}
              onExportPdf={handleExportPdf}
              exportDisabled={!result || !brief}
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
        onExportWord={handleExportWord}
        onExportPdf={handleExportPdf}
      />

      <Toast message={toastMessage} />
      </div>
    </div>
  );
}
