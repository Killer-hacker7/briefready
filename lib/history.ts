export const MAX_HISTORY_ENTRIES = 50;
export const HISTORY_GROUP_WINDOW_MS = 500;

export interface HistoryPatch<T = unknown> {
  field: string;
  before: T;
  after: T;
  timestamp: number;
}

export interface HistoryState<T = unknown> {
  undoStack: HistoryPatch<T>[];
  redoStack: HistoryPatch<T>[];
}

export function createHistoryState<T = unknown>(): HistoryState<T> {
  return {
    undoStack: [],
    redoStack: [],
  };
}

/**
 * Pushes a per-field patch onto the undo stack, grouping rapid edits on the same
 * field within HISTORY_GROUP_WINDOW_MS (500ms) and capping at MAX_HISTORY_ENTRIES (50).
 * Always clears the redo stack.
 */
export function pushPatch<T>(
  state: HistoryState<T>,
  patch: { field: string; before: T; after: T },
  now: number = Date.now()
): HistoryState<T> {
  if (Object.is(patch.before, patch.after)) {
    return state;
  }

  const nextUndo = [...state.undoStack];
  const top = nextUndo[nextUndo.length - 1];

  if (
    top &&
    top.field === patch.field &&
    now - top.timestamp <= HISTORY_GROUP_WINDOW_MS
  ) {
    if (Object.is(top.before, patch.after)) {
      nextUndo.pop();
    } else {
      nextUndo[nextUndo.length - 1] = {
        field: top.field,
        before: top.before,
        after: patch.after,
        timestamp: now,
      };
    }
  } else {
    nextUndo.push({
      field: patch.field,
      before: patch.before,
      after: patch.after,
      timestamp: now,
    });
    if (nextUndo.length > MAX_HISTORY_ENTRIES) {
      nextUndo.splice(0, nextUndo.length - MAX_HISTORY_ENTRIES);
    }
  }

  return {
    undoStack: nextUndo,
    redoStack: [],
  };
}

export function stepUndo<T>(state: HistoryState<T>): {
  state: HistoryState<T>;
  patch: HistoryPatch<T> | null;
} {
  if (state.undoStack.length === 0) {
    return { state, patch: null };
  }

  const nextUndo = state.undoStack.slice(0, -1);
  const patch = state.undoStack[state.undoStack.length - 1];
  const nextRedo = [...state.redoStack, patch];

  return {
    state: {
      undoStack: nextUndo,
      redoStack: nextRedo,
    },
    patch,
  };
}

export function stepRedo<T>(state: HistoryState<T>): {
  state: HistoryState<T>;
  patch: HistoryPatch<T> | null;
} {
  if (state.redoStack.length === 0) {
    return { state, patch: null };
  }

  const nextRedo = state.redoStack.slice(0, -1);
  const patch = state.redoStack[state.redoStack.length - 1];
  const nextUndo = [...state.undoStack, patch];

  return {
    state: {
      undoStack: nextUndo,
      redoStack: nextRedo,
    },
    patch,
  };
}

/**
 * Determines whether a keyboard event inside the editor scope triggers undo or redo.
 * Supports Ctrl/Cmd+Z (undo), Ctrl/Cmd+Shift+Z (redo), and Ctrl/Cmd+Y (redo).
 */
export function getUndoRedoShortcutAction(
  event: { key: string; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean; altKey: boolean },
  isInsideEditorScope: boolean
): "undo" | "redo" | null {
  if (!isInsideEditorScope) return null;
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return null;

  const key = event.key.toLowerCase();
  if (key === "y" && !event.shiftKey) {
    return "redo";
  }
  if (key === "z") {
    return event.shiftKey ? "redo" : "undo";
  }
  return null;
}
