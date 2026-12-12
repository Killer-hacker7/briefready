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

export const ActiveFiltersSchema = z.object({
  statuses: z.array(StatusSchema),
  groups: z.array(GroupSchema),
});

export const SavedWorkspaceSchema = z.object({
  version: z.literal(STORAGE_VERSION),
  savedAt: z.number().finite(),
  inputText: z.string(),
  analysedText: z.string().nullable(),
  result: TriageResponseSchema.nullable(),
  brief: BriefSchema.nullable(),
  checklist: z.array(ChecklistEntrySchema),
  emailDraft: z.string(),
  activeFilters: ActiveFiltersSchema.optional(),
  selectedProfile: z.string().nullable().optional(),
});

export type SavedWorkspaceState = z.infer<typeof SavedWorkspaceSchema>;
export type WorkspaceSavePayload = Omit<SavedWorkspaceState, "version" | "savedAt">;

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

/**
 * Loads and validates saved workspace state from localStorage.
 * Returns null if storage is unavailable, empty, corrupt, or from a different version.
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
    if (!validated.success) {
      return null;
    }
    return validated.data;
  } catch {
    return null;
  }
}

/**
 * Saves workspace state to localStorage.
 * Retries once after removing the oldest stored entry on quota errors.
 * Never throws; returns { ok: false, quotaExceeded: true } if saving still fails.
 */
export function saveWorkspaceState(
  payload: WorkspaceSavePayload,
  storage: StorageLike | null = getDefaultStorage(),
  nowFn: () => number = Date.now
): SaveResult {
  if (!storage) {
    // localStorage disabled (e.g. private mode): keep working without saving.
    return { ok: true };
  }

  const record: SavedWorkspaceState = {
    version: STORAGE_VERSION,
    savedAt: nowFn(),
    ...payload,
  };

  let serialized: string;
  try {
    serialized = JSON.stringify(record);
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

/**
 * Clears saved workspace state from localStorage without throwing.
 */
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
