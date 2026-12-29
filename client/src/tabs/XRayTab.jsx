import { useState } from "react";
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
}
