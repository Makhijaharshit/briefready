import { useState } from "react";
import ItemForm from "./ItemForm.jsx";

export const STATUS = {
  confirmed: { label: "Confirmed", colour: "border-green-800 bg-green-50 text-green-900", note: "The client said this. It does not mean the client approved it." },
  unclear: { label: "Unclear", colour: "border-amber-800 bg-amber-50 text-amber-950", note: "The client said this, but it could mean different things." },
  missing: { label: "Missing", colour: "border-red-800 bg-red-50 text-red-900", note: "The client did not mention this, and it affects the project." },
};
const ORIGIN = { ai: "AI", rule: "Rule", user: "Added by you" };

export default function ItemCard({ item, dispatch }) {
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <ItemForm
        item={item}
        onCancel={() => setEditing(false)}
        onSave={(changes) => {
          if (Object.keys(changes).length) dispatch({ type: "EDIT_ITEM", id: item.id, changes });
          setEditing(false);
        }}
      />
    );
  }

  const status = STATUS[item.status];
  const confirmed = item.status === "confirmed";

  function remove() {
    if (window.confirm(`Delete "${item.title}"? This cannot be undone.`)) dispatch({ type: "DELETE_ITEM", id: item.id });
  }

  return (
    <article className="flex h-full flex-col rounded border border-gray-300 p-4">
      <div className="flex flex-wrap gap-2 text-xs">
        <span title={status.note} className={`rounded border px-2 py-0.5 font-semibold ${status.colour}`}>{status.label}</span>
        <Label>{ORIGIN[item.origin]}</Label>
        {item.edited && <Label>Edited</Label>}
        {item.needsReview && <Label>Needs review</Label>}
      </div>
      <h3 className="mt-2 font-semibold break-words">{item.title}</h3>
      {item.description && <p className="mt-1 break-words">{item.description}</p>}
      {item.evidence && <Quote text={item.evidence.quote} />}
      {confirmed && !item.evidence && <p className="mt-2 text-sm text-gray-700">Confirmed by you, no client quote</p>}
      {!confirmed && item.reason && <p className="mt-2 text-sm text-gray-700"><strong>Why:</strong> {item.reason}</p>}
      {item.answer && (
        <p className="mt-2 text-sm break-words"><strong>Client's answer:</strong> {item.answer} (recorded by you)</p>
      )}
      <div className="mt-auto flex gap-2 pt-3">
        <button type="button" className="btn" aria-label={`Edit ${item.title}`} onClick={() => setEditing(true)}>Edit</button>
        <button type="button" className="btn" aria-label={`Delete ${item.title}`} onClick={remove}>Delete</button>
      </div>
    </article>
  );
}

function Label({ children }) {
  return <span className="rounded border border-gray-400 px-2 py-0.5">{children}</span>;
}

// Only for quotes that verifyQuote returned.
export function Quote({ text }) {
  return <blockquote className="mt-2 border-l-4 border-gray-300 pl-3 break-words italic">“{text}”</blockquote>;
}
