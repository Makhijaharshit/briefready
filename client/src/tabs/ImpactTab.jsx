import { lazy, Suspense, useMemo, useRef, useState } from "react";
import { acceptedItems } from "../../../shared/brief.js";
import { getImpact, getOpenBlockers, isResolved } from "../../../shared/graph.js";
import AnswerForm from "../components/AnswerForm.jsx";
import EffectRow from "../components/EffectRow.jsx";
import ScreenHeading from "../components/ScreenHeading.jsx";
import StatusLabel, { notesOf, statusOf } from "../components/StatusLabel.jsx";

const ImpactGraph = lazy(() => import("../components/ImpactGraph.jsx"));

const parts = (n) => `${n} ${n === 1 ? "part" : "parts"} of this project`;

// The outline of the decision box repeats the status in its label.
const BOX = {
  missing: "border-dashed border-gap",
  proposed: "border-dashed border-ink",
  unclear: "border-vague",
  answered: "border-said-ink",
};

export default function ImpactTab({ state, dispatch }) {
  const { analysis, simulation, simulationAccepted } = state;
  const [showAll, setShowAll] = useState(false);
  const [showGraph, setShowGraph] = useState(true);
  const [resets, setResets] = useState(0);
  const decisionRef = useRef(null);

  const data = useMemo(() => {
    const items = [...analysis.items, ...acceptedItems({ simulation, simulationAccepted })];
    const edges = [...analysis.edges, ...(simulationAccepted ? simulation.edges : [])];
    const blockEdges = edges.filter((e) => e.relationship === "blocks");
    const activeBlocks = new Set(blockEdges.filter((e) => items.some((i) => i.id === e.source && !isResolved(i))).map((e) => e.id));

    // Confirmed items are settled. Answered ones stay in their place, so nothing moves after an answer.
    const decisions = items
      .filter((i) => i.status !== "confirmed")
      .map((item) => ({
        item,
        affects: getImpact(edges, item.id, "full").nodeIds.length,
        blocks: blockEdges.filter((e) => e.source === item.id).length,
      }))
      .filter((d) => d.affects > 0)
      .sort((a, b) => Boolean(b.blocks) - Boolean(a.blocks) || b.affects - a.affects);

    return { items, edges, nodes: [...items, ...analysis.deliverables], activeBlocks, decisions };
  }, [analysis, simulation, simulationAccepted]);

  // Blockers sort first, so the first unresolved decision is the first active blocker when there is one.
  const firstDecision = () => (data.decisions.find((d) => !isResolved(d.item)) ?? data.decisions[0])?.item.id;
  const [selectedId, setSelectedId] = useState(firstDecision);
  const current = data.nodes.find((n) => n.id === selectedId) ?? data.nodes.find((n) => n.id === firstDecision());

  function pick(id) {
    setSelectedId(id);
    // On phones the decision is below the list.
    if (window.matchMedia("(max-width: 1023px)").matches) decisionRef.current?.scrollIntoView({ block: "start" });
  }

  const affected = current ? getImpact(data.edges, current.id, "full").nodeIds : [];
  const blockTargets = current
    ? data.edges.filter((e) => e.source === current.id && e.relationship === "blocks").map((e) => data.nodes.find((n) => n.id === e.target)).filter(Boolean)
    : [];
  const isTarget = (id) => blockTargets.some((t) => t.id === id);
  const shown = (current ? getImpact(data.edges, current.id, showAll ? "full" : "direct").nodeIds : [])
    .sort((a, b) => isTarget(b) - isTarget(a)); // what it blocks comes first
  const effectOn = (id) => {
    if (!isTarget(id)) return "Affected";
    return getOpenBlockers(data, id).length > 0 ? "Blocked" : "Unblocked";
  };

  function heading() {
    if (!current) return "No open decision affects another part";
    const { title } = current;
    const targets = blockTargets.map((t) => t.title).join(" and ");
    if (targets && !isResolved(current)) {
      return `${targets} is blocked until ${current.tag === "payment_gateway" ? "the client picks a payment gateway" : `“${title}” is answered`}`;
    }
    if (current.answer) return `${title} is settled${targets && `, so ${targets} can go ahead`}`;
    const blockers = getOpenBlockers(data, current.id);
    if (blockers.length > 0) return `${title} is blocked by ${blockers.map((b) => b.title).join(" and ")}`;
    if (affected.length === 0) return `${title} does not change any other part`;
    return `${title} ${/s$/i.test(title) ? "change" : "changes"} ${parts(affected.length)}`;
  }

  const upstream = new Set(data.edges.filter((e) => e.target === current?.id && e.relationship !== "conflicts_with").map((e) => e.source));

  return (
    <>
      <ScreenHeading state={state}><span role="status">{heading()}</span></ScreenHeading>

      <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
        {data.decisions.length > 0 && (
          <section aria-labelledby="decisions-heading" className="space-y-3">
            <h2 id="decisions-heading" className="section-title">Pick a decision</h2>
            <ul className="space-y-1">
              {data.decisions.map(({ item, affects, blocks }) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={item.id === current?.id}
                    onClick={() => pick(item.id)}
                    className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 rounded-control px-4 py-3 text-left leading-[1.3] font-medium transition-colors duration-150 hover:bg-paper/60 active:bg-paper aria-pressed:bg-paper"
                  >
                    <span className="min-w-0 break-words">{item.title}</span>
                    <span className="text-[15px] whitespace-nowrap text-ink-soft tabular-nums">
                      {item.answer ? "Answered" : blocks > 0 ? `Blocks ${blocks}` : <>{affects}<span className="sr-only"> parts affected</span></>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="note">The number is how many parts of the project change with this decision.</p>
          </section>
        )}

        <section ref={decisionRef} aria-label="What this decision affects" className="sheet min-w-0 scroll-mt-4 space-y-7 p-5 md:p-7 lg:only:col-span-2">
          {current ? (
            <div className="grid items-start gap-6 md:grid-cols-2">
              <div className={`space-y-4 rounded-control border-2 p-5 transition-colors duration-400 ${BOX[statusOf(current)] ?? "border-rule"}`}>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <StatusLabel status={statusOf(current)} />
                  <span className="note">{notesOf(current)}</span>
                </div>
                <h2 className="item-title">{current.title}</h2>
                {current.question
                  ? <AnswerForm key={current.id} entry={current} state={state} dispatch={dispatch} />
                  : current.description && <p className="break-words text-ink-soft">{current.description}</p>}
              </div>

              <div className="space-y-4">
                <h3 className="section-title">{current.answer ? "Changes with this decision" : "Waiting on this decision"}</h3>
                {shown.length > 0 ? (
                  <ul className="space-y-3">
                    {shown.map((id) => <EffectRow key={id} title={data.nodes.find((n) => n.id === id)?.title} effect={effectOn(id)} />)}
                  </ul>
                ) : (
                  <p className="text-ink-soft">Nothing else in this project depends on it.</p>
                )}
                {affected.length > getImpact(data.edges, current.id, "direct").nodeIds.length && (
                  <button type="button" onClick={() => setShowAll(!showAll)} className="btn-quiet">
                    {showAll ? "Show direct effects only" : `Show everything affected (${affected.length})`}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <p>Open the full graph to see how the parts of this project are linked.</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-rule pt-5">
            <p className="text-base text-ink-soft">“Blocked” comes from a written rule. “Affected” links may be suggested by AI.</p>
            <button type="button" aria-expanded={showGraph} onClick={() => setShowGraph(!showGraph)} className="btn">
              {showGraph ? "Hide the full graph" : "Show the full graph"}
            </button>
          </div>
        </section>
      </div>

      {showGraph && (
        <section aria-labelledby="graph-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="graph-heading" className="section-title">Full graph</h2>
            <button type="button" onClick={() => setResets(resets + 1)} className="btn">Reset graph</button>
          </div>
          <p className="max-w-[70ch] text-base text-ink-soft">
            Solid line: written rule. Dashed line: AI-suggested or to be confirmed. An arrow means a change at the start may affect the end. “⊘ Blocks” is waiting on a decision, and “Conflicts” marks a contradiction.
          </p>
          <Suspense fallback={<p role="status">Loading graph…</p>}>
            <ImpactGraph
              key={resets}
              nodes={data.nodes}
              edges={data.edges}
              selectedId={current?.id}
              affected={affected}
              upstream={upstream}
              activeBlocks={data.activeBlocks}
              onSelect={setSelectedId}
            />
          </Suspense>
        </section>
      )}
    </>
  );
}
