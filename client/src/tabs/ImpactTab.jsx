import { useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { getImpact, getOpenBlockers, isResolved } from "../../../shared/graph.js";
import { StatusMark } from "../components/Badges.jsx";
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
  const detailsRef = useRef(null);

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

  const titles = Object.fromEntries(data.nodes.map((n) => [n.id, n.title]));
  const selected = data.nodes.find((n) => n.id === selectedNodeId);
  const select = (id) => {
    // flushSync draws the details now, so we can scroll to them if they are off screen.
    flushSync(() => { setDraft(""); dispatch({ type: "SELECT_NODE", id }); });
    detailsRef.current?.scrollIntoView({ block: "nearest" });
  };
  const save = () => { dispatch({ type: "SET_ANSWER", id: selected.id, answer: draft.trim() }); setDraft(""); };

  const details = selected && (
    <div ref={detailsRef} className="panel p-4 text-sm leading-6" aria-live="polite">
      <h3 className="text-base font-semibold">{selected.title}</h3>
      <dl className="mt-1 grid gap-x-4 sm:grid-cols-[auto_1fr]">
        <Fact name="Depends directly on">{[...upstream].map((id) => titles[id]).join(", ") || "nothing"}</Fact>
        <Fact name="Blocked by">{getOpenBlockers(data, selected.id).map((b) => b.title).join(", ") || "nothing"}</Fact>
        <Fact name={`Affects ${affected.size}`}>{[...affected].map((id) => titles[id]).join(", ") || "nothing else"}</Fact>
      </dl>
      {selected.question && !selected.answer && (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 basis-72 font-medium">{selected.question.text}
            <input className="field" value={draft} onChange={(e) => setDraft(e.target.value)} />
          </label>
          <button type="button" className="btn-primary" disabled={!draft.trim()} onClick={save}>Record answer</button>
        </div>
      )}
      {selected.answer && <p className="mt-2 text-teal-900"><strong>Answer recorded by you:</strong> {selected.answer}</p>}
    </div>
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Switch label="View" value={view} onChange={setView} options={[["list", "List"], ["graph", "Graph"]]} />
        <Switch label="Show effects" value={mode} onChange={setMode} options={[["direct", "Direct"], ["full", "Full"]]} />
        {view === "graph" && <button type="button" className="btn" onClick={() => { select(null); setResets(resets + 1); }}>Reset</button>}
      </div>

      {view === "graph" ? (
        <>
          <p className="max-w-3xl text-sm leading-6 text-slate-700">
            <span className="font-semibold text-red-800">⊘ Blocks:</span> waiting on a decision. Solid line: rule. Dashed line: AI-suggested or proposed. An arrow means a change at the start may affect the end. “Conflicts” marks a contradiction.
          </p>
          <ImpactGraph key={resets} nodes={data.nodes} edges={data.edges} selectedId={selectedNodeId}
            affected={affected} upstream={upstream} activeBlocks={data.activeBlocks} onSelect={select} />
          {details}
        </>
      ) : (
        <ul className="space-y-1.5">
          {data.nodes.map((n) => {
            const blockers = getOpenBlockers(data, n.id);
            return (
              <li key={n.id}>
                <button
                  type="button"
                  className="panel flex min-h-11 w-full cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 text-left transition-colors hover:border-slate-400 aria-pressed:border-brand aria-pressed:bg-teal-50"
                  aria-pressed={n.id === selectedNodeId}
                  onClick={() => select(n.id)}
                >
                  <StatusMark status={n.status} />
                  <span className="font-medium">{n.title}</span>
                  {blockers.length > 0 && <span className="text-sm font-medium text-red-800">⊘ Blocked by {blockers.map((b) => b.title).join(", ")}</span>}
                  <span className="text-sm text-slate-600 sm:ml-auto">{n.label}</span>
                </button>
                {n.id === selectedNodeId && <div className="mt-1.5 mb-3">{details}</div>}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Fact({ name, children }) {
  return (
    <>
      <dt className="font-medium">{name}</dt>
      <dd className="break-words text-slate-700">{children}</dd>
    </>
  );
}

function Switch({ label, value, onChange, options }) {
  return (
    <div role="group" aria-label={label} className="flex items-center gap-2 text-sm">
      <span className="text-slate-600">{label}</span>
      <div className="flex rounded-md border border-slate-300 bg-white p-0.5">
        {options.map(([id, text]) => (
          <button
            key={id}
            type="button"
            aria-pressed={value === id}
            onClick={() => onChange(id)}
            className="min-h-8 cursor-pointer rounded px-3 font-medium text-slate-700 transition-colors hover:bg-slate-100 aria-pressed:bg-brand aria-pressed:text-white pointer-coarse:min-h-10"
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}
