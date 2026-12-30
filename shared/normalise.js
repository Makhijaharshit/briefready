import { verifyQuote } from "./verifyQuote.js";
import { applyRules } from "./rules.js";
import { Analysis } from "./schema.js";

// The AI sometimes marks "professional" or "Add discounts" as confirmed. If the quote has only vague and
// filler words, we make the item unclear. One specific word ("black theme", "10% discount") leaves it alone.
// shortcut: fixed word lists, extend them if real requests slip through.
const FILLER = "a an the it its is be to of and in we i our my should must need want add have give make look looks looking feel like very really more some design style website site app store ekdum hona chahiye";
const VAGUE = {
  design_style: {
    words: new Set(`${FILLER} premium modern professional classy world class nice good great best beautiful clean elegant stylish cool attractive mast`.split(" ")),
    reason: "This describes a feeling, so two designers could build very different things.",
    question: { text: "Can you share 2 or 3 websites whose look you like?", priority: "medium", reason: "It prevents design rework." },
  },
  discounts: {
    words: new Set(`${FILLER} discount discounts offer offers`.split(" ")),
    reason: "Discounts could mean coupon codes, sale prices or automatic offers.",
    question: { text: "What kind of discounts do you need: coupon codes, sale prices or automatic offers?", priority: "medium", reason: "It changes checkout and admin work." },
  },
};
const vagueRule = (tag, quote) => {
  const rule = VAGUE[tag];
  const words = quote?.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return rule && words.length && words.every((w) => rule.words.has(w)) ? rule : null;
};

// Validated LLM output + original text -> the Analysis the frontend uses.
export function buildAnalysis(llm, original) {
  const ids = new Map(); // LLM key -> our id
  const claimed = new Set(llm.items.filter((i) => i.status !== "missing" && i.tag !== "other").map((i) => i.tag));
  const missingSeen = new Set();
  const items = [];

  llm.items.forEach((raw, n) => {
    if (raw.status === "missing" && raw.tag !== "other") {
      if (claimed.has(raw.tag) || missingSeen.has(raw.tag)) return; // duplicate
      missingSeen.add(raw.tag);
    }
    const id = `item_${n + 1}`;
    if (!ids.has(raw.key)) ids.set(raw.key, id);
    const quote = raw.status === "missing" ? null : verifyQuote(raw.quote, original);
    const failed = raw.status !== "missing" && !quote;
    const vague = raw.status === "confirmed" ? vagueRule(raw.tag, quote) : null;
    items.push({
      id, kind: raw.kind, title: raw.title.trim() || "Untitled", description: raw.description, tag: raw.tag,
      status: failed || vague ? "unclear" : raw.status,
      evidence: quote ? { quote } : null,
      needsReview: failed,
      edited: false,
      reason: failed ? "We could not find supporting words in the request. Please review." : raw.reason ?? vague?.reason ?? null,
      question: raw.question ?? vague?.question ?? null, answer: null, origin: "ai",
    });
  });

  const deliverables = llm.deliverables.map((d, n) => {
    const id = `del_${n + 1}`;
    if (!ids.has(d.key)) ids.set(d.key, id);
    return { id, title: d.title, tag: d.tag, origin: "ai" };
  });

  const edges = [];
  const add = (source, target, relationship) => {
    if (!source || !target || source === target) return;
    const id = `${source}->${target}`;
    if (!edges.some((e) => e.id === id)) edges.push({ id, source, target, relationship, origin: "ai" });
  };

  const contradictions = llm.contradictions.map((c, n) => {
    const itemIds = [...new Set(c.itemKeys.map((k) => ids.get(k)).filter(Boolean))];
    return { id: `con_${n + 1}`, itemIds, quotes: c.quotes.map((x) => verifyQuote(x, original)).filter(Boolean),
      explanation: c.explanation, question: c.question, answer: null };
  }).filter((c) => c.quotes.length > 0);
  contradictions.forEach((c) => add(c.itemIds[0], c.itemIds[1], "conflicts_with"));

  for (const raw of llm.items) for (const key of raw.affects) add(ids.get(raw.key), ids.get(key), "impacts");

  const exclusions = llm.exclusions
    .map((x) => ({ title: x.title, quote: verifyQuote(x.quote, original) }))
    .filter((x) => x.quote);

  return Analysis.parse(applyRules({ project: llm.project, items, deliverables, contradictions, exclusions, edges }));
}
