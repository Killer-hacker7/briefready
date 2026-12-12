import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyPillarBackstop } from "./pillars";
import { buildTriageSystemPrompt, TRIAGE_SYSTEM_PROMPT } from "./prompt";
import { TriageRequestSchema } from "./schema";

describe("project profiles (lib/profiles.ts)", () => {
  it("produces profile-specific Missing items on a vague message for each of the 4 profiles", () => {
    const webDev = applyPillarBackstop([], "web-dev");
    const webLabels = webDev.map((i) => i.label);
    assert.ok(webLabels.includes("Pages count and scope"));
    assert.ok(webLabels.includes("Integrations"));
    assert.ok(webLabels.includes("CMS and content editing"));
    assert.ok(webDev.every((i) => i.status === "missing"));

    const uiUx = applyPillarBackstop([], "ui-ux");
    const uiUxLabels = uiUx.map((i) => i.label);
    assert.ok(uiUxLabels.includes("Target platforms"));
    assert.ok(uiUxLabels.includes("UI/UX deliverables"));
    assert.ok(uiUxLabels.includes("User research"));
    assert.ok(uiUxLabels.includes("Revisions and sign-off"));

    const copy = applyPillarBackstop([], "copywriting");
    const copyLabels = copy.map((i) => i.label);
    assert.ok(copyLabels.includes("Word count and scope"));
    assert.ok(copyLabels.includes("Tone and brand voice"));
    assert.ok(copyLabels.includes("SEO requirements"));
    assert.ok(copyLabels.includes("Source materials"));

    const branding = applyPillarBackstop([], "branding");
    const brandLabels = branding.map((i) => i.label);
    assert.ok(brandLabels.includes("Logo concepts and variations"));
    assert.ok(brandLabels.includes("Brand guidelines"));
    assert.ok(brandLabels.includes("File formats"));
    assert.ok(brandLabels.includes("Usage rights"));
  });

  it("appends the profile checklist to the system prompt and leaves General unchanged", () => {
    assert.equal(buildTriageSystemPrompt("general"), TRIAGE_SYSTEM_PROMPT);

    const webPrompt = buildTriageSystemPrompt("web-dev");
    assert.ok(webPrompt.includes("PROFILE (Web Dev):"));
    assert.ok(webPrompt.includes("CMS or content editing needs"));

    const brandPrompt = buildTriageSystemPrompt("branding");
    assert.ok(brandPrompt.includes("PROFILE (Branding):"));
    assert.ok(brandPrompt.includes("Commercial usage rights and font licensing"));
  });

  it("validates profile in TriageRequestSchema, defaulting to general and rejecting unknown values", () => {
    const defaulted = TriageRequestSchema.safeParse({ text: "Need a site" });
    assert.equal(defaulted.success, true);
    if (defaulted.success) {
      assert.equal(defaulted.data.profile, "general");
    }

    const valid = TriageRequestSchema.safeParse({
      text: "Need a logo",
      profile: "branding",
    });
    assert.equal(valid.success, true);

    const invalid = TriageRequestSchema.safeParse({
      text: "Need a logo",
      profile: "video-editing",
    });
    assert.equal(invalid.success, false);
  });
});
