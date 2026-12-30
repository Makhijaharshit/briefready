export default function MissingBox({ item, selected, onSelect }) {
  const note = [item.answer && "Answered", item.needsReview && "Needs review"].filter(Boolean).join(". ");
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className="flex min-h-18 cursor-pointer items-center justify-between gap-3 rounded-control border-[1.5px] border-dashed border-gap px-4 py-3 text-left leading-[1.3] font-medium transition-colors duration-150 hover:bg-paper active:bg-ground aria-pressed:bg-paper aria-pressed:ring-2 aria-pressed:ring-ink"
    >
      <span className="min-w-0 break-words">{item.title}</span>
      {note && <span className="text-sm font-semibold text-said-ink">{note}</span>}
    </button>
  );
}
