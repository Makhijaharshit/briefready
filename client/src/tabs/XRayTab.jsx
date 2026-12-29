import { useState } from "react";
import { NoQuoteNote, OriginBadge, PriorityBadge, StatusMark, TagPill } from "../components/Badges.jsx";
import InspectorPanel from "../components/InspectorPanel.jsx";

const GROUPS = [
  {
    status: "confirmed",
    title: "Confirmed",
    subtitle: "The client said this. It is not approval.",
    emptyText: "No confirmed items yet.",
  },
  {
    status: "unclear",
    title: "Unclear",
    subtitle: "The client mentioned this, but it can be read in different ways.",
    emptyText: null,
  },
  {
    status: "missing",
    title: "Missing",
    subtitle: "Not stated by the client, but needed before quoting or building.",
    emptyText: null,
  },
];

const BLANK_NEW_ITEM = {
  title: "",
  description: "",
  kind: "requirement",
  status: "unclear",
  reason: "",
  questionText: "",
  questionPriority: "medium",
};

// The same fields for adding and editing an item.
function ItemFields({ values, onChange }) {
  const set = (name) => (e) => onChange({ ...values, [name]: e.target.value });
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="block font-medium sm:col-span-2">
        Title
        <input type="text" required value={values.title} onChange={set("title")} className="field" />
      </label>
      <label className="block font-medium">
        Status
        <select value={values.status} onChange={set("status")} className="field">
          <option value="confirmed">Confirmed</option>
          <option value="unclear">Unclear</option>
          <option value="missing">Missing</option>
        </select>
      </label>
      <label className="block font-medium">
        Kind
        <select value={values.kind} onChange={set("kind")} className="field">
          <option value="requirement">Requirement</option>
          <option value="constraint">Constraint</option>
          <option value="decision">Decision</option>
        </select>
      </label>
      <label className="block font-medium sm:col-span-2">
        Explanation
        <textarea rows={2} value={values.description} onChange={set("description")} className="field" />
      </label>
      <label className="block font-medium sm:col-span-2">
        Reason (optional)
        <input type="text" value={values.reason} onChange={set("reason")} className="field" />
      </label>
      <label className="block font-medium sm:col-span-2">
        Client question (optional)
        <input type="text" value={values.questionText} onChange={set("questionText")} className="field" />
      </label>
      {values.questionText.trim() && (
        <label className="block font-medium">
          Priority
          <select value={values.questionPriority} onChange={set("questionPriority")} className="field">
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </label>
      )}
    </div>
  );
}

