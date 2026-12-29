import { useEffect, useState } from "react";
import { getImpact, getOpenBlockers } from "../../../shared/graph.js";
import { NoQuoteNote, OriginBadge, StatusBadge, TagPill } from "./Badges.jsx";

export default function InspectorPanel({ state, dispatch }) {
  const { analysis, simulation, simulationAccepted, selectedNodeId } = state;
  const [answerDraft, setAnswerDraft] = useState("");

  const item =
    analysis?.items.find((entry) => entry.id === selectedNodeId) ??
    simulation?.items?.find((entry) => entry.id === selectedNodeId) ??
    null;

  const isSimulated = Boolean(
    item && simulation?.items?.some((entry) => entry.id === item.id),
  );

  const deliverable = !item
    ? analysis?.deliverables.find((entry) => entry.id === selectedNodeId) ?? null
    : null;

  useEffect(() => {
    setAnswerDraft(item?.answer ?? "");
  }, [selectedNodeId, item?.answer]);

  if (!analysis || !selectedNodeId || (!item && !deliverable)) {
    return null;
  }

  const allNodes = [
    ...analysis.items,
    ...analysis.deliverables,
    ...(simulation?.items ?? []),
  ];
  const labelFor = (id) => allNodes.find((n) => n.id === id)?.title ?? id;

  const blockers = getOpenBlockers(analysis, selectedNodeId);
  const impact = getImpact(analysis.edges, selectedNodeId, "direct");

  const upstreamIds = (analysis.edges ?? [])
    .filter((edge) => edge.target === selectedNodeId && edge.relationship !== "conflicts_with")
    .map((edge) => edge.source);

  const canAnswer = item && (!isSimulated || simulationAccepted);

  function handleSaveAnswer(event) {
    event.preventDefault();
    if (!canAnswer) return;
    dispatch({ type: "SET_ANSWER", id: item.id, answer: answerDraft });
  }

  return (
    <aside
      aria-label="Selected item details"
      className="panel p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="break-words text-base font-semibold text-slate-900">
          {item ? item.title : deliverable.title}
        </h3>
        <button
          type="button"
          onClick={() => dispatch({ type: "SELECT_NODE", id: null })}
          aria-label="Close inspector"
          className="btn-quiet -mt-1.5 -mr-2"
        >
          Close
        </button>
      </div>

      {item ? (
        <div className="mt-3 space-y-3 text-sm">
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge status={item.status} />
            {!(item.status === "proposed" && item.origin === "simulation") && (
              <OriginBadge origin={item.origin} />
            )}
            <TagPill>{item.kind[0].toUpperCase() + item.kind.slice(1)}</TagPill>
            {item.edited && <TagPill tone="info">Edited</TagPill>}
            {item.needsReview && <TagPill tone="warning">Needs review</TagPill>}
            {item.status === "confirmed" && !item.evidence?.quote && <NoQuoteNote />}
          </div>

          {item.description && (
            <p className="break-words text-slate-700">{item.description}</p>
          )}

          {item.evidence?.quote && (
            <blockquote className="quote">
              “{item.evidence.quote}”
            </blockquote>
          )}

          {item.reason && (
            <div>
              <p className="font-medium text-slate-900">Why this matters</p>
              <p className="break-words text-slate-700">{item.reason}</p>
            </div>
          )}

          {item.question && (
            <div>
              <p className="font-medium text-slate-900">Client question</p>
              <p className="break-words text-slate-700">{item.question.text}</p>
              {item.question.reason && (
                <p className="mt-1 break-words text-slate-600">{item.question.reason}</p>
              )}
            </div>
          )}

          {canAnswer && (item.question || item.answer || item.status !== "confirmed") && (
            <form onSubmit={handleSaveAnswer} className="space-y-2 border-t border-slate-200 pt-3">
              <label
                htmlFor={`inspector-answer-${item.id}`}
                className="block font-medium"
              >
                Client answer
              </label>
              <input
                id={`inspector-answer-${item.id}`}
                type="text"
                value={answerDraft}
                onChange={(e) => setAnswerDraft(e.target.value)}
                className="field"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  className="btn-primary"
                >
                  Save answer
                </button>
                {item.answer && (
                  <button
                    type="button"
                    onClick={() => dispatch({ type: "SET_ANSWER", id: item.id, answer: null })}
                    className="btn"
                  >
                    Clear answer
                  </button>
                )}
              </div>
              {item.answer && (
                <p className="break-words text-teal-900">
                  Recorded by you: <span className="font-medium">{item.answer}</span>
                </p>
              )}
            </form>
          )}
        </div>
      ) : (
        <div className="mt-3 space-y-3 text-sm">
          <div className="flex flex-wrap gap-1.5">
            <TagPill>Deliverable</TagPill>
            <OriginBadge origin={deliverable.origin} />
          </div>
          {blockers.length > 0 && (
            <div className="rounded border border-rose-200 bg-rose-50 p-2.5">
              <p className="font-semibold text-rose-900">Currently blocked by</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4 text-rose-900">
                {blockers.map((b) => (
                  <li key={b.id} className="break-words">{b.title}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {(upstreamIds.length > 0 || impact.nodeIds.length > 0) && (
        <div className="mt-4 space-y-2 border-t border-slate-200 pt-3 text-sm">
          {upstreamIds.length > 0 && (
            <div>
              <p className="font-medium text-slate-900">Depends on</p>
              <ul className="mt-1 flex flex-wrap gap-1">
                {upstreamIds.map((id) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => dispatch({ type: "SELECT_NODE", id })}
                      className="btn min-h-8 py-1 text-left font-normal"
                    >
                      {labelFor(id)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {impact.nodeIds.length > 0 && (
            <div>
              <p className="font-medium text-slate-900">Directly affects</p>
              <ul className="mt-1 flex flex-wrap gap-1">
                {impact.nodeIds.map((id) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => dispatch({ type: "SELECT_NODE", id })}
                      className="btn min-h-8 py-1 text-left font-normal"
                    >
                      {labelFor(id)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </aside>
  );
}
