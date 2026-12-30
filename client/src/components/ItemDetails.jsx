import { useEffect, useRef, useState } from "react";
import AnswerForm from "./AnswerForm.jsx";
import StatusLabel, { notesOf, statusOf } from "./StatusLabel.jsx";

// The same fields for adding and editing an item.
export function ItemFields({ values, onChange }) {
  const set = (name) => (e) => onChange({ ...values, [name]: e.target.value });
  const label = "block space-y-1 text-[15px] font-medium";
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <label className={`${label} sm:col-span-2`}>
        <span>Title</span>
        <input type="text" required autoFocus value={values.title} onChange={set("title")} className="field" />
      </label>
      <label className={label}>
        <span>Status</span>
        <select value={values.status} onChange={set("status")} className="field">
          <option value="confirmed">Confirmed</option>
          <option value="unclear">Unclear</option>
          <option value="missing">Missing</option>
        </select>
      </label>
      <label className={label}>
        <span>Kind</span>
        <select value={values.kind} onChange={set("kind")} className="field">
          <option value="requirement">Requirement</option>
          <option value="constraint">Constraint</option>
          <option value="decision">Decision</option>
        </select>
      </label>
      <label className={`${label} sm:col-span-2`}>
        <span>Explanation</span>
        <textarea rows={3} value={values.description} onChange={set("description")} className="field" />
      </label>
      <label className={`${label} sm:col-span-2`}>
        <span>Reason (optional)</span>
        <textarea rows={2} value={values.reason} onChange={set("reason")} className="field" />
      </label>
      <label className={`${label} sm:col-span-2`}>
        <span>Client question (optional)</span>
        <textarea rows={2} value={values.questionText} onChange={set("questionText")} className="field" />
      </label>
      {values.questionText.trim() && (
        <label className={label}>
          <span>Priority</span>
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

function EditForm({ item, dispatch, onClose }) {
  const [draft, setDraft] = useState({
    title: item.title,
    description: item.description,
    kind: item.kind,
    status: item.status,
    reason: item.reason ?? "",
    questionText: item.question?.text ?? "",
    questionPriority: item.question?.priority ?? "medium",
    markReviewed: false,
  });

  function save(event) {
    event.preventDefault();
    const title = draft.title.trim();
    if (!title) return;
    const reason = draft.reason.trim();
    const changes = {
      title,
      description: draft.description.trim(),
      kind: draft.kind,
      status: draft.status,
      reason: reason || null,
      question: draft.questionText.trim()
        ? {
            text: draft.questionText.trim(),
            priority: draft.questionPriority,
            reason: item.question?.reason || reason || "Added while editing.",
          }
        : null,
      needsReview: draft.markReviewed ? false : item.needsReview,
    };
    dispatch({ type: "EDIT_ITEM", id: item.id, changes });
    onClose();
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <ItemFields values={draft} onChange={setDraft} />
      {item.needsReview && (
        <label className="flex min-h-11 items-center gap-2 text-base">
          <input type="checkbox" checked={draft.markReviewed} onChange={(e) => setDraft({ ...draft, markReviewed: e.target.checked })} />
          Mark as reviewed (clears “Needs review”)
        </label>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn-primary">Save changes</button>
        <button type="button" onClick={onClose} className="btn">Cancel</button>
      </div>
    </form>
  );
}

// Everything about the selected item or contradiction. Give it key={entry.id} so open forms close on a new selection.
export default function ItemDetails({ entry, state, dispatch, onClose }) {
  const [mode, setMode] = useState(null); // null, "edit" or "delete"
  const editButton = useRef(null);
  const wasOpen = useRef(false);

  // The form or question just closed, taking the focused button with it.
  useEffect(() => {
    if (!mode && wasOpen.current) editButton.current?.focus();
    wasOpen.current = Boolean(mode);
  }, [mode]);

  const isItem = !entry.quotes; // contradictions have quotes and cannot be edited
  const canAnswer = entry.question || entry.answer || entry.status !== "confirmed";

  function changeStatus(event) {
    const status = event.target.value;
    dispatch({
      type: "EDIT_ITEM",
      id: entry.id,
      changes: { status, needsReview: status === "confirmed" ? false : entry.needsReview },
    });
  }

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <StatusLabel status={statusOf(entry)} />
          <span className="note">{notesOf(entry)}</span>
        </div>
        <button type="button" onClick={onClose} className="btn -mt-1 lg:hidden">Close</button>
      </div>

      {mode === "edit" ? (
        <EditForm item={entry} dispatch={dispatch} onClose={() => setMode(null)} />
      ) : (
        <>
          <h2 className="item-title">{entry.title ?? "The client said two different things"}</h2>
          {entry.quotes?.map((quote, n) => <blockquote key={n} className="font-quote text-[20px] break-words">“{quote}”</blockquote>)}
          {(entry.description || entry.explanation) && <p className="break-words">{entry.description || entry.explanation}</p>}
          {entry.reason && <p className="break-words text-ink-soft">{entry.reason}</p>}

          {canAnswer && (
            <div className="border-t border-rule pt-5">
              <AnswerForm entry={entry} state={state} dispatch={dispatch} />
            </div>
          )}

          {isItem && (mode === "delete" ? (
            <div role="group" aria-label={`Delete ${entry.title}`} className="flex flex-wrap items-center gap-3">
              <p className="w-full font-medium">Delete this item?</p>
              <button type="button" autoFocus onClick={() => setMode(null)} className="btn">Cancel</button>
              <button type="button" onClick={() => dispatch({ type: "DELETE_ITEM", id: entry.id })} className="btn-primary">Yes, delete</button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-base">
              <button ref={editButton} type="button" onClick={() => setMode("edit")} className="btn-quiet">Edit item</button>
              <button type="button" onClick={() => setMode("delete")} className="btn-quiet">Delete</button>
              <label className="flex items-center gap-3 font-medium whitespace-nowrap">
                Change status
                <select value={entry.status} onChange={changeStatus} className="field w-auto cursor-pointer text-base">
                  <option value="confirmed">Confirmed</option>
                  <option value="unclear">Unclear</option>
                  <option value="missing">Missing</option>
                </select>
              </label>
            </div>
          ))}
        </>
      )}
    </>
  );
}
