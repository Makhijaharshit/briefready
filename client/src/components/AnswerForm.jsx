// The one form for recording a client's answer, used on X-Ray, Questions and Impact.
// What is typed is kept in state.answerDrafts, so changing tab or refreshing does not lose it.
export default function AnswerForm({ entry, state, dispatch, inline = false, onSave }) {
  const { id, answer } = entry;
  const question = entry.question?.text ?? "Client's answer";
  const value = state.answerDrafts[id] ?? answer ?? "";
  const saved = Boolean(answer) && value.trim() === answer;

  function submit(event) {
    event.preventDefault();
    if (!value.trim() || saved) return;
    onSave?.();
    dispatch({ type: "SET_ANSWER", id, answer: value });
  }

  return (
    <form onSubmit={submit} className={inline ? "flex items-start gap-2" : "flex flex-col gap-3"}>
      {!inline && <label htmlFor={`answer-${id}`} className="section-title break-words">{question}</label>}
      <input
        id={`answer-${id}`}
        aria-label={inline ? `Client's answer: ${question}` : undefined}
        value={value}
        onChange={(e) => dispatch({ type: "DRAFT_ANSWER", id, text: e.target.value })}
        placeholder={inline ? "Client's answer" : "Type the client's answer"}
        autoComplete="off"
        className="field"
      />
      <button type="submit" disabled={!value.trim() || saved} className={`${inline ? "btn" : "btn-primary"} shrink-0`}>
        {saved ? "Answer saved" : "Save answer"}
      </button>
      {answer && (
        <p className="note flex flex-wrap items-center justify-between gap-x-4">
          Recorded by you.
          <button type="button" onClick={() => dispatch({ type: "SET_ANSWER", id, answer: null })} className="btn-quiet">Clear answer</button>
        </p>
      )}
    </form>
  );
}
