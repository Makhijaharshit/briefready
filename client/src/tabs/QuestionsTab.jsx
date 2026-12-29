import { acceptedItems, getOpenQuestions, questionsToText } from "../../../shared/brief.js";
import { PriorityBadge, StatusBadge } from "../components/Badges.jsx";
import CopyButton from "../components/CopyButton.jsx";

export default function QuestionsTab({ state, dispatch }) {
  const { analysis } = state;
  const open = getOpenQuestions(state);
  const answered = [...analysis.items, ...acceptedItems(state), ...analysis.contradictions].filter((entry) => entry.answer);
  const setAnswer = (id, answer) => dispatch({ type: "SET_ANSWER", id, answer });

  return (
    <div className="space-y-8">
      <section>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Open questions (<span role="status">{open.length}</span>)</h2>
          {open.length > 0 && <CopyButton label="Copy questions" text={questionsToText(open)} />}
        </div>
        {open.length === 0 ? (
          <p className="mt-2 text-sm text-slate-700">No open questions. Check the original message yourself before relying on this.</p>
        ) : (
          <ol className="panel mt-3 divide-y divide-slate-200">
            {open.map((entry) => (
              <OpenQuestion
                key={entry.id}
                entry={entry}
                answer={state.answerDrafts[entry.id] ?? ""}
                onType={(text) => dispatch({ type: "DRAFT_ANSWER", id: entry.id, text })}
                onSave={(answer) => setAnswer(entry.id, answer)}
              />
            ))}
          </ol>
        )}
      </section>

      {answered.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold">Answered ({answered.length})</h2>
          <ul className="panel mt-3 divide-y divide-slate-200">
            {answered.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
                <div className="min-w-0 flex-1 basis-72">
                  <Topic entry={entry} />
                  {entry.question && <p className="break-words">{entry.question.text}</p>}
                  <p className="mt-1 text-sm break-words text-teal-900"><strong>Client's answer:</strong> {entry.answer} (recorded by you)</p>
                </div>
                <button type="button" className="btn" aria-label={`Clear answer: ${topicOf(entry)}`} onClick={() => setAnswer(entry.id, null)}>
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

function OpenQuestion({ entry, answer, onType, onSave }) {
  const { text, priority, reason } = entry.question;

  return (
    <li className="grid gap-x-8 gap-y-3 p-4 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <div>
        <Topic entry={entry}><PriorityBadge priority={priority} /></Topic>
        <p className="font-semibold break-words">{text}</p>
        {reason && <p className="mt-1 text-sm leading-6 break-words text-slate-700"><span className="font-medium text-slate-900">Why ask:</span> {reason}</p>}
      </div>
      <form
        className="flex items-end gap-2 self-start"
        onSubmit={(event) => {
          event.preventDefault();
          onSave(answer);
        }}
      >
        <label className="min-w-0 flex-1 text-sm font-medium">
          Client's answer
          <input aria-label={`Client's answer: ${text}`} value={answer} onChange={(e) => onType(e.target.value)} className="field" />
        </label>
        <button type="submit" disabled={!answer.trim()} className="btn">Save answer</button>
      </form>
    </li>
  );
}

// Contradictions have no title of their own.
const topicOf = (entry) => entry.title ?? "Contradiction";

function Topic({ entry, children }) {
  return (
    <div className="mb-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
      <span className="break-words">{topicOf(entry)}</span>
      {entry.status === "proposed" && <StatusBadge status="proposed" />}
      {children}
    </div>
  );
}
