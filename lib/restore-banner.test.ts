import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { hasRestoredBriefData } from "./restore-banner";
import { createEmptyWorkspacePayload } from "./storage";
import { SAMPLE_TRIAGE_RESPONSE } from "./sample-response";

describe("hasRestoredBriefData", () => {
  it("returns false for null, undefined, or an empty workspace payload", () => {
    assert.equal(hasRestoredBriefData(null), false);
    assert.equal(hasRestoredBriefData(undefined), false);
    assert.equal(hasRestoredBriefData(createEmptyWorkspacePayload()), false);
  });

  it("returns false when inputText is only whitespace and result is null", () => {
    assert.equal(
      hasRestoredBriefData({ inputText: "   \n\t  ", result: null }),
      false
    );
  });

  it("returns true when inputText has non-whitespace content", () => {
    assert.equal(
      hasRestoredBriefData({ inputText: "Need a 5-page site", result: null }),
      true
    );
  });

  it("returns true when result is non-null even if inputText is empty", () => {
    assert.equal(
      hasRestoredBriefData({ inputText: "", result: SAMPLE_TRIAGE_RESPONSE }),
      true
    );
  });
});
