import { useState } from "react";
import { acceptedItems, getOpenQuestions, questionsToText } from "../../../shared/brief.js";
import CopyButton from "../components/CopyButton.jsx";

const PRIORITY = { high: "High priority", medium: "Medium priority", low: "Low priority" };

export default function QuestionsTab({ state, dispatch }) {
  const { analysis } = state;
  if (!analysis) return <p className="text-gray-600">Analyse a request first. Questions for the client will appear here.</p>;

  const open = getOpenQuestions(state);
  const answered = [...analysis.items, ...acceptedItems(state), ...analysis.contradictions].filter((entry) => entry.answer);
  const setAnswer = (id, answer) => dispatch({ type: "SET_ANSWER", id, answer });

  return (
    <div className="max-w-3xl space-y-8">
      <section>
        <h2 className="text-lg font-semibold">Open questions (<span role="status">{open.length}</span>)</h2>
        {open.length === 0 ? (
          <p className="mt-2 text-gray-700">No open questions. Check the original message yourself before relying on this.</p>
        ) : (
          <>
            <div className="mt-3"><CopyButton label="Copy questions" text={questionsToText(open)} /></div>
            <ol className="mt-4 space-y-3">
              {open.map((entry) => <OpenQuestion key={entry.id} entry={entry} onSave={(answer) => setAnswer(entry.id, answer)} />)}
            </ol>
          </>
        )}
      </section>

      {answered.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">Answered ({answered.length})</h2>
          <ul className="mt-3 space-y-3">
            {answered.map((entry) => (
              <li key={entry.id} className="rounded border border-gray-300 p-4">
                <Topic entry={entry} />
                {entry.question && <p className="break-words">{entry.question.text}</p>}
                <p className="mt-2 break-words"><strong>Client's answer:</strong> {entry.answer} (recorded by you)</p>
                <button
                  type="button"
                  className="btn mt-3"
                  aria-label={`Clear answer: ${topicOf(entry)}`}
                  onClick={() => setAnswer(entry.id, null)}
                >
                  Clear answer
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function OpenQuestion({ entry, onSave }) {
  const [answer, setAnswer] = useState("");
  const { text, priority, reason } = entry.question;

  return (
    <li className="rounded border border-gray-300 p-4">
      <Topic entry={entry}>
        <span className="rounded border border-gray-400 px-2 py-0.5 text-xs">{PRIORITY[priority]}</span>
      </Topic>
      <p className="font-semibold break-words">{text}</p>
      {reason && <p className="mt-1 text-sm text-gray-700"><strong>Why ask:</strong> {reason}</p>}
      <form
        className="mt-3 flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          onSave(answer);
        }}
      >
        <label className="min-w-0 flex-1 basis-52 text-sm">
          Client's answer
          <input aria-label={`Client's answer: ${text}`} value={answer} onChange={(e) => setAnswer(e.target.value)} className="field" />
        </label>
        <button type="submit" disabled={!answer.trim()} className="btn py-2">Save answer</button>
      </form>
    </li>
  );
}

// Contradictions have no title of their own.
const topicOf = (entry) => entry.title ?? "Contradiction";

function Topic({ entry, children }) {
  return (
    <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-gray-700">
      <span className="break-words">{topicOf(entry)}</span>
      {entry.status === "proposed" && <span className="rounded border border-gray-400 px-2 py-0.5 text-xs">To be confirmed</span>}
      {children}
    </div>
  );
}
