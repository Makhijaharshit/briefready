import { useEffect, useState } from "react";
import { OriginBadge, PriorityBadge, StatusBadge, TagPill } from "../components/Badges.jsx";
import CopyButton from "../components/CopyButton.jsx";

const PRIORITY_RANK = { high: 0, medium: 1, low: 2 };

function collectQuestions(state) {
  if (!state.analysis) return [];
  const entries = [];

  for (const item of state.analysis.items) {
    if (!item.question) continue;
    entries.push({
      id: item.id,
      kind: "item",
      title: item.title,
      status: item.status,
      origin: item.origin,
      needsReview: item.needsReview,
      question: item.question,
      answer: item.answer,
    });
  }

  for (const c of state.analysis.contradictions) {
    if (!c.question) continue;
    entries.push({
      id: c.id,
      kind: "contradiction",
      title: c.explanation,
      status: null,
      origin: null,
      needsReview: false,
      question: c.question,
      answer: c.answer,
    });
  }

  if (state.simulationAccepted && state.simulation?.items) {
    for (const item of state.simulation.items) {
      if (!item.question) continue;
      entries.push({
        id: item.id,
        kind: "simulation",
        title: item.title,
        status: item.status,
        origin: item.origin,
        needsReview: false,
        question: item.question,
        answer: item.answer,
      });
    }
  }

  return entries.sort(
    (a, b) =>
      (PRIORITY_RANK[a.question.priority] ?? 3) -
      (PRIORITY_RANK[b.question.priority] ?? 3),
  );
}

function formatQuestionsText(projectTitle, openQuestions) {
  if (openQuestions.length === 0) return "";
  const lines = [`Questions for ${projectTitle}`, ""];
  openQuestions.forEach((entry, index) => {
    const tag = entry.question.priority.toUpperCase();
    const simNote = entry.kind === "simulation" ? " (To be confirmed)" : "";
    lines.push(`${index + 1}. [${tag}] ${entry.question.text}${simNote}`);
    if (entry.question.reason) {
      lines.push(`   Why we ask: ${entry.question.reason}`);
    }
  });
  return lines.join("\n");
}

function QuestionCard({ entry, dispatch }) {
  const [editing, setEditing] = useState(!entry.answer);
  const [draft, setDraft] = useState(entry.answer ?? "");

  useEffect(() => {
    setDraft(entry.answer ?? "");
    setEditing(!entry.answer);
  }, [entry.answer]);

  function handleSave(event) {
    event.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    dispatch({ type: "SET_ANSWER", id: entry.id, answer: trimmed });
    setEditing(false);
  }

  function handleClear() {
    dispatch({ type: "SET_ANSWER", id: entry.id, answer: null });
    setDraft("");
    setEditing(true);
  }

  return (
    <article className="space-y-2.5 rounded-lg border border-slate-300 bg-white p-4 text-sm">
      <div className="flex flex-wrap items-center gap-1.5">
        <PriorityBadge priority={entry.question.priority} />
        {entry.kind === "contradiction" && <TagPill tone="warning">Contradiction</TagPill>}
        {entry.status && <StatusBadge status={entry.status} />}
        {entry.origin && <OriginBadge origin={entry.origin} />}
        {entry.needsReview && <TagPill tone="warning">Needs review</TagPill>}
      </div>

      <div>
        <p className="text-base font-semibold text-slate-900">{entry.question.text}</p>
        <p className="mt-1 text-xs text-slate-600">
          <span className="font-medium text-slate-800">Related to:</span> {entry.title}
        </p>
        {entry.question.reason && (
          <p className="mt-0.5 text-xs text-slate-600">
            <span className="font-medium text-slate-800">Reason:</span> {entry.question.reason}
          </p>
        )}
      </div>

      {entry.answer && !editing ? (
        <div className="space-y-2 rounded border border-emerald-200 bg-emerald-50 p-3">
          <p className="text-xs font-medium text-emerald-900">Recorded by you</p>
          <p className="text-sm text-emerald-950">{entry.answer}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setDraft(entry.answer);
                setEditing(true);
              }}
              className="cursor-pointer rounded border border-emerald-300 bg-white px-2.5 py-1 text-xs font-medium text-emerald-950 hover:bg-emerald-100"
            >
              Edit answer
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="cursor-pointer rounded border border-emerald-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear answer
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-2 pt-1">
          <label htmlFor={`answer-${entry.id}`} className="sr-only">
            Answer for: {entry.question.text}
          </label>
          <input
            id={`answer-${entry.id}`}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Record the client's answer, e.g. Razorpay"
            className="w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={!draft.trim()}
              className="cursor-pointer rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Save answer
            </button>
            {entry.answer && (
              <button
                type="button"
                onClick={() => {
                  setDraft(entry.answer);
                  setEditing(false);
                }}
                className="cursor-pointer rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
    </article>
  );
}

export default function QuestionsTab({ state, dispatch }) {
  if (!state.analysis) {
    return (
      <p className="rounded-lg border border-slate-300 bg-white p-6 text-sm text-slate-600">
        Analyse a request or open <strong>View saved sample result</strong> above to see client questions.
      </p>
    );
  }

  const allQuestions = collectQuestions(state);
  const openQuestions = allQuestions.filter((entry) => !entry.answer);
  const answeredQuestions = allQuestions.filter((entry) => Boolean(entry.answer));
  const copyText = formatQuestionsText(state.analysis.project.title, openQuestions);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-slate-300 bg-white p-4">
        <div className="text-sm text-slate-700">
          <p className="text-base font-semibold text-slate-900">Client questions</p>
          <p className="mt-0.5">
            <strong>{openQuestions.length}</strong> open ·{" "}
            <strong>{answeredQuestions.length}</strong> answered
          </p>
        </div>

        <CopyButton text={copyText} label="Copy questions" />
      </div>

      <section className="space-y-3">
        <h3 className="text-base font-semibold text-slate-900">
          Open questions{" "}
          <span className="font-normal text-slate-500">({openQuestions.length})</span>
        </h3>

        {openQuestions.length === 0 ? (
          <p className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-700">
            Nothing unclear found. Check the original message yourself before relying on this.
          </p>
        ) : (
          <div className="space-y-3">
            {openQuestions.map((entry) => (
              <QuestionCard key={entry.id} entry={entry} dispatch={dispatch} />
            ))}
          </div>
        )}
      </section>

      {answeredQuestions.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-base font-semibold text-slate-900">
            Answered{" "}
            <span className="font-normal text-slate-500">({answeredQuestions.length})</span>
          </h3>
          <div className="space-y-3">
            {answeredQuestions.map((entry) => (
              <QuestionCard key={entry.id} entry={entry} dispatch={dispatch} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
