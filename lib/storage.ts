import { z } from "zod";
import {
  BriefSchema,
  ChecklistEntrySchema,
  GroupSchema,
  StatusSchema,
  TriageResponseSchema,
} from "./schema";

export const STORAGE_KEY = "briefready:v1";
export const STORAGE_VERSION = 1 as const;
export const AUTOSAVE_DEBOUNCE_MS = 500;
export const MAX_BRIEFS = 5;
export const BRIEF_LIMIT_MESSAGE =
  "Limit of 5 reached, delete one to add another";

export const ActiveFiltersSchema = z.object({
  statuses: z.array(StatusSchema),
  groups: z.array(GroupSchema),
});

export const WorkspaceDataSchema = z.object({
  inputText: z.string(),
  analysedText: z.string().nullable(),
  result: TriageResponseSchema.nullable(),
  brief: BriefSchema.nullable(),
  checklist: z.array(ChecklistEntrySchema),
  emailDraft: z.string(),
  activeFilters: ActiveFiltersSchema.optional(),
  selectedProfile: z.string().nullable().optional(),
});

export const SavedWorkspaceSchema = WorkspaceDataSchema.extend({
  version: z.literal(STORAGE_VERSION),
  savedAt: z.number().finite(),
});

export const SavedBriefEntrySchema = z.object({
  id: z.string().min(1),
  title: z.string(),
  isCustomTitle: z.boolean().optional(),
  updatedAt: z.number().finite(),
  data: WorkspaceDataSchema,
});

export const MultiBriefStoreSchema = z.object({
  version: z.literal(STORAGE_VERSION),
  activeBriefId: z.string().min(1),
  briefs: z.array(SavedBriefEntrySchema).min(1).max(MAX_BRIEFS),
});

export type SavedWorkspaceState = z.infer<typeof SavedWorkspaceSchema>;
export type WorkspaceSavePayload = z.infer<typeof WorkspaceDataSchema>;
export type SavedBriefEntry = z.infer<typeof SavedBriefEntrySchema>;
export type MultiBriefStore = z.infer<typeof MultiBriefStoreSchema>;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  key?(index: number): string | null;
  readonly length?: number;
}

export interface SaveResult {
  ok: boolean;
  quotaExceeded?: boolean;
}

function getDefaultStorage(): StorageLike | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isQuotaError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { name?: unknown; code?: unknown; message?: unknown };
  if (
    e.name === "QuotaExceededError" ||
    e.name === "NS_ERROR_DOM_QUOTA_REACHED"
  ) {
    return true;
  }
  if (e.code === 22 || e.code === 1014) {
    return true;
  }
  if (
    typeof e.message === "string" &&
    e.message.toLowerCase().includes("quota")
  ) {
    return true;
  }
  return false;
}

function removeOldestData(storage: StorageLike): void {
  try {
    const length = typeof storage.length === "number" ? storage.length : 0;
    const keys: string[] = [];
    if (typeof storage.key === "function") {
      for (let i = 0; i < length; i++) {
        const k = storage.key(i);
        if (k) keys.push(k);
      }
    }

    const olderBriefReadyKey = keys.find(
      (k) => k.startsWith("briefready:") && k !== STORAGE_KEY
    );
    if (olderBriefReadyKey) {
      storage.removeItem(olderBriefReadyKey);
      return;
    }

    const firstOtherKey = keys.find((k) => k !== STORAGE_KEY);
    if (firstOtherKey) {
      storage.removeItem(firstOtherKey);
      return;
    }

    storage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore cleanup errors; the retry attempt will determine success.
  }
}

function writeJsonWithQuotaRetry(
  value: unknown,
  storage: StorageLike | null
): SaveResult {
  if (!storage) {
    // localStorage disabled (e.g. private mode): keep working without saving.
    return { ok: true };
  }

  let serialized: string;
  try {
    serialized = JSON.stringify(value);
  } catch {
    return { ok: false };
  }

  try {
    storage.setItem(STORAGE_KEY, serialized);
    return { ok: true };
  } catch (err) {
    if (!isQuotaError(err)) {
      return { ok: false };
    }

    removeOldestData(storage);
    try {
      storage.setItem(STORAGE_KEY, serialized);
      return { ok: true };
    } catch {
      return { ok: false, quotaExceeded: true };
    }
  }
}

