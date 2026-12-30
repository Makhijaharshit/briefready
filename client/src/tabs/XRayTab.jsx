import { useState } from "react";
import { getOpenQuestions } from "../../../shared/brief.js";
import AnnotatedMessage from "../components/AnnotatedMessage.jsx";
import ItemDetails, { ItemFields } from "../components/ItemDetails.jsx";
import MissingBox from "../components/MissingBox.jsx";
import ScreenHeading from "../components/ScreenHeading.jsx";
import StatusLabel, { notesOf, statusOf } from "../components/StatusLabel.jsx";
import { highlightMessage } from "../highlight.js";

const BLANK_NEW_ITEM = {
  title: "",
  description: "",
  kind: "requirement",
  status: "unclear",
  reason: "",
  questionText: "",
  questionPriority: "medium",
};

export default function XRayTab({ state, dispatch }) {
  const { requestText, analysis, selectedNodeId } = state;
  const { items, contradictions, exclusions } = analysis;

  const entries = [...items, ...contradictions];
  const open = getOpenQuestions(state);
  const firstOpen = () => open.find((q) => entries.includes(q))?.id ?? items[0]?.id;
  // Chosen once, so answering the first question does not jump to the next one.
  const [startId] = useState(firstOpen);

  const picked = entries.find((e) => e.id === selectedNodeId);
  const selected = picked ?? entries.find((e) => e.id === startId) ?? entries.find((e) => e.id === firstOpen());
  const select = (id) => dispatch({ type: "SELECT_NODE", id });

  const count = (status) => items.filter((i) => i.status === status).length;
  const missing = items.filter((i) => i.status === "missing");
  // Everything without a highlight or a dashed box still has to be listed somewhere.
  const { segments } = highlightMessage(requestText, items);
  const placed = new Set(segments.map((s) => s.itemId));
  const others = items.filter((i) => i.status !== "missing" && !placed.has(i.id));
  const hasOthers = others.length + contradictions.length + exclusions.length > 0;
  const acceptedCount = state.simulationAccepted ? state.simulation.items.length : 0;
  const nothingUnclear = count("unclear") + missing.length + contradictions.length === 0;

  return (
    <>
      <ScreenHeading state={state} messageLink={false}>
        {open.length > 0 ? `${open.length} ${open.length === 1 ? "thing" : "things"} to settle before you quote` : "Every question is answered"}
      </ScreenHeading>

      <div className={`grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(340px,400px)] ${picked ? "max-lg:pb-[60vh]" : ""}`}>
        <div className="min-w-0 space-y-8">
          <section aria-labelledby="message-heading" className="sheet space-y-5 p-5 md:px-8 md:pt-7 md:pb-8">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="message-heading" className="section-title mr-auto">What the client said</h2>
              <StatusLabel status="confirmed" count={count("confirmed")} />
              {count("unclear") > 0 && <StatusLabel status="unclear" count={count("unclear")} />}
            </div>
            <AnnotatedMessage message={requestText} items={items} selectedId={selected?.id} onSelect={select} />
          </section>

          {nothingUnclear && <p>Nothing unclear found. Check the original message yourself before relying on this.</p>}

          {missing.length > 0 && (
            <section aria-labelledby="missing-heading" className="space-y-4">
              <div className="flex flex-wrap items-baseline gap-x-3">
                <h2 id="missing-heading" className="section-title text-gap-ink">{missing.length} missing</h2>
                <p className="text-base text-ink-soft">The client never mentioned these, but you need them to quote.</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {missing.map((item) => (
                  <MissingBox key={item.id} item={item} selected={item.id === selected?.id} onSelect={() => select(item.id)} />
                ))}
              </div>
            </section>
          )}

          <section aria-label="Also in this project" className="space-y-4">
            <AddItem dispatch={dispatch} heading={hasOthers && "Also in this project"} />
            {hasOthers && (
              <ul className="divide-y divide-rule border-y border-rule">
                {[...others, ...contradictions].map((entry) => (
                  <OtherRow key={entry.id} entry={entry} selected={entry.id === selected?.id} onSelect={() => select(entry.id)} />
                ))}
                {exclusions.map((exclusion, n) => (
                  <li key={n} className="space-y-1 py-4">
                    <p className="font-semibold break-words">{exclusion.title}</p>
                    <p className="note">Exclusion. The client said they do not want this.</p>
                    <Quote>{exclusion.quote}</Quote>
                  </li>
                ))}
              </ul>
            )}
            {acceptedCount > 0 && (
              <p className="text-base text-ink-soft">
                {acceptedCount} coupon code items are in your draft as “To be confirmed”. You can remove them in the <a href="#simulator" className="underline underline-offset-4">Simulator</a>.
              </p>
            )}
          </section>
        </div>

        {selected && (
          // Below 1024 px this is a panel at the bottom of the screen, open only after a tap.
          <aside
            aria-label="Selected item"
            className={`sheet space-y-5 p-5 md:p-7 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-10 max-lg:max-h-[60vh] max-lg:overflow-y-auto max-lg:rounded-b-none max-lg:shadow-[0_-4px_24px_rgb(20_33_61/0.2)] ${picked ? "" : "max-lg:hidden"}`}
          >
            <ItemDetails key={selected.id} entry={selected} state={state} dispatch={dispatch} onClose={() => select(null)} />
          </aside>
        )}
      </div>
    </>
  );
}

const Quote = ({ children }) => <blockquote className="font-quote text-[18px] break-words">“{children}”</blockquote>;

// Items without a highlight, and contradictions with both quotes.
function OtherRow({ entry, selected, onSelect }) {
  const quotes = entry.quotes ?? (entry.evidence ? [entry.evidence.quote] : []);
  return (
    <li className="space-y-1 py-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <button type="button" aria-pressed={selected} onClick={onSelect} className="btn-quiet text-left text-[17px] font-semibold break-words aria-pressed:decoration-ink aria-pressed:decoration-2">
          {entry.title ?? "The client said two different things"}
        </button>
        <StatusLabel status={statusOf(entry)} />
        <span className="note">{notesOf(entry)}</span>
      </div>
      {quotes.map((quote, n) => <Quote key={n}>{quote}</Quote>)}
      {entry.quotes && <p className="break-words text-ink-soft">{entry.question.text}</p>}
    </li>
  );
}

function AddItem({ heading, dispatch }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(BLANK_NEW_ITEM);

  function close() {
    setDraft(BLANK_NEW_ITEM);
    setAdding(false);
  }

  function save(event) {
    event.preventDefault();
    if (!draft.title.trim()) return;
    const { questionText, questionPriority, ...fields } = draft;
    // The reducer trims the text and fills in the other fields.
    dispatch({
      type: "ADD_ITEM",
      item: { ...fields, question: { text: questionText, priority: questionPriority, reason: draft.reason } },
    });
    close();
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {heading && <h2 className="section-title">{heading}</h2>}
        <button type="button" aria-expanded={adding} onClick={() => (adding ? close() : setAdding(true))} className="btn">
          {adding ? "Close form" : "Add item"}
        </button>
      </div>
      {adding && (
        <form onSubmit={save} className="sheet space-y-4 p-5 md:p-7">
          <ItemFields values={draft} onChange={setDraft} />
          <div className="flex flex-wrap gap-3">
            <button type="submit" className="btn-primary">Save item</button>
            <button type="button" onClick={close} className="btn">Cancel</button>
          </div>
        </form>
      )}
    </>
  );
}
