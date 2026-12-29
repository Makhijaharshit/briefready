import { useState } from "react";
import { analyzeRequest } from "../api.js";
import sample from "../sample.json";

const MIN = 20;
const MAX = 4000;

export default function InputScreen({ state, dispatch }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (state.analysis) return <RequestPanel state={state} dispatch={dispatch} />;

  const text = state.requestText.trim();
  const tooShort = text.length < MIN;
  const tooLong = text.length > MAX;

  async function analyse(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const analysis = await analyzeRequest(text);
      dispatch({ type: "LOAD_ANALYSIS", requestText: text, analysis, isSample: false });
    } catch (e) {
      setError(e.message); // the text stays in state, so nothing typed is lost
    }
    setLoading(false);
  }

  return (
    <form onSubmit={analyse} className="mt-4 max-w-3xl">
      <label htmlFor="request" className="font-semibold">Paste the client's message</label>
      <textarea
        id="request"
        rows={7}
        value={state.requestText}
        readOnly={loading}
        aria-describedby="request-count request-privacy"
        onChange={(e) => {
          setError("");
          dispatch({ type: "SET_TEXT", text: e.target.value });
        }}
        className="field"
      />
      <p id="request-count" className="mt-1 text-sm text-gray-600">
        {text.length.toLocaleString("en")} / {MAX.toLocaleString("en")} characters
        {text && tooShort && `. Write at least ${MIN}.`}
        {tooLong && ". Please shorten the message."}
      </p>
      <p id="request-privacy" className="mt-2 text-sm text-gray-600">
        Your text is sent to an external AI service, which may keep it or use it to improve its products. Remove names,
        contact details and confidential information. BriefReady does not store it on our server.
      </p>

      {error && <p role="alert" className="mt-3 rounded border border-red-700 bg-red-50 p-3 text-red-900">Error: {error}</p>}

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={loading || tooShort || tooLong} className="btn-primary">
          {error ? "Try again" : "Analyse request"}
        </button>
        <button
          type="button"
          disabled={loading}
          className="btn"
          onClick={() => dispatch({ type: "LOAD_ANALYSIS", ...sample, isSample: true })}
        >
          View saved sample result
        </button>
        <p role="status" className="text-sm text-gray-700">{loading && "Reading the request…"}</p>
      </div>
    </form>
  );
}

// Shown once there is an analysis: the original message, which can no longer be changed.
function RequestPanel({ state, dispatch }) {
  function startAgain() {
    if (!window.confirm("Start a new request? This analysis, your answers and your edits will be removed.")) return;
    dispatch({ type: "RESET" });
    // Keep the client's own message so it can be corrected, but not the sample's.
    if (!state.isSample) dispatch({ type: "SET_TEXT", text: state.requestText });
  }

  return (
    <div className="mt-4">
      {state.isSample && (
        <p className="mb-3 rounded border border-amber-700 bg-amber-50 p-3 text-amber-950">
          <strong>Saved sample result.</strong> This is not a live analysis.
        </p>
      )}
      <div className="flex flex-wrap items-start gap-3">
        <details className="min-w-0 flex-1 basis-60">
          <summary className="cursor-pointer font-semibold">Original request</summary>
          <p className="mt-2 max-w-3xl whitespace-pre-wrap break-words border-l-4 border-gray-300 pl-3">{state.requestText}</p>
        </details>
        <button type="button" className="btn" onClick={startAgain}>New request</button>
      </div>
    </div>
  );
}
