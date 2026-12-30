const LOOKS = {
  Blocked: { row: "bg-blocked", text: "text-blocked-ink", line: "bg-gap" },
  Unblocked: { row: "bg-said", text: "text-said-ink", line: "bg-said-ink" },
  Affected: { row: "bg-ground", text: "text-ink-soft", line: "bg-edge" },
};

// One part of the project that depends on the decision. Blocked to Unblocked fades over 400 ms: the demo moment.
export default function EffectRow({ title, effect }) {
  const look = LOOKS[effect];
  return (
    <li className="flex items-center gap-3">
      <span aria-hidden="true" className={`h-0.5 w-8 shrink-0 transition-colors duration-400 max-sm:w-4 ${look.line}`} />
      <div className={`flex min-h-16 min-w-0 flex-1 items-center justify-between gap-3 rounded-control px-4 py-3 transition-colors duration-400 ${look.row}`}>
        <span className="min-w-0 text-[18px] leading-tight font-semibold break-words">{title}</span>
        <span className={`text-[15px] font-semibold transition-colors duration-400 ${look.text}`}>{effect}</span>
      </div>
    </li>
  );
}
