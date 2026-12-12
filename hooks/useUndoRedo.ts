"use client";

import { useCallback, useRef, useState } from "react";
import {
  createHistoryState,
  pushPatch,
  stepRedo,
  stepUndo,
  type HistoryPatch,
  type HistoryState,
} from "@/lib/history";

export interface UseUndoRedoResult<T = unknown> {
  canUndo: boolean;
  canRedo: boolean;
  record: (field: string, before: T, after: T) => void;
  undo: () => HistoryPatch<T> | null;
  redo: () => HistoryPatch<T> | null;
  reset: () => void;
}

/**
 * In-memory per-field undo/redo history hook (max 50 entries, 500ms typing grouping).
 */
export function useUndoRedo<T = unknown>(): UseUndoRedoResult<T> {
  const stateRef = useRef<HistoryState<T>>(createHistoryState<T>());
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const sync = useCallback((next: HistoryState<T>) => {
    stateRef.current = next;
    setCanUndo(next.undoStack.length > 0);
    setCanRedo(next.redoStack.length > 0);
  }, []);

  const record = useCallback(
    (field: string, before: T, after: T) => {
      const next = pushPatch(stateRef.current, { field, before, after });
      if (next !== stateRef.current) {
        sync(next);
      }
    },
    [sync]
  );

  const undo = useCallback(() => {
    const { state: next, patch } = stepUndo(stateRef.current);
    if (patch) {
      sync(next);
    }
    return patch;
  }, [sync]);

  const redo = useCallback(() => {
    const { state: next, patch } = stepRedo(stateRef.current);
    if (patch) {
      sync(next);
    }
    return patch;
  }, [sync]);

  const reset = useCallback(() => {
    sync(createHistoryState<T>());
  }, [sync]);

  return {
    canUndo,
    canRedo,
    record,
    undo,
    redo,
    reset,
  };
}
