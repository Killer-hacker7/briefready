import { z } from "zod";
import {
  MAX_CLIENT_QUESTIONS,
  MAX_INPUT_CHARS,
  MIN_CLIENT_QUESTIONS,
  MIN_INPUT_CHARS,
} from "./constants";

/**
 * Shared Zod schemas and TypeScript types for BriefReady triage requests and responses.
 * Kept flat with enums and nullable fields for Gemini JSON schema compatibility.
 */

export const ProfileIdSchema = z.enum([
  "general",
  "web-dev",
  "ui-ux",
  "copywriting",
  "branding",
]);
export type ProfileId = z.infer<typeof ProfileIdSchema>;

export const StatusSchema = z.enum(["confirmed", "unclear", "missing"]);
export type Status = z.infer<typeof StatusSchema>;

export const CategorySchema = z.enum([
  "deliverables",
  "design",
  "timeline",
  "assets",
  "integrations",
  "architecture",
  "hosting",
  "budget",
  "roles",
  "other",
]);
export type Category = z.infer<typeof CategorySchema>;

export const GroupSchema = z.enum([
  "Deliverables",
  "Timeline",
  "Assets",
  "Technical Scope",
  "Other",
]);
export type Group = z.infer<typeof GroupSchema>;

export const CATEGORY_TO_GROUP: Record<Category, Group> = {
  deliverables: "Deliverables",
  design: "Deliverables",
  timeline: "Timeline",
  assets: "Assets",
  integrations: "Technical Scope",
  architecture: "Technical Scope",
  hosting: "Technical Scope",
  budget: "Other",
  roles: "Other",
  other: "Other",
};

export const ItemSourceSchema = z.enum(["llm", "lexicon", "pillar"]);
export type ItemSource = z.infer<typeof ItemSourceSchema>;

export const ItemSchema = z.object({
  id: z.string(),
  category: CategorySchema,
  status: StatusSchema,
  label: z.string(),
  quote: z.string().nullable(),
  quoteStart: z.number().int().nonnegative().optional(),
  quoteEnd: z.number().int().nonnegative().optional(),
  value: z.string().nullable(),
  reason: z.string().nullable(),
  source: ItemSourceSchema,
});
export type Item = z.infer<typeof ItemSchema>;

export const BriefFieldSchema = z.object({
  key: z.string(),
  label: z.string(),
  value: z.string(),
  itemIds: z.array(z.string()),
});
export type BriefField = z.infer<typeof BriefFieldSchema>;

export const BriefSchema = z.object({
  projectSummary: z.string(),
  fields: z.array(BriefFieldSchema),
});
export type Brief = z.infer<typeof BriefSchema>;

export const ChecklistOwnerSchema = z.enum(["builder", "client"]);
export type ChecklistOwner = z.infer<typeof ChecklistOwnerSchema>;

export const ChecklistEntrySchema = z.object({
  id: z.string(),
  text: z.string(),
  owner: ChecklistOwnerSchema,
  done: z.boolean(),
  itemIds: z.array(z.string()),
});
export type ChecklistEntry = z.infer<typeof ChecklistEntrySchema>;

export const ClientQuestionSchema = z.object({
  priority: z.number().int().min(1).max(4),
  question: z.string(),
  itemId: z.string(),
});
export type ClientQuestion = z.infer<typeof ClientQuestionSchema>;

export const TriageMetaSchema = z.object({
  demoted: z.number().int().nonnegative(),
  dropped: z.number().int().nonnegative(),
  model: z.string(),
  latencyMs: z.number().nonnegative(),
});
export type TriageMeta = z.infer<typeof TriageMetaSchema>;

export const TriageResponseSchema = z.object({
  items: z.array(ItemSchema),
  brief: BriefSchema,
  checklist: z.array(ChecklistEntrySchema),
  clientQuestions: z
    .array(ClientQuestionSchema)
    .min(MIN_CLIENT_QUESTIONS)
    .max(MAX_CLIENT_QUESTIONS),
  emailDraft: z.string(),
  meta: TriageMetaSchema,
});
export type TriageResponse = z.infer<typeof TriageResponseSchema>;

export const TriageRequestSchema = z.object({
  text: z
    .string()
    .max(
      MAX_INPUT_CHARS,
      `Input must be ${MAX_INPUT_CHARS.toLocaleString()} characters or fewer.`
    )
    .transform((value) => value.trim())
    .pipe(
      z
        .string()
        .min(MIN_INPUT_CHARS, "Please paste a client inquiry before analysing.")
    ),
  profile: ProfileIdSchema.optional().default("general"),
});
export type TriageRequest = z.infer<typeof TriageRequestSchema>;