export function createEmptyWorkspacePayload(): WorkspaceSavePayload {
  return {
    inputText: "",
    analysedText: null,
    result: null,
    brief: null,
    checklist: [],
    emailDraft: "",
  };
}

/**
 * Derives a short brief title from the brief summary or first 40 characters of inputText.
 */
export function deriveBriefTitle(data: WorkspaceSavePayload): string {
  const source =
    data.brief?.projectSummary.trim() || data.inputText.trim() || "";
  if (!source) return "Untitled brief";
  const collapsed = source.replace(/\s+/g, " ").trim();
  return collapsed.length > 40 ? collapsed.slice(0, 40).trimEnd() : collapsed;
}

function nextBriefId(existingIds: Set<string>, now: number): string {
  let index = 1;
  while (existingIds.has(`brief-${index}`)) {
    index++;
  }
  return existingIds.size === 0 ? "brief-1" : `brief-${index}-${now}`;
}

export function createInitialBriefStore(
  now: number = Date.now()
): MultiBriefStore {
  const data = createEmptyWorkspacePayload();
  const entry: SavedBriefEntry = {
    id: "brief-1",
    title: "Untitled brief",
    updatedAt: now,
    data,
  };
  return {
    version: STORAGE_VERSION,
    activeBriefId: entry.id,
    briefs: [entry],
  };
}

export function addBriefToStore(
  store: MultiBriefStore,
  now: number = Date.now()
):
  | { ok: true; store: MultiBriefStore; created: SavedBriefEntry }
  | { ok: false; reason: "limit_reached" } {
  if (store.briefs.length >= MAX_BRIEFS) {
    return { ok: false, reason: "limit_reached" };
  }

  const existingIds = new Set(store.briefs.map((b) => b.id));
  const data = createEmptyWorkspacePayload();
  const created: SavedBriefEntry = {
    id: nextBriefId(existingIds, now),
    title: "Untitled brief",
    updatedAt: now,
    data,
  };

  return {
    ok: true,
    created,
    store: {
      ...store,
      activeBriefId: created.id,
      briefs: [...store.briefs, created],
    },
  };
}

export function renameBriefInStore(
  store: MultiBriefStore,
  id: string,
  title: string,
  now: number = Date.now()
): MultiBriefStore {
  const trimmed = title.trim().slice(0, 60);
  if (!trimmed) return store;

  return {
    ...store,
    briefs: store.briefs.map((b) =>
      b.id === id
        ? { ...b, title: trimmed, isCustomTitle: true, updatedAt: now }
        : b
    ),
  };
}

export function deleteBriefFromStore(
  store: MultiBriefStore,
  id: string,
  now: number = Date.now()
): MultiBriefStore {
  const remaining = store.briefs.filter((b) => b.id !== id);
  if (remaining.length === 0) {
    return createInitialBriefStore(now);
  }

  const nextActiveId =
    store.activeBriefId === id ? remaining[0].id : store.activeBriefId;

  return {
    ...store,
    activeBriefId: nextActiveId,
    briefs: remaining,
  };
}

export function updateActiveBriefData(
  store: MultiBriefStore,
  data: WorkspaceSavePayload,
  now: number = Date.now()
): MultiBriefStore {
  const found = store.briefs.some((b) => b.id === store.activeBriefId);
  if (!found) {
    const first = store.briefs[0];
    return {
      ...store,
      activeBriefId: first.id,
      briefs: store.briefs.map((b, idx) =>
        idx === 0
          ? {
              ...b,
              title: b.isCustomTitle ? b.title : deriveBriefTitle(data),
              updatedAt: now,
              data,
            }
          : b
      ),
    };
  }

  return {
    ...store,
    briefs: store.briefs.map((b) =>
      b.id === store.activeBriefId
        ? {
            ...b,
            title: b.isCustomTitle ? b.title : deriveBriefTitle(data),
            updatedAt: now,
            data,
          }
        : b
    ),
  };
}

