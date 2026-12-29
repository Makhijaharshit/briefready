import { useMemo, useState } from "react";
import { getImpact, getOpenBlockers, isResolved } from "../../../shared/graph.js";
import ImpactGraph from "../components/ImpactGraph.jsx";

const STATUS = { confirmed: "Confirmed", unclear: "Unclear", missing: "Missing", proposed: "To be confirmed" };
const ORIGIN = { ai: "AI", rule: "Rule", user: "Added by you", simulation: "To be confirmed" };

const tags = (n) => [
  n.answer ? "Answered" : (STATUS[n.status] ?? "Deliverable"),
  ORIGIN[n.origin], n.edited && "Edited", n.needsReview && "Needs review",
].filter(Boolean).join(", ");

export default function ImpactTab({ state, dispatch }) {
  const { analysis, simulation, simulationAccepted, selectedNodeId } = state;
  const [mode, setMode] = useState("full");
  const [view, setView] = useState("list");
  const [resets, setResets] = useState(0);
  const [draft, setDraft] = useState("");

  const data = useMemo(() => {
    if (!analysis) return null;
    const extra = simulationAccepted && simulation ? simulation : { items: [], edges: [] };
    const items = [...analysis.items, ...extra.items];
    const edges = [...analysis.edges, ...extra.edges];
    const nodes = [
      ...items.map((i) => ({ ...i, label: tags(i) })),
      ...analysis.deliverables.map((d) => ({ ...d, label: tags(d) })),
    ];
    const activeBlocks = new Set(edges
      .filter((e) => e.relationship === "blocks" && items.some((i) => i.id === e.source && !isResolved(i)))
      .map((e) => e.id));
    return { items, edges, nodes, activeBlocks };
  }, [analysis, simulation, simulationAccepted]);

  const { affected, upstream } = useMemo(() => ({
    affected: new Set(data && selectedNodeId ? getImpact(data.edges, selectedNodeId, mode).nodeIds : []),
    upstream: new Set(data?.edges
      .filter((e) => e.target === selectedNodeId && e.relationship !== "conflicts_with")
      .map((e) => e.source)),
  }), [data, selectedNodeId, mode]);

  if (!data) return <p>Analyse a request to see its impact.</p>;

  const titles = Object.fromEntries(data.nodes.map((n) => [n.id, n.title]));
  const selected = data.nodes.find((n) => n.id === selectedNodeId);
  const select = (id) => { setDraft(""); dispatch({ type: "SELECT_NODE", id }); };
  const save = () => { dispatch({ type: "SET_ANSWER", id: selected.id, answer: draft.trim() }); setDraft(""); };
  const button = (active) => `rounded border px-3 py-1 ${active ? "font-bold underline" : ""}`;

  return (
    <section className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button className={button(view === "list")} aria-pressed={view === "list"} onClick={() => setView("list")}>List</button>
        <button className={button(view === "graph")} aria-pressed={view === "graph"} onClick={() => setView("graph")}>Graph</button>
        <button className={button(mode === "direct")} aria-pressed={mode === "direct"} onClick={() => setMode("direct")}>Direct</button>
        <button className={button(mode === "full")} aria-pressed={mode === "full"} onClick={() => setMode("full")}>Full</button>
        {view === "graph" && <button className={button(false)} onClick={() => { select(null); setResets(resets + 1); }}>Reset</button>}
      </div>
      <p className="text-sm">⛔ Blocked: waiting on a decision. Solid line: rule. Dashed line: AI-suggested or proposed. An arrow means a change at the start may affect the end. “Conflicts” marks a contradiction.</p>

      {view === "graph" ? (
        <ImpactGraph key={resets} nodes={data.nodes} edges={data.edges} selectedId={selectedNodeId}
          affected={affected} upstream={upstream} activeBlocks={data.activeBlocks} onSelect={select} />
      ) : (
        <ul className="space-y-1">
          {data.nodes.map((n) => {
            const blockers = getOpenBlockers(data, n.id);
            return (
              <li key={n.id}>
                <button className="w-full rounded border p-2 text-left" aria-pressed={n.id === selectedNodeId} onClick={() => select(n.id)}>
                  {n.title} ({n.label})
                  {blockers.length > 0 && <span> ⛔ Blocked by {blockers.map((b) => b.title).join(", ")}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {selected && (
        <div className="rounded border p-3" aria-live="polite">
          <h3 className="font-bold">{selected.title}</h3>
          <p>Depends directly on: {[...upstream].map((id) => titles[id]).join(", ") || "nothing"}</p>
          <p>Blocked by: {getOpenBlockers(data, selected.id).map((b) => b.title).join(", ") || "nothing"}</p>
          <p>Affects {affected.size}: {[...affected].map((id) => titles[id]).join(", ") || "nothing else"}</p>
          {selected.question && !selected.answer && (
            <div className="mt-2">
              <label className="block">{selected.question.text}
                <input className="block w-full rounded border p-1" value={draft} onChange={(e) => setDraft(e.target.value)} />
              </label>
              <button className="mt-1 rounded border px-3 py-1" disabled={!draft.trim()} onClick={save}>Record answer</button>
            </div>
          )}
          {selected.answer && <p>Answer recorded by you: {selected.answer}</p>}
        </div>
      )}
    </section>
  );
}
