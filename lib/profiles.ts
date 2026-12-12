import type { Category, ProfileId } from "./schema";

export interface ProfilePillar {
  key: string;
  category: Category;
  acceptedCategories: readonly Category[];
  keywords: readonly string[];
  label: string;
  reason: string;
}

export interface ProjectProfile {
  id: ProfileId;
  label: string;
  extraPillars: readonly ProfilePillar[];
  promptChecklist: readonly string[];
}

export const DEFAULT_PROFILE_ID: ProfileId = "general";

export const PROJECT_PROFILES: readonly ProjectProfile[] = [
  {
    id: "general",
    label: "General",
    extraPillars: [],
    promptChecklist: [],
  },
  {
    id: "web-dev",
    label: "Web Dev",
    extraPillars: [
      {
        key: "web_pages_count",
        category: "deliverables",
        acceptedCategories: ["deliverables"],
        keywords: ["page", "pages", "screen", "view", "route", "landing"],
        label: "Pages count and scope",
        reason: "Number of pages or key views to build was not specified.",
      },
      {
        key: "web_integrations",
        category: "integrations",
        acceptedCategories: ["integrations"],
        keywords: [
          "integration",
          "stripe",
          "crm",
          "hubspot",
          "mailchimp",
          "analytics",
          "api",
          "webhook",
          "calendly",
          "form",
        ],
        label: "Integrations",
        reason: "No third-party integrations, forms, or APIs were specified.",
      },
      {
        key: "web_cms",
        category: "other",
        acceptedCategories: ["other"],
        keywords: ["cms", "sanity", "contentful", "wordpress", "strapi", "shopify", "webflow", "edit content"],
        label: "CMS and content editing",
        reason: "No CMS or content editing requirement was mentioned.",
      },
    ],
    promptChecklist: [
      "Hosting and domain setup",
      "CMS or content editing needs",
      "Exact pages count and core views",
      "Third-party integrations (payments, CRM, analytics, forms)",
    ],
  },
  {
    id: "ui-ux",
    label: "UI/UX",
    extraPillars: [
      {
        key: "uiux_platforms",
        category: "deliverables",
        acceptedCategories: ["deliverables"],
        keywords: ["web", "ios", "android", "mobile", "desktop", "responsive", "tablet", "platform"],
        label: "Target platforms",
        reason: "Target platforms or device breakpoints (web, iOS, Android) were not specified.",
      },
      {
        key: "uiux_deliverables",
        category: "design",
        acceptedCategories: ["design"],
        keywords: ["wireframe", "prototype", "figma", "design system", "ui kit", "mockup", "high-fidelity"],
        label: "UI/UX deliverables",
        reason: "Expected design deliverables (wireframes, prototype, design system) were not specified.",
      },
      {
        key: "uiux_user_research",
        category: "other",
        acceptedCategories: ["other"],
        keywords: ["research", "interview", "usability", "user testing", "persona", "journey", "audit"],
        label: "User research",
        reason: "No user research, interviews, or usability testing scope was mentioned.",
      },
      {
        key: "uiux_revisions",
        category: "roles",
        acceptedCategories: ["roles"],
        keywords: ["revision", "iteration", "feedback", "sign-off", "stakeholder", "approval"],
        label: "Revisions and sign-off",
        reason: "Number of revision rounds and stakeholder sign-off process were not specified.",
      },
    ],
    promptChecklist: [
      "Target platforms and breakpoints (web, mobile, iOS, Android)",
      "Design deliverables (wireframes, interactive prototype, design system)",
      "User research or usability testing expectations",
      "Revision rounds and stakeholder sign-off process",
    ],
  },
  {
    id: "copywriting",
    label: "Copywriting",
    extraPillars: [
      {
        key: "copy_word_count",
        category: "deliverables",
        acceptedCategories: ["deliverables"],
        keywords: ["word", "words", "word count", "length", "page", "pages", "article", "post"],
        label: "Word count and scope",
        reason: "Target word count or number of pages/pieces was not specified.",
      },
      {
        key: "copy_tone",
        category: "design",
        acceptedCategories: ["design"],
        keywords: ["tone", "voice", "style guide", "formal", "casual", "friendly", "b2b", "audience"],
        label: "Tone and brand voice",
        reason: "No brand voice, tone, or target audience guidelines were provided.",
      },
      {
        key: "copy_seo",
        category: "integrations",
        acceptedCategories: ["integrations"],
        keywords: ["seo", "keyword", "keywords", "meta", "search", "ranking", "serp"],
        label: "SEO requirements",
        reason: "No SEO keywords, metadata, or search goals were mentioned.",
      },
      {
        key: "copy_sources",
        category: "other",
        acceptedCategories: ["other"],
        keywords: ["source", "brief", "doc", "notes", "interview", "sme", "reference", "existing copy"],
        label: "Source materials",
        reason: "No source documents, existing copy, or subject-matter expert contacts were mentioned.",
      },
    ],
    promptChecklist: [
      "Target word count or number of pages/articles",
      "Tone of voice and target audience",
      "SEO keywords and metadata requirements",
      "Source materials or subject-matter expert interviews",
    ],
  },
  {
    id: "branding",
    label: "Branding",
    extraPillars: [
      {
        key: "brand_logo_count",
        category: "deliverables",
        acceptedCategories: ["deliverables"],
        keywords: ["logo", "concepts", "variation", "wordmark", "monogram", "icon", "mark"],
        label: "Logo concepts and variations",
        reason: "Number of logo concepts, lockups, or variations was not specified.",
      },
      {
        key: "brand_guide",
        category: "design",
        acceptedCategories: ["design"],
        keywords: ["brand guide", "guidelines", "brand book", "color", "palette", "typography", "font"],
        label: "Brand guidelines",
        reason: "Scope of brand guidelines (colors, typography, usage rules) was not specified.",
      },
      {
        key: "brand_file_formats",
        category: "other",
        acceptedCategories: ["other"],
        keywords: ["svg", "eps", "pdf", "ai", "png", "vector", "format", "print", "figma"],
        label: "File formats",
        reason: "Required deliverable file formats (SVG, EPS, PDF, Figma) were not specified.",
      },
      {
        key: "brand_usage_rights",
        category: "roles",
        acceptedCategories: ["roles"],
        keywords: ["rights", "license", "licensing", "trademark", "ownership", "commercial", "ip"],
        label: "Usage rights",
        reason: "Commercial usage rights, font licensing, or IP transfer terms were not specified.",
      },
    ],
    promptChecklist: [
      "Number of logo concepts and lockup variations",
      "Brand guidelines depth (palette, typography, usage rules)",
      "Required export file formats (SVG, EPS, PDF, print/digital)",
      "Commercial usage rights and font licensing",
    ],
  },
];

export function getProjectProfile(profileId?: ProfileId | null): ProjectProfile {
  if (!profileId) return PROJECT_PROFILES[0];
  return (
    PROJECT_PROFILES.find((profile) => profile.id === profileId) ??
    PROJECT_PROFILES[0]
  );
}
