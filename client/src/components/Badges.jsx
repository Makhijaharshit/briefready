const STATUS_META = {
  confirmed: {
    label: "Confirmed",
    className: "border-teal-300 bg-teal-50 text-teal-900",
    title: "The client said this. It does not mean the client approved it.",
  },
  unclear: {
    label: "Unclear",
    className: "border-amber-300 bg-amber-50 text-amber-900",
    title: "Two developers could build noticeably different things from these words.",
  },
  missing: {
    label: "Missing",
    className: "border-rose-300 bg-rose-50 text-rose-900",
    title: "Not mentioned by the client, but needed to scope this project.",
  },
  proposed: {
    label: "To be confirmed",
    className: "border-dashed border-sky-500 bg-sky-50 text-sky-900",
    title: "Previewed by the scope simulator. Not in Confirmed scope.",
  },
};

const ORIGIN_META = {
  ai: { label: "AI", className: "border-slate-200 bg-slate-50 text-slate-700" },
  rule: { label: "Rule", className: "border-slate-200 bg-slate-50 text-slate-700" },
  user: { label: "Added by you", className: "border-slate-200 bg-slate-50 text-slate-700" },
  simulation: { label: "To be confirmed", className: "border-dashed border-sky-500 bg-sky-50 text-sky-900" },
};

const PRIORITY_META = {
  high: { label: "High priority", className: "border-rose-300 bg-rose-50 text-rose-900" },
  medium: { label: "Medium priority", className: "border-slate-200 bg-slate-50 text-slate-700" },
  low: { label: "Low priority", className: "border-slate-200 bg-slate-50 text-slate-700" },
};

const pillBase =
  "inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium leading-4 whitespace-nowrap";

const MARK_COLOUR = { confirmed: "text-teal-700", unclear: "text-amber-600", missing: "text-rose-600", proposed: "text-sky-700" };

// How settled an item is: full, half, empty or dashed circle. Always shown next to the status as text.
export function StatusMark({ status }) {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className={`size-3 shrink-0 ${MARK_COLOUR[status] ?? "text-slate-400"}`}>
      <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.5" fill={status === "confirmed" ? "currentColor" : "none"} strokeDasharray={status === "proposed" ? "2.5 1.5" : undefined} />
      {status === "unclear" && <path d="M6 1a5 5 0 0 0 0 10z" fill="currentColor" />}
    </svg>
  );
}

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] ?? {
    label: status || "Unknown",
    className: "border-slate-300 bg-slate-100 text-slate-800",
    title: undefined,
  };
  return (
    <span className={`${pillBase} ${meta.className}`} title={meta.title}>
      {meta.label}
    </span>
  );
}

export function OriginBadge({ origin }) {
  const meta = ORIGIN_META[origin] ?? {
    label: origin || "Unknown",
    className: "border-slate-300 bg-slate-100 text-slate-800",
  };
  return <span className={`${pillBase} ${meta.className}`}>{meta.label}</span>;
}

export function PriorityBadge({ priority }) {
  const meta = PRIORITY_META[priority] ?? PRIORITY_META.medium;
  return <span className={`${pillBase} ${meta.className}`}>{meta.label}</span>;
}

export function TagPill({ children, tone = "neutral" }) {
  const toneClass =
    {
      neutral: "border-slate-300 bg-white text-slate-700",
      warning: "border-amber-400 bg-amber-100 text-amber-950",
      info: "border-slate-200 bg-slate-50 text-slate-700",
      success: "border-emerald-300 bg-emerald-50 text-emerald-900",
    }[tone] ?? "border-slate-300 bg-white text-slate-700";
  return <span className={`${pillBase} ${toneClass}`}>{children}</span>;
}

export function NoQuoteNote() {
  return (
    <span className={`${pillBase} border-teal-300 bg-white text-teal-900`}>
      Confirmed by you, no client quote
    </span>
  );
}
