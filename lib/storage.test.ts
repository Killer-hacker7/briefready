import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  clearWorkspaceState,
  loadWorkspaceState,
  saveWorkspaceState,
  STORAGE_KEY,
  type StorageLike,
  type WorkspaceSavePayload,
} from "./storage";

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return store.size;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    },
  };
}

function makeSamplePayload(): WorkspaceSavePayload {
  return {
    inputText: "Need a 5-page Shopify storefront by April 15, budget $4,500.",
    analysedText: "Need a 5-page Shopify storefront by April 15, budget $4,500.",
    result: {
      items: [
        {
          id: "i1",
          category: "deliverables",
          status: "confirmed",
          label: "Storefront",
          quote: "5-page Shopify storefront",
          quoteStart: 7,
          quoteEnd: 32,
          value: "5-page Shopify storefront",
          reason: null,
          source: "llm",
        },
      ],
      brief: {
        projectSummary: "5-page Shopify storefront.",
        fields: [
          {
            key: "budget",
            label: "Budget",
            value: "$4,500",
            itemIds: ["i1"],
          },
        ],
      },
      checklist: [
        {
          id: "c1",
          text: "Build 5-page Shopify storefront",
          owner: "builder",
          done: true,
          itemIds: ["i1"],
        },
      ],
      clientQuestions: [
        {
          priority: 1,
          question: "Who will provide the copy and photos?",
          itemId: "i1",
        },
        {
          priority: 2,
          question: "Do you already have a domain name?",
          itemId: "i1",
        },
        {
          priority: 3,
          question: "Are there any third-party apps needed?",
          itemId: "i1",
        },
      ],
      emailDraft: "Hi, thanks for reaching out.",
      meta: {
        demoted: 0,
        dropped: 0,
        model: "gemini-3.5-flash-lite",
        latencyMs: 1200,
      },
    },
    brief: {
      projectSummary: "Edited summary.",
      fields: [
        {
          key: "budget",
          label: "Budget",
          value: "$4,500",
          itemIds: ["i1"],
        },
      ],
    },
    checklist: [
      {
        id: "c1",
        text: "Build 5-page Shopify storefront",
        owner: "builder",
        done: true,
        itemIds: ["i1"],
      },
    ],
    emailDraft: "Updated email draft.",
    activeFilters: {
      statuses: ["confirmed"],
      groups: ["Deliverables"],
    },
    selectedProfile: "freelance-web",
  };
}

describe("storage persistence (lib/storage.ts)", () => {
  it("returns null on corrupt JSON without crashing", () => {
    const storage = createMemoryStorage({
      [STORAGE_KEY]: "{not valid json!!!",
    });
    assert.equal(loadWorkspaceState(storage), null);
  });

  it("returns null on wrong version or invalid schema without crashing", () => {
    const wrongVersionStorage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        ...makeSamplePayload(),
        version: 99,
        savedAt: 1234,
      }),
    });
    assert.equal(loadWorkspaceState(wrongVersionStorage), null);

    const missingFieldsStorage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({ version: 1, savedAt: 1234 }),
    });
    assert.equal(loadWorkspaceState(missingFieldsStorage), null);
  });

  it("removes oldest data and retries once on quota error, or returns quotaExceeded if retry fails", () => {
    // Case A: removing oldest key allows retry to succeed
    const storeA = new Map<string, string>([["briefready:v0", "old-data"]]);
    let setAttemptsA = 0;
    const recoverableStorage: StorageLike = {
      get length() {
        return storeA.size;
      },
      key(index: number) {
        return Array.from(storeA.keys())[index] ?? null;
      },
      getItem(k: string) {
        return storeA.get(k) ?? null;
      },
      setItem(k: string, v: string) {
        setAttemptsA++;
        if (storeA.has("briefready:v0")) {
          const err = new Error("QuotaExceededError");
          err.name = "QuotaExceededError";
          throw err;
        }
        storeA.set(k, v);
      },
      removeItem(k: string) {
        storeA.delete(k);
      },
    };

    const resA = saveWorkspaceState(makeSamplePayload(), recoverableStorage, () => 1000);
    assert.deepEqual(resA, { ok: true });
    assert.equal(setAttemptsA, 2);
    assert.equal(storeA.has("briefready:v0"), false);
    assert.ok(storeA.has(STORAGE_KEY));

    // Case B: retry also fails -> returns quotaExceeded without throwing
    let setAttemptsB = 0;
    const fullStorage: StorageLike = {
      length: 0,
      key: () => null,
      getItem: () => null,
      setItem: () => {
        setAttemptsB++;
        const err = new Error("QuotaExceededError");
        err.name = "QuotaExceededError";
        throw err;
      },
      removeItem: () => {},
    };

    const resB = saveWorkspaceState(makeSamplePayload(), fullStorage, () => 1000);
    assert.deepEqual(resB, { ok: false, quotaExceeded: true });
    assert.equal(setAttemptsB, 2);
  });

  it("handles localStorage being unavailable or throwing SecurityError", () => {
    assert.equal(loadWorkspaceState(null), null);
    assert.deepEqual(saveWorkspaceState(makeSamplePayload(), null), { ok: true });
    assert.doesNotThrow(() => clearWorkspaceState(null));

    const blockedStorage: StorageLike = {
      getItem: () => {
        throw new Error("SecurityError: storage disabled");
      },
      setItem: () => {
        throw new Error("SecurityError: storage disabled");
      },
      removeItem: () => {
        throw new Error("SecurityError: storage disabled");
      },
    };

    assert.equal(loadWorkspaceState(blockedStorage), null);
    assert.deepEqual(saveWorkspaceState(makeSamplePayload(), blockedStorage), {
      ok: false,
    });
    assert.doesNotThrow(() => clearWorkspaceState(blockedStorage));
  });

  it("performs a valid save/load/clear round trip", () => {
    const storage = createMemoryStorage();
    const payload = makeSamplePayload();

    const saveRes = saveWorkspaceState(payload, storage, () => 42_000);
    assert.deepEqual(saveRes, { ok: true });

    const loaded = loadWorkspaceState(storage);
    assert.ok(loaded !== null);
    assert.equal(loaded.version, 1);
    assert.equal(loaded.savedAt, 42_000);
    assert.equal(loaded.inputText, payload.inputText);
    assert.equal(loaded.brief?.projectSummary, "Edited summary.");
    assert.equal(loaded.checklist[0].done, true);
    assert.deepEqual(loaded.activeFilters, payload.activeFilters);
    assert.equal(loaded.selectedProfile, "freelance-web");
    assert.equal(loaded.result?.items[0].quoteStart, 7);
    assert.equal(loaded.result?.items[0].quoteEnd, 32);

    clearWorkspaceState(storage);
    assert.equal(loadWorkspaceState(storage), null);
  });
});
