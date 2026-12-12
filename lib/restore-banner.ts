import type { WorkspaceSavePayload } from "./storage";

/**
 * Returns true only when restored workspace data contains non-empty user input
 * or an existing triage result, so first-time visitors never see the banner.
 */
export function hasRestoredBriefData(
  data: Pick<WorkspaceSavePayload, "inputText" | "result"> | null | undefined
): boolean {
  if (!data) return false;
  return data.inputText.trim().length > 0 || data.result !== null;
}
