import { acceptedItems, getOpenQuestions, questionsToText } from "../../../shared/brief.js";
import AnswerForm from "../components/AnswerForm.jsx";
import CopyButton from "../components/CopyButton.jsx";
import ScreenHeading from "../components/ScreenHeading.jsx";
import StatusLabel from "../components/StatusLabel.jsx";

const PRIORITIES = [["high", "High priority"], ["medium", "Medium priority"], ["low", "Low priority"]];

// Contradictions have no title of their own.
const topicOf = (entry) => entry.title ?? "Contradiction";

export default function QuestionsTab({ state, dispatch }) {
  const { items, deliverables, contradictions, edges } = state.analysis;
  const open = getOpenQuestions(state);
  const answered = [...items, ...acceptedItems(state), ...contradictions].filter((entry) => entry.answer);

  // Open questions are unresolved, so every "blocks" link from them is active.
  const blockedBy = (id) =>
    edges
      .filter((e) => e.source === id && e.relationship === "blocks")
      .map((e) => [...items, ...deliverables].find((n) => n.id === e.target)?.title)
      .filter(Boolean)
      .join(" and ");

  // The saved row is about to leave the list, so move to the next question first.
  function focusNext(entry) {
    const at = open.indexOf(entry);
    const next = open[at + 1] ?? open[at - 1];
    document.getElementById(next ? `answer-${next.id}` : "screen-heading").focus();
  }

  return (
    <>
      <ScreenHeading state={state}>
        {open.length > 0 ? `${open.length} ${open.length === 1 ? "question" : "questions"} to send the client` : "No open questions"}
      </ScreenHeading>

      <div className="sheet flex flex-wrap items-center justify-between gap-4 p-5 md:p-6">
        <div className="space-y-1">
          <p className="eyebrow">Client follow-up</p>
          <p className="text-ink-soft">{open.length > 0 ? "Copy the questions or record answers as they arrive." : "Check the original message yourself before relying on this."}</p>
        </div>
        {open.length > 0 && <CopyButton label="Copy questions" text={questionsToText(open)} />}
      </div>

      {PRIORITIES.map(([priority, title]) => {
        const group = open.filter((entry) => entry.question.priority === priority);
        return group.length > 0 && (
          <section key={priority} aria-labelledby={`${priority}-heading`} className="sheet p-5 md:px-7 md:py-6">
            <div className="flex items-center justify-between gap-3 border-b border-rule pb-3">
              <h2 id={`${priority}-heading`} className="section-title">{title}</h2>
              <span className="sample-pill">{group.length} open</span>
            </div>
            <ol start={open.indexOf(group[0]) + 1} className="divide-y divide-rule">
              {group.map((entry) => (
                <li key={entry.id} className="grid gap-x-8 gap-y-4 py-5 lg:grid-cols-[minmax(0,1fr)_440px]">
                  <div className="flex gap-4">
                    <span aria-hidden="true" className="w-5 shrink-0 text-right text-ink-mute tabular-nums">{open.indexOf(entry) + 1}</span>
                    <div className="min-w-0 space-y-1">
                      <p className="font-semibold break-words">{entry.question.text}</p>
                      {blockedBy(entry.id) && <p className="text-base font-medium text-blocked-ink">Blocks {blockedBy(entry.id)} until answered</p>}
                      <p className="note break-words">{topicOf(entry)}. {entry.question.reason}</p>
                      {entry.status === "proposed" && <StatusLabel status="proposed" />}
                    </div>
                  </div>
                  <div className="max-lg:pl-9 max-sm:pl-0">
                    <AnswerForm inline entry={entry} state={state} dispatch={dispatch} onSave={() => focusNext(entry)} />
                  </div>
                </li>
              ))}
            </ol>
          </section>
        );
      })}

      {answered.length > 0 && (
        <section aria-labelledby="answered-heading" className="sheet p-5 md:px-7 md:py-6">
          <h2 id="answered-heading" className="section-title border-b border-rule pb-3">Answered ({answered.length})</h2>
          <ul className="divide-y divide-rule">
            {answered.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-start justify-between gap-x-8 gap-y-2 py-5">
                <div className="min-w-0 flex-1 basis-72 space-y-1">
                  <p className="break-words text-ink-soft">{entry.question?.text ?? topicOf(entry)}</p>
                  <p className="font-semibold break-words">{entry.answer}</p>
                  <p className="note">{topicOf(entry)}. Recorded by you.</p>
                </div>
                <button type="button" className="btn" aria-label={`Clear answer: ${topicOf(entry)}`} onClick={() => dispatch({ type: "SET_ANSWER", id: entry.id, answer: null })}>
                  Clear answer
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
