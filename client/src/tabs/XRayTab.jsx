import { useState } from "react";
<<<<<<< HEAD
import { NoQuoteNote, OriginBadge, PriorityBadge, StatusBadge, TagPill } from "../components/Badges.jsx";
import InspectorPanel from "../components/InspectorPanel.jsx";

const GROUPS = [
  {
    status: "confirmed",
    title: "Confirmed",
    subtitle: "The client said this (not client approval).",
    emptyText: "No confirmed items yet.",
  },
  {
    status: "unclear",
    title: "Unclear",
    subtitle: "The client mentioned this, but the scope can be read in different ways.",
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

function ItemCard({ item, isSelected, onSelect, dispatch }) {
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
      markReviewed: item.needsReview,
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
        ...(nextStatus === "confirmed" && item.needsReview ? { needsReview: false } : {}),
      },
    });
  }

  return (
    <article
      className={`rounded-lg border bg-white p-4 transition-colors ${
        isSelected ? "border-slate-900 ring-1 ring-slate-900" : "border-slate-300"
      }`}
    >
      {!editing ? (
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <button
              type="button"
              onClick={onSelect}
              className="cursor-pointer text-left text-base font-semibold text-slate-900 hover:underline"
            >
              {item.title}
            </button>
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={item.status} />
              <OriginBadge origin={item.origin} />
              {item.kind !== "requirement" && <TagPill>{item.kind}</TagPill>}
              {item.edited && <TagPill tone="info">Edited</TagPill>}
              {item.needsReview && <TagPill tone="warning">Needs review</TagPill>}
              {item.status === "confirmed" && !item.evidence?.quote && <NoQuoteNote />}
            </div>
          </div>

          {item.description && (
            <p className="text-sm text-slate-700">{item.description}</p>
          )}

          {item.evidence?.quote && (
            <blockquote className="rounded border-l-2 border-slate-400 bg-slate-50 px-3 py-1.5 text-sm text-slate-800 italic">
              “{item.evidence.quote}”
            </blockquote>
          )}

          {item.reason && (
            <p className="text-sm text-slate-600">
              <span className="font-medium text-slate-800">Reason:</span> {item.reason}
            </p>
          )}

          {item.answer && (
            <div className="rounded border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-sm text-emerald-950">
              <span className="font-medium">Client answer (recorded by you):</span> {item.answer}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor={`status-${item.id}`} className="sr-only">
                Change status for {item.title}
              </label>
              <select
                id={`status-${item.id}`}
                value={item.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="cursor-pointer rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-800"
              >
                <option value="confirmed">Confirmed</option>
                <option value="unclear">Unclear</option>
                <option value="missing">Missing</option>
              </select>

              <button
                type="button"
                onClick={onSelect}
                className="cursor-pointer rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Details
              </button>
              <button
                type="button"
                onClick={startEdit}
                className="cursor-pointer rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Edit
              </button>
            </div>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="cursor-pointer rounded px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
              >
                Delete
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-rose-800">Remove item?</span>
                <button
                  type="button"
                  onClick={() => dispatch({ type: "DELETE_ITEM", id: item.id })}
                  className="cursor-pointer rounded bg-rose-700 px-2 py-1 text-xs font-medium text-white hover:bg-rose-800"
                >
                  Yes, delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="cursor-pointer rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <form onSubmit={saveEdit} className="space-y-3 text-sm">
          <p className="font-semibold text-slate-900">Edit item</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-700">Title</span>
              <input
                type="text"
                required
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Status</span>
              <select
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value })}
                className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
              >
                <option value="confirmed">Confirmed</option>
                <option value="unclear">Unclear</option>
                <option value="missing">Missing</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-slate-700">Kind</span>
              <select
                value={draft.kind}
                onChange={(e) => setDraft({ ...draft, kind: e.target.value })}
                className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
              >
                <option value="requirement">Requirement</option>
                <option value="constraint">Constraint</option>
                <option value="decision">Decision</option>
              </select>
            </label>
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-700">Explanation</span>
              <textarea
                rows={2}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-700">Reason (optional)</span>
              <input
                type="text"
                value={draft.reason}
                onChange={(e) => setDraft({ ...draft, reason: e.target.value })}
                className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-slate-700">Client question (optional)</span>
              <input
                type="text"
                value={draft.questionText}
                onChange={(e) => setDraft({ ...draft, questionText: e.target.value })}
                className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5"
              />
            </label>
            {draft.questionText.trim() && (
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Priority</span>
                <select
                  value={draft.questionPriority}
                  onChange={(e) => setDraft({ ...draft, questionPriority: e.target.value })}
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </label>
            )}
          </div>

          {item.needsReview && (
            <label className="flex items-center gap-2 text-xs text-slate-800">
              <input
                type="checkbox"
                checked={draft.markReviewed}
                onChange={(e) => setDraft({ ...draft, markReviewed: e.target.checked })}
              />
              Mark as reviewed (clears the &ldquo;Needs review&rdquo; flag)
            </label>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="cursor-pointer rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
            >
              Save changes
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="cursor-pointer rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </article>
  );
}

export default function XRayTab({ state, dispatch }) {
  const [adding, setAdding] = useState(false);
  const [newItem, setNewItem] = useState(BLANK_NEW_ITEM);

  if (!state.analysis) {
    return (
      <p className="rounded-lg border border-slate-300 bg-white p-6 text-sm text-slate-600">
        Paste a client request above and click <strong>Analyse request</strong>, or open <strong>View saved sample result</strong> to inspect the X-Ray.
      </p>
    );
  }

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

  return (
    <div className={state.selectedNodeId ? "grid gap-6 lg:grid-cols-[1fr_320px]" : "space-y-6"}>
      <div className="min-w-0 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-300 bg-white p-3.5 text-sm">
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-700">
            <span><strong>{confirmed.length}</strong> Confirmed</span>
            <span><strong>{unclear.length}</strong> Unclear</span>
            <span><strong>{missing.length}</strong> Missing</span>
            {contradictions.length > 0 && (
              <span><strong>{contradictions.length}</strong> Contradictions</span>
            )}
            {exclusions.length > 0 && (
              <span><strong>{exclusions.length}</strong> Exclusions</span>
            )}
            {needsReviewCount > 0 && (
              <span className="font-medium text-amber-900">
                {needsReviewCount} Needs review
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setAdding((open) => !open)}
            className="cursor-pointer rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
          >
            {adding ? "Close form" : "Add item"}
          </button>
        </div>

        {adding && (
          <form
            onSubmit={handleAddItem}
            className="space-y-3 rounded-lg border border-slate-300 bg-white p-4 text-sm shadow-sm"
          >
            <h3 className="font-semibold text-slate-900">Add a requirement, constraint or decision</h3>
            <p className="text-xs text-slate-600">
              Items you add are labelled &ldquo;Added by you&rdquo; and have no client quote.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-slate-700">Title</span>
                <input
                  type="text"
                  required
                  value={newItem.title}
                  onChange={(e) => setNewItem({ ...newItem, title: e.target.value })}
                  placeholder="e.g. Email notifications"
                  className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Status</span>
                <select
                  value={newItem.status}
                  onChange={(e) => setNewItem({ ...newItem, status: e.target.value })}
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
                >
                  <option value="confirmed">Confirmed</option>
                  <option value="unclear">Unclear</option>
                  <option value="missing">Missing</option>
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-700">Kind</span>
                <select
                  value={newItem.kind}
                  onChange={(e) => setNewItem({ ...newItem, kind: e.target.value })}
                  className="mt-1 w-full rounded border border-slate-300 bg-white px-2.5 py-1.5"
                >
                  <option value="requirement">Requirement</option>
                  <option value="constraint">Constraint</option>
                  <option value="decision">Decision</option>
                </select>
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-slate-700">Explanation</span>
                <textarea
                  rows={2}
                  value={newItem.description}
                  onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                  className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-slate-700">Reason (optional)</span>
                <input
                  type="text"
                  value={newItem.reason}
                  onChange={(e) => setNewItem({ ...newItem, reason: e.target.value })}
                  className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-slate-700">Client question (optional)</span>
                <input
                  type="text"
                  value={newItem.questionText}
                  onChange={(e) => setNewItem({ ...newItem, questionText: e.target.value })}
                  className="mt-1 w-full rounded border border-slate-300 px-2.5 py-1.5"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className="cursor-pointer rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
              >
                Save item
              </button>
              <button
                type="button"
                onClick={() => {
                  setNewItem(BLANK_NEW_ITEM);
                  setAdding(false);
                }}
                className="cursor-pointer rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {unclear.length === 0 && missing.length === 0 && contradictions.length === 0 && (
          <p className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-700">
            Nothing unclear found. Check the original message yourself before relying on this.
          </p>
        )}

        {GROUPS.map((group) => {
          const list =
            group.status === "confirmed"
              ? confirmed
              : group.status === "unclear"
              ? unclear
              : missing;
          if (list.length === 0 && !group.emptyText) return null;
          return (
            <section key={group.status} className="space-y-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  {group.title}{" "}
                  <span className="font-normal text-slate-500">({list.length})</span>
                </h3>
                <p className="text-xs text-slate-600">{group.subtitle}</p>
              </div>
              {list.length === 0 ? (
                <p className="rounded border border-dashed border-slate-300 px-4 py-3 text-sm text-slate-500">
                  {group.emptyText}
                </p>
              ) : (
                <div className="space-y-3">
                  {list.map((item) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      isSelected={state.selectedNodeId === item.id}
                      onSelect={() => dispatch({ type: "SELECT_NODE", id: item.id })}
                      dispatch={dispatch}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}

        {contradictions.length > 0 && (
          <section className="space-y-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Contradictions{" "}
                <span className="font-normal text-slate-500">({contradictions.length})</span>
              </h3>
              <p className="text-xs text-slate-600">
                Statements that conflict with each other. Neither side is chosen for you.
              </p>
            </div>
            <div className="space-y-3">
              {contradictions.map((c) => (
                <article
                  key={c.id}
                  className="space-y-2.5 rounded-lg border border-rose-300 bg-white p-4 text-sm"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <TagPill tone="warning">Contradiction</TagPill>
                    <PriorityBadge priority={c.question.priority} />
                  </div>
                  <p className="text-slate-800">{c.explanation}</p>
                  {c.quotes.length > 0 && (
                    <div className="space-y-1.5">
                      {c.quotes.map((quote, idx) => (
                        <blockquote
                          key={idx}
                          className="rounded border-l-2 border-rose-400 bg-rose-50 px-3 py-1.5 text-slate-800 italic"
                        >
                          “{quote}”
                        </blockquote>
                      ))}
                    </div>
                  )}
                  <p className="text-slate-700">
                    <span className="font-medium">Question:</span> {c.question.text}
                  </p>
                  {c.answer && (
                    <div className="rounded border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-emerald-950">
                      <span className="font-medium">Client answer (recorded by you):</span>{" "}
                      {c.answer}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {exclusions.length > 0 && (
          <section className="space-y-3">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                Exclusions{" "}
                <span className="font-normal text-slate-500">({exclusions.length})</span>
              </h3>
              <p className="text-xs text-slate-600">
                Things the client explicitly said they do not want.
              </p>
            </div>
            <div className="space-y-2">
              {exclusions.map((ex, idx) => (
                <article
                  key={idx}
                  className="rounded-lg border border-slate-300 bg-white p-3.5 text-sm"
                >
                  <p className="font-semibold text-slate-900">{ex.title}</p>
                  {ex.quote && (
                    <blockquote className="mt-1.5 rounded border-l-2 border-slate-400 bg-slate-50 px-3 py-1.5 text-slate-700 italic">
                      “{ex.quote}”
                    </blockquote>
                  )}
                </article>
              ))}
            </div>
          </section>
        )}

        {acceptedSimCount > 0 && (
          <p className="rounded-lg border border-violet-300 bg-violet-50 px-4 py-3 text-sm text-violet-950">
            <strong>{acceptedSimCount} simulated items</strong> are added to your draft as{" "}
            <strong>To be confirmed</strong>. They stay separate from Confirmed scope. View or remove them in the Simulator tab.
          </p>
        )}
      </div>

      {state.selectedNodeId && (
        <div className="lg:sticky lg:top-4 lg:self-start">
          <InspectorPanel state={state} dispatch={dispatch} />
        </div>
      )}
    </div>
  );
=======
import ItemCard, { Quote, STATUS } from "../components/ItemCard.jsx";
import ItemForm from "../components/ItemForm.jsx";

const EMPTY = {
  confirmed: "Nothing confirmed yet.",
  unclear: "Nothing unclear found. Check the original message yourself before relying on this.",
  missing: "Nothing missing found. Check the original message yourself before relying on this.",
};

export default function XRayTab({ state, dispatch }) {
  const [adding, setAdding] = useState(false);
  const { analysis } = state;

  if (!analysis) return <p className="text-gray-600">Analyse a request first. The breakdown will appear here.</p>;

  const { items, contradictions, exclusions } = analysis;

  return (
    <div className="space-y-8">
      {adding ? (
        <div className="max-w-xl">
          <ItemForm
            onCancel={() => setAdding(false)}
            onSave={(item) => {
              dispatch({ type: "ADD_ITEM", item });
              setAdding(false);
            }}
          />
        </div>
      ) : (
        <button type="button" className="btn" onClick={() => setAdding(true)}>Add item</button>
      )}

      {Object.entries(STATUS).map(([status, { label, note }]) => {
        const group = items.filter((i) => i.status === status);
        return (
          <Group key={status} title={label} count={group.length} note={note}>
            {group.length === 0 && <li className="text-gray-700">{EMPTY[status]}</li>}
            {group.map((item) => <li key={item.id}><ItemCard item={item} dispatch={dispatch} /></li>)}
          </Group>
        );
      })}

      {contradictions.length > 0 && (
        <Group title="Contradictions" count={contradictions.length} note="These statements cannot both be true.">
          {contradictions.map((c) => (
            <li key={c.id} className="rounded border border-gray-300 p-4">
              <p>{c.explanation}</p>
              {c.quotes.map((quote) => <Quote key={quote} text={quote} />)}
              <p className="mt-2 text-sm"><strong>Ask:</strong> {c.question.text}</p>
              {c.answer && <p className="mt-2 text-sm break-words"><strong>Client's answer:</strong> {c.answer} (recorded by you)</p>}
            </li>
          ))}
        </Group>
      )}

      {exclusions.length > 0 && (
        <Group title="Exclusions" count={exclusions.length} note="The client said they do not want this.">
          {exclusions.map((x) => (
            <li key={x.quote + x.title} className="rounded border border-gray-300 p-4">
              <h3 className="font-semibold">{x.title}</h3>
              <Quote text={x.quote} />
            </li>
          ))}
        </Group>
      )}
    </div>
  );
}

function Group({ title, count, note, children }) {
  return (
    <section>
      <h2 className="text-lg font-semibold">{title} ({count})</h2>
      <p className="text-sm text-gray-600">{note}</p>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{children}</ul>
    </section>
  );
>>>>>>> 9ab504352338fde6aa77b787e14ab6703eb69f32
}