function XRayItem({ item, isSelected, onSelect, dispatch }) {
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [draft, setDraft] = useState(null);

  function startEdit() {
    setDraft({
      title: item.title,
      description: item.description,
      kind: item.kind,
      status: item.status,
      reason: item.reason ?? "",
      questionText: item.question?.text ?? "",
      questionPriority: item.question?.priority ?? "medium",
      questionReason: item.question?.reason ?? "",
      markReviewed: false,
    });
    setEditing(true);
    setConfirmDelete(false);
  }

  function saveEdit(event) {
    event.preventDefault();
    const title = draft.title.trim();
    if (!title) return;
    const changes = {
      title,
      description: draft.description.trim(),
      kind: draft.kind,
      status: draft.status,
      reason: draft.reason.trim() || null,
      question: draft.questionText.trim()
        ? {
            text: draft.questionText.trim(),
            priority: draft.questionPriority,
            reason: draft.questionReason.trim() || draft.reason.trim() || "Added while editing.",
          }
        : null,
      needsReview: draft.markReviewed ? false : item.needsReview,
    };
    dispatch({ type: "EDIT_ITEM", id: item.id, changes });
    setEditing(false);
  }

  function handleStatusChange(nextStatus) {
    dispatch({
      type: "EDIT_ITEM",
      id: item.id,
      changes: {
        status: nextStatus,
        needsReview: nextStatus === "confirmed" ? false : item.needsReview,
      },
    });
  }

  if (editing) {
    return (
      <li className="p-4">
        <form onSubmit={saveEdit} className="space-y-3 text-sm">
          <ItemFields values={draft} onChange={setDraft} />
          {item.needsReview && (
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={draft.markReviewed} onChange={(e) => setDraft({ ...draft, markReviewed: e.target.checked })} />
              Mark as reviewed (clears the &ldquo;Needs review&rdquo; flag)
            </label>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="submit" className="btn-primary">Save changes</button>
            <button type="button" onClick={() => setEditing(false)} className="btn">Cancel</button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className={`p-4 ${isSelected ? "bg-teal-50" : ""}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-72 space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <button
              type="button"
              onClick={onSelect}
              aria-pressed={isSelected}
              className="inline-flex min-h-6 cursor-pointer items-center gap-1 text-left font-semibold break-words hover:text-brand hover:underline"
            >
              {item.title}
              <svg viewBox="0 0 12 12" aria-hidden="true" className="size-3 shrink-0 text-slate-500"><path d="m4 2 4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
            </button>
            <OriginBadge origin={item.origin} />
            {item.kind !== "requirement" && <TagPill>{item.kind === "constraint" ? "Constraint" : "Decision"}</TagPill>}
            {item.edited && <TagPill tone="info">Edited</TagPill>}
            {item.needsReview && <TagPill tone="warning">Needs review</TagPill>}
            {item.status === "confirmed" && !item.evidence?.quote && <NoQuoteNote />}
          </div>
          {item.evidence?.quote && <blockquote className="quote">“{item.evidence.quote}”</blockquote>}
          {item.description && <p className="max-w-3xl text-sm leading-6 break-words text-slate-700">{item.description}</p>}
          {item.reason && (
            <p className="max-w-3xl text-sm leading-6 break-words text-slate-700">
              <span className="font-medium text-slate-900">Reason:</span> {item.reason}
            </p>
          )}
          {item.answer && (
            <p className="text-sm break-words text-teal-900">
              <span className="font-medium">Client answer (recorded by you):</span> {item.answer}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {confirmDelete ? (
            <>
              <span className="mr-1 text-sm text-rose-800">Delete this item?</span>
              <button type="button" onClick={() => dispatch({ type: "DELETE_ITEM", id: item.id })} className="btn-primary bg-rose-700 hover:bg-rose-800">
                Yes, delete
              </button>
              <button type="button" onClick={() => setConfirmDelete(false)} className="btn">Cancel</button>
            </>
          ) : (
            <>
              <select aria-label={`Status of ${item.title}`} value={item.status} onChange={(e) => handleStatusChange(e.target.value)} className="field mt-0 w-auto cursor-pointer">
                <option value="confirmed">Confirmed</option>
                <option value="unclear">Unclear</option>
                <option value="missing">Missing</option>
              </select>
              <button type="button" onClick={startEdit} aria-label={`Edit ${item.title}`} className="btn-quiet">Edit</button>
              <button type="button" onClick={() => setConfirmDelete(true)} aria-label={`Delete ${item.title}`} className="btn-quiet text-rose-700 hover:bg-rose-50 hover:text-rose-800">
                Delete
              </button>
            </>
          )}
        </div>
      </div>
    </li>
  );
}

function SectionTitle({ id, status, title, count, note }) {
  return (
    <div id={id} className="mb-2 scroll-mt-4">
      <h3 className="flex items-center gap-2 text-lg font-semibold">
        {status && <StatusMark status={status} />}
        {title} <span className="font-normal text-slate-600 tabular-nums">{count}</span>
      </h3>
      <p className="text-sm text-slate-600">{note}</p>
    </div>
  );
}

export default function XRayTab({ state, dispatch }) {
  const [adding, setAdding] = useState(false);
  const [newItem, setNewItem] = useState(BLANK_NEW_ITEM);

  const { items, contradictions, exclusions } = state.analysis;
  const confirmed = items.filter((i) => i.status === "confirmed");
  const unclear = items.filter((i) => i.status === "unclear");
  const missing = items.filter((i) => i.status === "missing");
  const needsReviewCount = items.filter((i) => i.needsReview).length;
  const acceptedSimCount = state.simulationAccepted ? state.simulation?.items?.length ?? 0 : 0;

  function handleAddItem(event) {
    event.preventDefault();
    const title = newItem.title.trim();
    if (!title) return;
    dispatch({
      type: "ADD_ITEM",
      item: {
        title,
        description: newItem.description,
        kind: newItem.kind,
        status: newItem.status,
        reason: newItem.reason || null,
        question: newItem.questionText.trim()
          ? {
              text: newItem.questionText.trim(),
              priority: newItem.questionPriority,
              reason: newItem.reason.trim() || "Added by you.",
            }
          : null,
        tag: "other",
        origin: "user",
        evidence: null,
      },
    });
    setNewItem(BLANK_NEW_ITEM);
    setAdding(false);
  }

  const lists = { confirmed, unclear, missing };
  const jumpTo = (id) => document.getElementById(id)?.scrollIntoView();

  return (
    <div className={state.selectedNodeId ? "grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]" : ""}>
      <div className="min-w-0 space-y-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {GROUPS.map(({ status, title }) => (
              <button key={status} type="button" onClick={() => jumpTo(`xray-${status}`)} className="btn">
                <StatusMark status={status} />
                <span className="tabular-nums">{lists[status].length} {title.toLowerCase()}</span>
              </button>
            ))}
            {contradictions.length > 0 && (
              <button type="button" onClick={() => jumpTo("xray-contradictions")} className="btn">
                {contradictions.length} {contradictions.length === 1 ? "contradiction" : "contradictions"}
              </button>
            )}
            {needsReviewCount > 0 && <TagPill tone="warning">{needsReviewCount} to review</TagPill>}
          </div>
          <button type="button" aria-expanded={adding} onClick={() => setAdding((open) => !open)} className={adding ? "btn" : "btn-primary"}>
            {adding ? "Close form" : "Add item"}
          </button>
        </div>

        {adding && (
          <form onSubmit={handleAddItem} className="panel space-y-3 p-4 text-sm">
            <ItemFields values={newItem} onChange={setNewItem} />
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="btn-primary">Save item</button>
              <button
                type="button"
                onClick={() => {
                  setNewItem(BLANK_NEW_ITEM);
                  setAdding(false);
                }}
                className="btn"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {unclear.length === 0 && missing.length === 0 && contradictions.length === 0 && (
          <p className="text-sm text-slate-700">
            Nothing unclear found. Check the original message yourself before relying on this.
          </p>
        )}

        {GROUPS.map(({ status, title, subtitle, emptyText }) => {
          const list = lists[status];
          if (list.length === 0 && !emptyText) return null;
          return (
            <section key={status}>
              <SectionTitle id={`xray-${status}`} status={status} title={title} count={list.length} note={subtitle} />
              {list.length === 0 ? (
                <p className="text-sm text-slate-700">{emptyText}</p>
              ) : (
                <ul className="panel divide-y divide-slate-200 overflow-hidden">
                  {list.map((item) => (
                    <XRayItem
                      key={item.id}
                      item={item}
                      isSelected={state.selectedNodeId === item.id}
                      onSelect={() => dispatch({ type: "SELECT_NODE", id: item.id })}
                      dispatch={dispatch}
                    />
                  ))}
                </ul>
              )}
            </section>
          );
        })}

        {contradictions.length > 0 && (
          <section>
            <SectionTitle id="xray-contradictions" title="Contradictions" count={contradictions.length} note="These statements conflict. Neither side is chosen for you." />
            <ul className="panel divide-y divide-slate-200">
              {contradictions.map((c) => (
                <li key={c.id} className="space-y-2 p-4 text-sm leading-6">
                  {c.quotes.map((quote, n) => <blockquote key={n} className="quote">“{quote}”</blockquote>)}
                  <p className="break-words text-slate-700">{c.explanation}</p>
                  <p className="break-words">
                    <span className="font-medium">Question:</span> {c.question.text} <PriorityBadge priority={c.question.priority} />
                  </p>
                  {c.answer && (
                    <p className="break-words text-teal-900">
                      <span className="font-medium">Client answer (recorded by you):</span> {c.answer}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {exclusions.length > 0 && (
          <section>
            <SectionTitle title="Exclusions" count={exclusions.length} note="The client said they do not want these." />
            <ul className="panel divide-y divide-slate-200">
              {exclusions.map((ex, n) => (
                <li key={n} className="p-4">
                  <p className="font-semibold break-words">{ex.title}</p>
                  {ex.quote && <blockquote className="quote mt-1">“{ex.quote}”</blockquote>}
                </li>
              ))}
            </ul>
          </section>
        )}

        {acceptedSimCount > 0 && (
          <p className="text-sm text-slate-700">
            {acceptedSimCount} simulated items are in your draft as <strong>To be confirmed</strong>. You can remove them in the Simulator tab.
          </p>
        )}
      </div>

      {state.selectedNodeId && (
        // Small screens: a panel fixed to the bottom, so it is visible wherever the user tapped.
        <div className="fixed inset-x-0 bottom-0 z-10 max-h-[60vh] overflow-y-auto shadow-[0_-4px_16px_rgb(15_23_42/0.15)] lg:sticky lg:inset-x-auto lg:top-4 lg:bottom-auto lg:max-h-[calc(100vh-2rem)] lg:self-start lg:shadow-none">
          <InspectorPanel state={state} dispatch={dispatch} />
        </div>
      )}
    </div>
  );
}
