import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  addBriefToStore,
  clearWorkspaceState,
  createExternalStorageHandler,
  createInitialBriefStore,
  deleteBriefFromStore,
  deriveBriefTitle,
  loadMultiBriefStore,
  loadWorkspaceState,
  MAX_BRIEFS,
  renameBriefInStore,
  saveMultiBriefStore,
  saveWorkspaceState,
  shouldHandleExternalStorageEvent,
  STORAGE_KEY,
  updateActiveBriefData,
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

describe("multi-brief storage (lib/storage.ts)", () => {
  it("migrates Prompt 6 single-brief data into brief #1", () => {
    const storage = createMemoryStorage();
    const payload = makeSamplePayload();
    saveWorkspaceState(payload, storage, () => 99_000);

    const migrated = loadMultiBriefStore(storage);
    assert.ok(migrated !== null);
    assert.equal(migrated.briefs.length, 1);
    assert.equal(migrated.activeBriefId, "brief-1");
    assert.equal(migrated.briefs[0].id, "brief-1");
    assert.equal(migrated.briefs[0].title, "Edited summary.");
    assert.equal(migrated.briefs[0].updatedAt, 99_000);
    assert.equal(migrated.briefs[0].data.inputText, payload.inputText);
  });

  it("allows creating up to 5 briefs and rejects a 6th", () => {
    let store = createInitialBriefStore(100);
    for (let i = 2; i <= MAX_BRIEFS; i++) {
      const res = addBriefToStore(store, i * 100);
      assert.equal(res.ok, true);
      if (res.ok) {
        store = res.store;
      }
    }

    assert.equal(store.briefs.length, 5);

    const sixth = addBriefToStore(store, 600);
    assert.deepEqual(sixth, { ok: false, reason: "limit_reached" });
  });

  it("renames a brief and preserves custom title across data updates", () => {
    let store = createInitialBriefStore(100);
    store = renameBriefInStore(store, "brief-1", "Acme Tea Store", 200);
    assert.equal(store.briefs[0].title, "Acme Tea Store");
    assert.equal(store.briefs[0].isCustomTitle, true);

    store = updateActiveBriefData(store, makeSamplePayload(), 300);
    assert.equal(store.briefs[0].title, "Acme Tea Store");
  });

  it("auto-derives title from brief summary or first 40 chars of inputText", () => {
    const fromSummary = deriveBriefTitle(makeSamplePayload());
    assert.equal(fromSummary, "Edited summary.");

    const longInput =
      "We need a very detailed enterprise marketing website with custom animations and CRM sync.";
    const fromInput = deriveBriefTitle({
      ...makeSamplePayload(),
      brief: null,
      inputText: longInput,
    });
    assert.ok(fromInput.length <= 40);
    assert.equal(fromInput, longInput.slice(0, 40).trimEnd());
  });

  it("deletes briefs and falls back cleanly on active/last brief, persisting round trip", () => {
    let store = createInitialBriefStore(100);
    const added = addBriefToStore(store, 200);
    assert.equal(added.ok, true);
    if (!added.ok) return;
    store = added.store;
    const secondId = added.created.id;

    // Delete active brief (#2) -> switches back to brief-1
    store = deleteBriefFromStore(store, secondId, 300);
    assert.equal(store.briefs.length, 1);
    assert.equal(store.activeBriefId, "brief-1");

    // Delete last remaining brief -> creates fresh brief-1
    store = deleteBriefFromStore(store, "brief-1", 400);
    assert.equal(store.briefs.length, 1);
    assert.equal(store.briefs[0].title, "Untitled brief");

    // Round trip save & load
    const storage = createMemoryStorage();
    assert.deepEqual(saveMultiBriefStore(store, storage), { ok: true });
    const reloaded = loadMultiBriefStore(storage);
    assert.deepEqual(reloaded, store);
  });

  it("handles external storage events only for briefready:v1 or full storage clear", () => {
    assert.equal(shouldHandleExternalStorageEvent({ key: STORAGE_KEY }), true);
    assert.equal(shouldHandleExternalStorageEvent({ key: null }), true);
    assert.equal(shouldHandleExternalStorageEvent({ key: "other:key" }), false);

    let calls = 0;
    const handler = createExternalStorageHandler(() => {
      calls++;
    });

    handler({ key: "unrelated" });
    assert.equal(calls, 0);

    handler({ key: STORAGE_KEY });
    assert.equal(calls, 1);

    handler({ key: null });
    assert.equal(calls, 2);
  });
});
