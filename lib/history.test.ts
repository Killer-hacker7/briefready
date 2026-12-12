import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  createHistoryState,
  getUndoRedoShortcutAction,
  HISTORY_GROUP_WINDOW_MS,
  MAX_HISTORY_ENTRIES,
  pushPatch,
  stepRedo,
  stepUndo,
} from "./history";

describe("per-field undo/redo history (lib/history.ts)", () => {
  it("pushes patches and steps through undo and redo", () => {
    let state = createHistoryState<string>();
    state = pushPatch(state, { field: "summary", before: "v0", after: "v1" }, 1000);
    state = pushPatch(state, { field: "field:budget", before: "TBC", after: "$4,500" }, 2000);

    assert.equal(state.undoStack.length, 2);
    assert.equal(state.redoStack.length, 0);

    const u1 = stepUndo(state);
    assert.equal(u1.patch?.field, "field:budget");
    assert.equal(u1.patch?.before, "TBC");
    assert.equal(u1.state.undoStack.length, 1);
    assert.equal(u1.state.redoStack.length, 1);

    const u2 = stepUndo(u1.state);
    assert.equal(u2.patch?.field, "summary");
    assert.equal(u2.patch?.before, "v0");
    assert.equal(u2.state.undoStack.length, 0);
    assert.equal(u2.state.redoStack.length, 2);

    // Undo on empty stack is a no-op
    const u3 = stepUndo(u2.state);
    assert.equal(u3.patch, null);

    // Redo restores in order
    const r1 = stepRedo(u2.state);
    assert.equal(r1.patch?.field, "summary");
    assert.equal(r1.patch?.after, "v1");

    const r2 = stepRedo(r1.state);
    assert.equal(r2.patch?.field, "field:budget");
    assert.equal(r2.patch?.after, "$4,500");

    // Redo on empty stack is a no-op
    const r3 = stepRedo(r2.state);
    assert.equal(r3.patch, null);
  });

  it("clears the redo stack when a new edit is pushed", () => {
    let state = createHistoryState<string>();
    state = pushPatch(state, { field: "summary", before: "a", after: "b" }, 1000);
    state = pushPatch(state, { field: "summary", before: "b", after: "c" }, 2000);

    const undone = stepUndo(state);
    assert.equal(undone.state.redoStack.length, 1);

    const next = pushPatch(
      undone.state,
      { field: "summary", before: "b", after: "d" },
      3000
    );
    assert.equal(next.redoStack.length, 0);
    assert.equal(next.undoStack[next.undoStack.length - 1].after, "d");
  });

  it("caps the undo stack at 50 entries, dropping the oldest", () => {
    let state = createHistoryState<string>();
    for (let i = 0; i < MAX_HISTORY_ENTRIES + 10; i++) {
      state = pushPatch(
        state,
        { field: "summary", before: `v${i}`, after: `v${i + 1}` },
        i * (HISTORY_GROUP_WINDOW_MS + 100)
      );
    }

    assert.equal(state.undoStack.length, MAX_HISTORY_ENTRIES);
    assert.equal(state.undoStack[0].before, "v10");
    assert.equal(
      state.undoStack[state.undoStack.length - 1].after,
      `v${MAX_HISTORY_ENTRIES + 10}`
    );
  });

  it("groups rapid typing on the same field within 500ms into one entry", () => {
    let state = createHistoryState<string>();
    state = pushPatch(state, { field: "summary", before: "", after: "H" }, 1000);
    state = pushPatch(state, { field: "summary", before: "H", after: "He" }, 1150);
    state = pushPatch(state, { field: "summary", before: "He", after: "Hel" }, 1350);

    assert.equal(state.undoStack.length, 1);
    assert.equal(state.undoStack[0].before, "");
    assert.equal(state.undoStack[0].after, "Hel");

    // Different field does not group even within 500ms
    state = pushPatch(
      state,
      { field: "field:budget", before: "TBC", after: "$500" },
      1400
    );
    assert.equal(state.undoStack.length, 2);

    // Same field after > 500ms creates a new entry
    state = pushPatch(
      state,
      { field: "field:budget", before: "$500", after: "$5,000" },
      1400 + HISTORY_GROUP_WINDOW_MS + 1
    );
    assert.equal(state.undoStack.length, 3);
  });

  it("ignores identical before/after values and cancels grouped no-op round trips", () => {
    let state = createHistoryState<string>();
    state = pushPatch(state, { field: "field:budget", before: "TBC", after: "TBC" }, 1000);
    assert.equal(state.undoStack.length, 0);

    // Rapidly changing "TBC" -> "" -> "TBC" within 500ms leaves no history entry
    state = pushPatch(state, { field: "field:budget", before: "TBC", after: "" }, 1000);
    state = pushPatch(state, { field: "field:budget", before: "", after: "TBC" }, 1200);
    assert.equal(state.undoStack.length, 0);
  });

  it("handles Ctrl+Y, Cmd+Shift+Z, and Ctrl/Cmd+Z only when focus is inside the editor/header scope", () => {
    assert.equal(
      getUndoRedoShortcutAction(
        { key: "y", ctrlKey: true, metaKey: false, shiftKey: false, altKey: false },
        true
      ),
      "redo"
    );
    assert.equal(
      getUndoRedoShortcutAction(
        { key: "z", ctrlKey: false, metaKey: true, shiftKey: true, altKey: false },
        true
      ),
      "redo"
    );
    assert.equal(
      getUndoRedoShortcutAction(
        { key: "z", ctrlKey: true, metaKey: false, shiftKey: false, altKey: false },
        true
      ),
      "undo"
    );
    // Outside editor scope -> ignored
    assert.equal(
      getUndoRedoShortcutAction(
        { key: "y", ctrlKey: true, metaKey: false, shiftKey: false, altKey: false },
        false
      ),
      null
    );
  });
});
