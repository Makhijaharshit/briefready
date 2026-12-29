const STATUS_META = {
  confirmed: {
    label: "Confirmed",
    className: "border-emerald-300 bg-emerald-50 text-emerald-900",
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
    className: "border-violet-300 bg-violet-50 text-violet-900",
    title: "Previewed by the scope simulator. Not in Confirmed scope.",
  },
};

const ORIGIN_META = {
  ai: { label: "AI", className: "border-sky-200 bg-sky-50 text-sky-900" },
  rule: { label: "Rule", className: "border-slate-300 bg-slate-100 text-slate-800" },
  user: { label: "Added by you", className: "border-indigo-200 bg-indigo-50 text-indigo-900" },
  simulation: { label: "To be confirmed", className: "border-violet-200 bg-violet-50 text-violet-900" },
};

const PRIORITY_META = {
  high: { label: "High priority", className: "border-rose-300 bg-rose-50 text-rose-900" },
  medium: { label: "Medium priority", className: "border-amber-300 bg-amber-50 text-amber-900" },
  low: { label: "Low priority", className: "border-slate-300 bg-slate-100 text-slate-700" },
};

const pillBase =
  "inline-flex items-center rounded border px-2 py-0.5 text-xs font-medium leading-4 whitespace-nowrap";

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
      info: "border-sky-300 bg-sky-50 text-sky-900",
      success: "border-emerald-300 bg-emerald-50 text-emerald-900",
    }[tone] ?? "border-slate-300 bg-white text-slate-700";
  return <span className={`${pillBase} ${toneClass}`}>{children}</span>;
}

export function NoQuoteNote() {
  return (
    <span className={`${pillBase} border-emerald-300 bg-white text-emerald-900`}>
      Confirmed by you, no client quote
    </span>
  );
}
