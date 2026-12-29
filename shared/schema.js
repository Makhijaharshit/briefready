import { z } from "zod";

export const STATUS = ["confirmed", "unclear", "missing"];
export const PRIORITY = ["high", "medium", "low"];
export const TAGS = [
  "online_payment", "payment_gateway", "payment_methods", "cart", "catalogue",
  "discounts", "admin_panel", "product_content", "shipping_returns",
  "mobile_support", "design_style", "timeline", "timeline_start",
  "checkout_flow", "payment_testing", "other",
];

const Question = z.object({
  text: z.string(),
  priority: z.enum(PRIORITY),
  reason: z.string(),
});

// What the LLM returns. No IDs, no nodes, no origin: the server adds those.
export const LlmOutput = z.object({
  isProjectRequest: z.boolean(),
  project: z.object({
    title: z.string(),
    type: z.enum(["ecommerce", "other"]),
    typeLabel: z.string(),
    objective: z.string(),
    summary: z.string(),
  }),
  items: z.array(z.object({
    key: z.string(),
    kind: z.enum(["requirement", "constraint", "decision"]),
    title: z.string(),
    description: z.string(),
    tag: z.enum(TAGS),
    status: z.enum(STATUS),
    quote: z.string().nullable(),
    reason: z.string().nullable(),
    question: Question.nullable(),
    affects: z.array(z.string()),
  })),
  deliverables: z.array(z.object({
    key: z.string(),
    title: z.string(),
    tag: z.enum(TAGS),
  })),
  contradictions: z.array(z.object({
    itemKeys: z.array(z.string()),
    quotes: z.array(z.string()),
    explanation: z.string(),
    question: Question,
  })),
  exclusions: z.array(z.object({ title: z.string(), quote: z.string() })),
});

const Origin = z.enum(["ai", "rule", "user", "simulation"]);

export const Item = z.object({
  id: z.string(),
  kind: z.enum(["requirement", "constraint", "decision"]),
  title: z.string().min(1),
  description: z.string(),
  tag: z.enum(TAGS),
  status: z.enum([...STATUS, "proposed"]), // "proposed" = simulation only
  evidence: z.object({ quote: z.string() }).nullable(), // non-null means verified
  needsReview: z.boolean(),
  edited: z.boolean(), // true once a user changes an AI or rule item
  reason: z.string().nullable(),
  question: Question.nullable(),
  answer: z.string().nullable(),
  origin: Origin,
});

export const Edge = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  relationship: z.enum(["blocks", "impacts", "conflicts_with"]),
  origin: Origin,
});

// What POST /api/analyze returns and what the frontend keeps in state.
export const Analysis = z.object({
  project: LlmOutput.shape.project,
  items: z.array(Item),
  deliverables: z.array(z.object({
    id: z.string(), title: z.string(), tag: z.enum(TAGS), origin: Origin,
  })),
  contradictions: z.array(z.object({
    id: z.string(),
    itemIds: z.array(z.string()),
    quotes: z.array(z.string()),
    explanation: z.string(),
    question: Question,
    answer: z.string().nullable(),
  })),
  exclusions: z.array(z.object({ title: z.string(), quote: z.string() })),
  edges: z.array(Edge),
});