/**
 * Loads the multi-brief store from localStorage, migrating Prompt 6 single-brief
 * data into brief #1 if found. Returns null if empty, corrupt, or wrong version.
 */
export function loadMultiBriefStore(
  storage: StorageLike | null = getDefaultStorage()
): MultiBriefStore | null {
  if (!storage) return null;

  let raw: string | null = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }

  if (!raw) return null;

  try {
    const parsedJson: unknown = JSON.parse(raw);

    const multi = MultiBriefStoreSchema.safeParse(parsedJson);
    if (multi.success) {
      const hasActive = multi.data.briefs.some(
        (b) => b.id === multi.data.activeBriefId
      );
      return hasActive
        ? multi.data
        : { ...multi.data, activeBriefId: multi.data.briefs[0].id };
    }

    // Migrate single-brief format from Prompt 6 into brief #1.
    const legacy = SavedWorkspaceSchema.safeParse(parsedJson);
    if (legacy.success) {
      const { savedAt, ...rest } = legacy.data;
      const data: WorkspaceSavePayload = {
        inputText: rest.inputText,
        analysedText: rest.analysedText,
        result: rest.result,
        brief: rest.brief,
        checklist: rest.checklist,
        emailDraft: rest.emailDraft,
        activeFilters: rest.activeFilters,
        selectedProfile: rest.selectedProfile,
      };
      const brief1: SavedBriefEntry = {
        id: "brief-1",
        title: deriveBriefTitle(data),
        updatedAt: savedAt,
        data,
      };
      return {
        version: STORAGE_VERSION,
        activeBriefId: brief1.id,
        briefs: [brief1],
      };
    }

    return null;
  } catch {
    return null;
  }
}

export function saveMultiBriefStore(
  store: MultiBriefStore,
  storage: StorageLike | null = getDefaultStorage()
): SaveResult {
  return writeJsonWithQuotaRetry(store, storage);
}

/**
 * Legacy single-brief loader kept for backward compatibility.
 */
export function loadWorkspaceState(
  storage: StorageLike | null = getDefaultStorage()
): SavedWorkspaceState | null {
  if (!storage) return null;

  let raw: string | null = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }

  if (!raw) return null;

  try {
    const parsedJson: unknown = JSON.parse(raw);
    const validated = SavedWorkspaceSchema.safeParse(parsedJson);
    if (validated.success) {
      return validated.data;
    }
    const multi = MultiBriefStoreSchema.safeParse(parsedJson);
    if (multi.success) {
      const active =
        multi.data.briefs.find((b) => b.id === multi.data.activeBriefId) ??
        multi.data.briefs[0];
      return {
        version: STORAGE_VERSION,
        savedAt: active.updatedAt,
        ...active.data,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveWorkspaceState(
  payload: WorkspaceSavePayload,
  storage: StorageLike | null = getDefaultStorage(),
  nowFn: () => number = Date.now
): SaveResult {
  const record: SavedWorkspaceState = {
    version: STORAGE_VERSION,
    savedAt: nowFn(),
    ...payload,
  };
  return writeJsonWithQuotaRetry(record, storage);
}

export function clearWorkspaceState(
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors when clearing.
  }
}

/**
 * Returns true if a browser `storage` event affects BriefReady's stored data
 * (either STORAGE_KEY or a full storage clear where key === null).
 */
export function shouldHandleExternalStorageEvent(event: {
  key: string | null;
}): boolean {
  return event.key === STORAGE_KEY || event.key === null;
}

/**
 * Creates a `storage` event handler that invokes `onExternalUpdate` only when
 * another tab modifies or clears STORAGE_KEY.
 */
export function createExternalStorageHandler(
  onExternalUpdate: () => void
): (event: Pick<StorageEvent, "key">) => void {
  return (event) => {
    if (shouldHandleExternalStorageEvent(event)) {
      onExternalUpdate();
    }
  };
}
