import { DEFAULT_GEMINI_MODEL } from "./constants";
import type { TriageResponse } from "./schema";

/**
 * Sample client inquiry and mock TriageResponse for skeleton testing and UI previews.
 */
export const SAMPLE_CLIENT_REQUEST =
  "Hi! Looking for someone to build a landing page for my bakery in Austin. It should look modern and include a contact form plus an Instagram link. Would love to launch quickly if possible.";

export const SAMPLE_TRIAGE_RESPONSE: TriageResponse = {
  items: [
    {
      id: "i1",
      category: "deliverables",
      status: "confirmed",
      label: "Primary deliverable",
      quote: "a landing page for my bakery in Austin",
      value: "Landing page for a bakery in Austin",
      reason: null,
      source: "llm",
    },
    {
      id: "i2",
      category: "deliverables",
      status: "confirmed",
      label: "Contact form",
      quote: "a contact form",
      value: "Contact form included on the landing page",
      reason: null,
      source: "llm",
    },
    {
      id: "i3",
      category: "integrations",
      status: "confirmed",
      label: "Social link",
      quote: "an Instagram link",
      value: "Link to the bakery's Instagram profile",
      reason: null,
      source: "llm",
    },
    {
      id: "i4",
      category: "design",
      status: "unclear",
      label: "Visual style",
      quote: "modern",
      value: null,
      reason: "\"modern\" is subjective; reference examples are needed to align on style.",
      source: "lexicon",
    },
    {
      id: "i5",
      category: "timeline",
      status: "unclear",
      label: "Launch urgency",
      quote: "quickly",
      value: null,
      reason: "\"quickly\" does not specify a calendar date or target timeline.",
      source: "lexicon",
    },
    {
      id: "i6",
      category: "timeline",
      status: "missing",
      label: "Deadline",
      quote: null,
      value: null,
      reason: "No specific launch date or deadline was provided.",
      source: "pillar",
    },
    {
      id: "i7",
      category: "assets",
      status: "missing",
      label: "Copy, photos, and branding",
      quote: null,
      value: null,
      reason: "No mention of who provides page copy, photos, or logo assets.",
      source: "pillar",
    },
    {
      id: "i8",
      category: "hosting",
      status: "missing",
      label: "Domain and hosting",
      quote: null,
      value: null,
      reason: "No domain name or hosting setup was mentioned.",
      source: "pillar",
    },
  ],
  brief: {
    projectSummary:
      "Landing page for a bakery in Austin featuring a contact form and an Instagram link.",
    fields: [
      {
        key: "deliverables",
        label: "Deliverables",
        value: "Landing page with a contact form and an Instagram link",
        itemIds: ["i1", "i2", "i3"],
      },
      {
        key: "design",
        label: "Design Direction",
        value: "TBC",
        itemIds: ["i4"],
      },
      {
        key: "deadline",
        label: "Deadline",
        value: "TBC",
        itemIds: ["i5", "i6"],
      },
      {
        key: "assets",
        label: "Assets & Content",
        value: "TBC",
        itemIds: ["i7"],
      },
      {
        key: "hosting",
        label: "Hosting & Domain",
        value: "TBC",
        itemIds: ["i8"],
      },
    ],
  },
  checklist: [
    {
      id: "c1",
      text: "Design and build the bakery landing page",
      owner: "builder",
      done: false,
      itemIds: ["i1"],
    },
    {
      id: "c2",
      text: "Add contact form and Instagram link",
      owner: "builder",
      done: false,
      itemIds: ["i2", "i3"],
    },
    {
      id: "c3",
      text: "Confirm target launch date and domain/hosting details (TBC)",
      owner: "client",
      done: false,
      itemIds: ["i6", "i8"],
    },
    {
      id: "c4",
      text: "Provide copy, photos, logo, and style references (TBC)",
      owner: "client",
      done: false,
      itemIds: ["i4", "i7"],
    },
  ],
  clientQuestions: [
    {
      priority: 1,
      question: "What target launch date are you aiming for?",
      itemId: "i6",
    },
    {
      priority: 2,
      question:
        "Do you have 1-2 reference websites whose style fits what you mean by modern?",
      itemId: "i4",
    },
    {
      priority: 3,
      question:
        "Will you be providing the text, photos, and logo, or would you like those included in the scope?",
      itemId: "i7",
    },
    {
      priority: 4,
      question: "Do you already have a domain name and hosting provider set up?",
      itemId: "i8",
    },
  ],
  emailDraft: [
    "Hi [Name], thanks for reaching out about a landing page for your bakery in Austin. To give you an accurate quote, could you help me with a few quick details?",
    "1. What target launch date are you aiming for?",
    "2. Do you have 1-2 reference websites whose style fits what you mean by modern?",
    "3. Will you be providing the text, photos, and logo, or would you like those included in the scope?",
    "4. Do you already have a domain name and hosting provider set up?",
    "Once I have these, I can send a clear proposal. Thanks!",
  ].join("\n\n"),
  meta: {
    demoted: 0,
    dropped: 0,
    model: DEFAULT_GEMINI_MODEL,
    latencyMs: 0,
  },
};
