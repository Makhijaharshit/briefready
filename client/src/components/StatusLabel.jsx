const LABELS = {
  confirmed: { text: "Confirmed", style: "bg-said text-said-ink", title: "The client said this. It does not mean the client approved it." },
  answered: { text: "Answered", style: "bg-said text-said-ink", title: "You recorded the client's answer." },
  unclear: { text: "Unclear", style: "bg-vague text-vague-ink", title: "Two developers could build noticeably different things from these words." },
  missing: { text: "Missing", style: "outline-[1.5px] -outline-offset-[1.5px] outline-dashed outline-gap text-gap-ink", title: "Not mentioned by the client, but needed to scope this project." },
  proposed: { text: "To be confirmed", style: "outline-[1.5px] -outline-offset-[1.5px] outline-dashed outline-ink text-ink", title: "Added by the scope simulator. Not in Confirmed scope." },
  blocked: { text: "Blocked", style: "bg-blocked text-blocked-ink" },
  contradiction: { text: "Contradiction", style: "outline-1 -outline-offset-1 outline-edge text-ink" },
  deliverable: { text: "Deliverable", style: "outline-1 -outline-offset-1 outline-edge text-ink" },
};

const ORIGINS = { ai: "Found by AI", rule: "Added by a rule", user: "Added by you", simulation: "Added by the simulator" };

// Works for items, contradictions and deliverables. Only items have a status of their own.
export function statusOf(entry) {
  if (entry.answer) return "answered";
  return entry.status ?? (entry.quotes ? "contradiction" : "deliverable");
}

// The labels the PRD wants as text: where an item came from and what happened to it since.
export function notesOf(entry) {
  return [
    ORIGINS[entry.origin],
    entry.edited && "Edited",
    entry.needsReview && "Needs review",
    entry.status === "confirmed" && !entry.evidence && "Confirmed by you, no client quote",
  ].filter(Boolean).join(". ");
}

export default function StatusLabel({ status, count }) {
  const { text, style, title } = LABELS[status];
  return (
    <span title={title} className={`inline-block rounded-md px-2.5 py-0.5 text-[15px] font-semibold whitespace-nowrap ${style}`}>
      {count === undefined ? text : `${count} ${text.toLowerCase()}`}
    </span>
  );
}
