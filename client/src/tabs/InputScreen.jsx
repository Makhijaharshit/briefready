import { useState } from "react";
import { analyzeRequest } from "../api.js";
import sample from "../sample.json";
<<<<<<< HEAD
import { hasUserEdits } from "../state.js";

const MIN_CHARS = 20;
const MAX_CHARS = 4000;

export default function InputScreen({ state, dispatch }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null); // { code, message }
  const [editorOpen, setEditorOpen] = useState(!state.analysis);
  const [originalOpen, setOriginalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null); // "analyze" | "sample" | "reset"

  const text = state.requestText ?? "";
  const trimmedLength = text.trim().length;
  const tooShort = trimmedLength > 0 && trimmedLength < MIN_CHARS;
  const tooLong = trimmedLength > MAX_CHARS;
  const showEditor = !state.analysis || editorOpen;

  async function runAnalyze() {
    const trimmed = text.trim();
    if (trimmed.length < MIN_CHARS || trimmed.length > MAX_CHARS) {
      setError({
        code: "INVALID_INPUT",
        message: "Please enter a request between 20 and 4,000 characters.",
      });
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const analysis = await analyzeRequest(trimmed);
      dispatch({
        type: "LOAD_ANALYSIS",
        requestText: trimmed,
        analysis,
        isSample: false,
      });
      setEditorOpen(false);
      setOriginalOpen(false);
    } catch (err) {
      setError({
        code: err.code ?? "AI_UNAVAILABLE",
        message: err.message || "Could not analyse this request. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  function loadSample() {
    setError(null);
    dispatch({
      type: "LOAD_ANALYSIS",
      requestText: sample.requestText,
      analysis: sample.analysis,
      isSample: true,
    });
    setEditorOpen(false);
    setOriginalOpen(false);
  }

  function resetAll() {
    setError(null);
    dispatch({ type: "RESET" });
    setEditorOpen(true);
    setOriginalOpen(false);
  }

  function requestAction(kind) {
    if (hasUserEdits(state)) {
      setPendingAction(kind);
      return;
    }
    if (kind === "analyze") runAnalyze();
    if (kind === "sample") loadSample();
    if (kind === "reset") resetAll();
  }

  function confirmPendingAction() {
    const kind = pendingAction;
    setPendingAction(null);
    if (kind === "analyze") runAnalyze();
    if (kind === "sample") loadSample();
    if (kind === "reset") resetAll();
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;
    requestAction("analyze");
  }

  return (
    <section aria-label="Client request" className="mt-4 space-y-3">
      {state.isSample && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-400 bg-amber-50 px-4 py-2.5 text-sm text-amber-950"
        >
          <p>
            <strong className="font-semibold">Saved sample result.</strong>{" "}
            This is a saved example, not a live AI call.
          </p>
          <button
            type="button"
            onClick={() => setEditorOpen(true)}
            className="cursor-pointer font-medium underline hover:no-underline"
          >
            Paste your own request
          </button>
        </div>
      )}

      {state.analysis && (
        <div className="rounded-lg border border-slate-300 bg-white p-3 sm:p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {state.analysis.project.typeLabel}
              </p>
              <h2 className="text-lg font-semibold text-slate-900">
                {state.analysis.project.title}
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                {state.analysis.project.summary}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                aria-expanded={originalOpen}
                onClick={() => setOriginalOpen((open) => !open)}
                className="cursor-pointer rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                {originalOpen ? "Hide original request" : "Show original request"}
              </button>
              <button
                type="button"
                aria-expanded={editorOpen}
                onClick={() => setEditorOpen((open) => !open)}
                className="cursor-pointer rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                {editorOpen ? "Hide input" : "New request"}
              </button>
              <button
                type="button"
                onClick={() => requestAction("reset")}
                className="cursor-pointer rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              >
                Clear
              </button>
            </div>
          </div>

          {originalOpen && (
            <div className="mt-3 rounded border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-medium text-slate-500">
                Original client message ({trimmedLength.toLocaleString()} characters)
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                {state.requestText}
              </p>
            </div>
          )}
        </div>
      )}

      {pendingAction && (
        <div
          role="alertdialog"
          aria-labelledby="replace-confirm-title"
          className="rounded-lg border border-amber-400 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <p id="replace-confirm-title" className="font-semibold">
            {pendingAction === "reset"
              ? "Clear your current workspace?"
              : "Replace your current analysis and edits?"}
          </p>
          <p className="mt-1 text-amber-900">
            You have edited items, recorded answers, checked deliverables, accepted a simulation, or edited the brief. Continuing will discard those changes.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={confirmPendingAction}
              className="cursor-pointer rounded bg-amber-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-800"
            >
              {pendingAction === "reset" ? "Yes, clear everything" : "Yes, replace"}
            </button>
            <button
              type="button"
              onClick={() => setPendingAction(null)}
              className="cursor-pointer rounded border border-amber-400 bg-white px-3 py-1.5 text-sm font-medium text-amber-950 hover:bg-amber-100"
            >
              Keep my work
            </button>
          </div>
        </div>
      )}

      {showEditor && (
        <form
          onSubmit={handleSubmit}
          className="rounded-lg border border-slate-300 bg-white p-4 shadow-sm"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label
              htmlFor="client-request-input"
              className="text-sm font-semibold text-slate-900"
            >
              Client request
            </label>
            <span
              className={`text-xs tabular-nums ${
                tooLong || tooShort ? "font-medium text-rose-700" : "text-slate-500"
              }`}
            >
              {trimmedLength.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
            </span>
          </div>

          <textarea
            id="client-request-input"
            value={text}
            onChange={(e) => dispatch({ type: "SET_TEXT", text: e.target.value })}
            disabled={loading}
            rows={5}
            placeholder="Paste the client's message here (English, Hindi or Hinglish)…"
            className="mt-2 w-full rounded-md border border-slate-300 bg-white p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 disabled:bg-slate-100"
          />

          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            Your text is sent to an external AI service, which may keep it or use it to improve its products. Remove names, contact details and confidential information. BriefReady does not store it on our server.
          </p>

          {(tooShort || tooLong) && (
            <p className="mt-2 text-xs font-medium text-rose-700">
              {tooShort
                ? `Enter at least ${MIN_CHARS} characters (currently ${trimmedLength}).`
                : `Keep the request under ${MAX_CHARS.toLocaleString()} characters.`}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={loading || tooLong}
              className="cursor-pointer rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Reading the request…" : "Analyse request"}
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={() => requestAction("sample")}
              className="cursor-pointer rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              View saved sample result
            </button>

            {loading && (
              <span role="status" className="text-sm text-slate-600">
                Reading the request…
              </span>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-md border border-rose-300 bg-rose-50 p-3 text-sm text-rose-950"
            >
              <p className="font-semibold">Could not analyse request</p>
              <p className="mt-0.5 text-rose-900">{error.message}</p>
              <p className="mt-1 text-xs text-rose-800">
                Your text is still in the box above. Error code: {error.code}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={runAnalyze}
                  className="cursor-pointer rounded bg-rose-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-800"
                >
                  Try again
                </button>
                <button
                  type="button"
                  onClick={() => requestAction("sample")}
                  className="cursor-pointer rounded border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-950 hover:bg-rose-100"
                >
                  View saved sample result
                </button>
              </div>
            </div>
          )}
        </form>
      )}
    </section>
=======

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
>>>>>>> 9ab504352338fde6aa77b787e14ab6703eb69f32
  );
}
