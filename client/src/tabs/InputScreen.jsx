import { useState } from "react";
import { analyzeRequest } from "../api.js";
import sample from "../sample.json";
import { hasUserEdits } from "../state.js";

const MIN_CHARS = 20;
const MAX_CHARS = 4000;

export default function InputScreen({ state, dispatch }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null); // { code, message }
  const [editorOpen, setEditorOpen] = useState(!state.analysis);
  const [originalOpen, setOriginalOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState(null); // "analyze" | "sample" | "reset"

  // The box has its own text, so typing a new request never changes the analysed message.
  const [text, setText] = useState(state.isSample ? "" : state.requestText);
  const trimmedLength = text.trim().length;
  const tooShort = trimmedLength > 0 && trimmedLength < MIN_CHARS;
  const tooLong = trimmedLength > MAX_CHARS;
  const cannotSubmit = loading || trimmedLength < MIN_CHARS || tooLong;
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
    if (text) dispatch({ type: "SET_TEXT", text });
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
    if (cannotSubmit) return;
    requestAction("analyze");
  }

  return (
    <section aria-label="Client request" className="mt-5 space-y-3">
      {state.isSample && (
        <div role="status" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-lg bg-amber-100 px-4 py-2 text-sm text-amber-950">
          <p>
            <strong className="font-semibold">Saved sample result.</strong> Not a live AI call.
          </p>
          <button type="button" onClick={() => setEditorOpen(true)} className="min-h-9 cursor-pointer font-medium underline hover:no-underline">
            Paste your own request
          </button>
        </div>
      )}

      {state.analysis && (
        <div>
          <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
            <div className="min-w-0 flex-1 basis-80">
              <h2 className="text-2xl font-semibold break-words">{state.analysis.project.title}</h2>
              <p className="mt-1 max-w-3xl text-sm leading-6 break-words text-slate-700">{state.analysis.project.summary}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-expanded={originalOpen} onClick={() => setOriginalOpen((open) => !open)} className="btn">
                {originalOpen ? "Hide original request" : "Show original request"}
              </button>
              <button type="button" aria-expanded={editorOpen} onClick={() => setEditorOpen((open) => !open)} className="btn">
                {editorOpen ? "Hide input" : "New request"}
              </button>
              <button type="button" onClick={() => requestAction("reset")} className="btn-quiet">Clear</button>
            </div>
          </div>

          {originalOpen && (
            <div className="panel mt-3 p-4">
              <p className="text-sm text-slate-600">
                Original client message ({state.requestText.length.toLocaleString("en")} characters)
              </p>
              <p className="quote mt-1 max-w-3xl leading-7 whitespace-pre-wrap">{state.requestText}</p>
            </div>
          )}
        </div>
      )}

      {pendingAction && (
        <div role="alertdialog" aria-labelledby="replace-confirm-title" className="rounded-lg border border-amber-400 bg-amber-50 p-4 text-sm text-amber-950">
          <p id="replace-confirm-title" className="font-semibold">
            {pendingAction === "reset" ? "Clear your current workspace?" : "Replace your current analysis and edits?"}
          </p>
          <p className="mt-1">Your edits, answers, ticks and added items will be lost.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={confirmPendingAction} className="btn-primary bg-rose-700 hover:bg-rose-800">
              {pendingAction === "reset" ? "Yes, clear everything" : "Yes, replace"}
            </button>
            <button type="button" onClick={() => setPendingAction(null)} className="btn">Keep my work</button>
          </div>
        </div>
      )}

      {showEditor && (
        <form onSubmit={handleSubmit} className="panel p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label htmlFor="client-request-input" className="text-sm font-semibold">Client request</label>
            <span className={`text-sm tabular-nums ${tooLong || tooShort ? "font-medium text-rose-700" : "text-slate-600"}`}>
              {trimmedLength.toLocaleString("en")} / {MAX_CHARS.toLocaleString("en")} characters
            </span>
          </div>

          <textarea
            id="client-request-input"
            value={text}
            onChange={(e) => {
              setError(null);
              setText(e.target.value);
              // Before the first analysis, save the text so a refresh keeps it.
              if (!state.analysis) dispatch({ type: "SET_TEXT", text: e.target.value });
            }}
            disabled={loading}
            rows={6}
            aria-describedby="request-privacy"
            placeholder="English, Hindi or Hinglish"
            className="field quote mt-2 p-3 leading-7 sm:text-base"
          />

          {(tooShort || tooLong) && (
            <p className="mt-2 text-sm font-medium text-rose-700">
              {tooShort
                ? `Enter at least ${MIN_CHARS} characters (currently ${trimmedLength}).`
                : `Keep the request under ${MAX_CHARS.toLocaleString("en")} characters.`}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button type="submit" disabled={cannotSubmit} className="btn-primary px-4">
              {loading ? "Reading the request…" : "Analyse request"}
            </button>
            <button type="button" disabled={loading} onClick={() => requestAction("sample")} className="btn">
              View saved sample result
            </button>
            <span role="status" className="sr-only">{loading && "Reading the request…"}</span>
          </div>

          <p id="request-privacy" className="mt-4 max-w-3xl text-sm leading-6 text-slate-600">
            Your text is sent to an external AI service, which may keep it or use it to improve its products. Remove names, contact details and confidential information. BriefReady does not store it on our server.
          </p>

          {error && (
            <div role="alert" className="mt-4 rounded-md border border-rose-300 bg-rose-50 p-3 text-sm text-rose-950">
              <p className="font-semibold">Could not analyse the request</p>
              <p className="mt-0.5 break-words">{error.message} Your text is still in the box above.</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={loading || trimmedLength < MIN_CHARS || tooLong} onClick={() => requestAction("analyze")} className="btn">
                  Try again
                </button>
                <button type="button" disabled={loading} onClick={() => requestAction("sample")} className="btn">
                  View saved sample result
                </button>
              </div>
            </div>
          )}
        </form>
      )}
    </section>
  );
}
