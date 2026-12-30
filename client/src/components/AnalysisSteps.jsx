import { useEffect, useState } from "react";

// Idea from "AI Planning" by @arunjdass on 21st.dev, rebuilt as a plain list.
const STEPS = [
  { title: "Read the message", waiting: "The AI lists every requirement it can find." },
  { title: "Check every quote", waiting: "Our code looks for each quote in the message." },
  { title: "Apply the rules", waiting: "Rules add missing decisions and what they affect." },
];

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function StepList({ texts }) {
  return (
    <ol>
      {STEPS.map(({ title }, n) => (
        <li key={title} className="group relative flex gap-4 pb-6 last:pb-0">
          <span aria-hidden="true" className="absolute top-8 bottom-0 left-4 w-px bg-rule group-last:hidden" />
          <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full border border-edge text-[15px] font-semibold">{n + 1}</span>
          <div className="pt-0.5">
            <p className="font-semibold">{title}</p>
            <p className="text-base text-ink-soft">{texts[n]}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

// No step is ticked while waiting: it is one request, so the browser cannot know which step the server reached.
export function WaitingSteps() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const start = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className="size-5 animate-spin rounded-full border-2 border-rule border-t-ink" />
        <h2 className="section-title" role="status">Reading the message…</h2>
        <span className="note ml-auto tabular-nums">{seconds}s</span>
      </div>
      <StepList texts={STEPS.map((s) => s.waiting)} />
      <p role="status" className="note">{seconds >= 15 && "Still working. Some messages take longer."}</p>
    </div>
  );
}

export function ResultSteps({ analysis: { items, edges } }) {
  const review = items.filter((i) => i.needsReview).length;
  const byRule = (list) => list.filter((x) => x.origin === "rule").length;

  return (
    <details className="border-t border-rule pt-4">
      <summary className="section-title min-h-11 cursor-pointer content-center transition-colors duration-150 hover:text-ink-soft">How this result was made</summary>
      <div className="max-w-[640px] pt-4">
        <StepList
          texts={[
            `The AI found ${plural(items.filter((i) => i.origin === "ai").length, "item")}.`,
            `${plural(items.filter((i) => i.evidence).length, "quote")} found word for word in the message. ${plural(review, "item")} still ${review === 1 ? "needs" : "need"} review.`,
            `Rules added ${plural(byRule(items), "missing decision")} and ${plural(byRule(edges), "link")}.`,
          ]}
        />
      </div>
    </details>
  );
}
