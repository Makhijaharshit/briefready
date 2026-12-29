import { getOpenBlockers, isResolved } from "./graph.js";

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };

const bullets = (lines) => lines.map((line) => `- ${line}`).join("\n");
const withDetail = (title, detail) => (detail && detail !== title ? `${title}: ${detail}` : title);
const recorded = (answer) => `${answer} (recorded by you)`;

function confirmedLine(item) {
  const note = item.evidence ? "" : " (Confirmed by you, no client quote)";
  return withDetail(item.title, item.description) + note;
}

function constraintLine(item) {
  if (item.status === "confirmed") return confirmedLine(item);
  return `${withDetail(item.title, item.description)} (${item.answer ? "Answered by client" : statusLabel(item)})`;
}

function openLine(item) {
  return withDetail(item.title, item.reason) + (item.needsReview ? " (Needs review)" : "");
}

function statusLabel(item) {
  return item.status === "missing" ? "Missing" : "Unclear";
}

function proposedLine(item) {
  const answer = item.answer ? `. Client answer: ${recorded(item.answer)}` : "";
  return `${withDetail(item.title, item.description)} (To be confirmed)${answer}`;
}

function projectText({ title, objective, summary }) {
  return [title, objective && `Objective: ${objective}`, summary].filter(Boolean).join("\n\n");
}

// Active blockers, for example "Payment gateway blocks Checkout flow".
function blockerLines(analysis) {
  return [...analysis.items, ...analysis.deliverables].flatMap((node) =>
    getOpenBlockers(analysis, node.id).map((blocker) => `${blocker.title} blocks ${node.title}`),
  );
}

// Simulated items count only after the user adds them to the draft.
export const acceptedItems = ({ simulation, simulationAccepted }) => (simulationAccepted ? simulation.items : []);

// Items and contradictions still waiting for an answer, most important first.
// The Questions tab uses this too, so both always show the same list.
export function getOpenQuestions(state) {
  const { items, contradictions } = state.analysis;
  return [
    ...[...items, ...acceptedItems(state)].filter((i) => i.question && !isResolved(i)),
    ...contradictions.filter((c) => !c.answer),
  ].sort((a, b) => PRIORITY_ORDER[a.question.priority] - PRIORITY_ORDER[b.question.priority]);
}

export const questionsToText = (entries) => entries.map((entry, n) => `${n + 1}. ${entry.question.text}`).join("\n");

// Returns [{ id, title, text }]. Empty sections are left out.
// A section the user edited keeps the user's text, even if it is empty.
export function buildBrief(state) {
  const { analysis, briefEdits, checked } = state;
  if (!analysis) return [];
  const { project, items, deliverables, contradictions, exclusions } = analysis;
  const proposed = acceptedItems(state);
  const unanswered = (status) => items.filter((i) => i.status === status && !i.answer);

  const sections = [
    ["project", "Project", projectText(project)],
    ["confirmed", "Confirmed requirements",
      bullets(items.filter((i) => i.status === "confirmed" && i.kind !== "constraint").map(confirmedLine))],
    ["constraints", "Constraints and timeline", bullets(items.filter((i) => i.kind === "constraint").map(constraintLine))],
    ["answered", "Answered by client", bullets([
      ...items.filter((i) => i.answer).map((i) => `${i.title}: ${recorded(i.answer)}`),
      ...contradictions.filter((c) => c.answer).map((c) => `${c.question.text} ${recorded(c.answer)}`),
    ])],
    ["unclear", "Unclear points", bullets(unanswered("unclear").map(openLine))],
    ["missing", "Missing decisions", bullets(unanswered("missing").map(openLine))],
    ["contradictions", "Contradictions", bullets(contradictions.filter((c) => !c.answer).map((c) => c.explanation))],
    ["deliverables", "Deliverables checklist",
      deliverables.map((d) => `${checked[d.id] ? "[x]" : "[ ]"} ${d.title}`).join("\n")],
    ["blockers", "Blockers", bullets(blockerLines(analysis))],
    ["questions", "Questions for the client", questionsToText(getOpenQuestions(state))],
    ["proposed", "Proposed additions, to be confirmed", bullets(proposed.map(proposedLine))],
    ["exclusions", "Exclusions", bullets(exclusions.map((x) => x.title))],
  ];

  return sections
    .map(([id, title, latest]) => ({ id, title, text: briefEdits[id] ?? latest }))
    .filter(({ id, text }) => text || id in briefEdits);
}

// Plain text that reads well in WhatsApp and email.
export function briefToText(sections) {
  return [
    ...sections.filter((s) => s.text.trim()).map((s) => `${s.title.toUpperCase()}\n${s.text.trim()}`),
    "Draft for discussion. Not an approved agreement.",
  ].join("\n\n");
}
