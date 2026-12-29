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

  const text = state.requestText ?? "";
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
    const previousText = state.isSample ? "" : state.requestText;
    setError(null);
    dispatch({ type: "RESET" });
    if (previousText) {
      dispatch({ type: "SET_TEXT", text: previousText });
    }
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
              <h2 className="break-words text-lg font-semibold text-slate-900">
                {state.analysis.project.title}
              </h2>
              <p className="mt-0.5 break-words text-sm text-slate-600">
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
                Original client message ({trimmedLength.toLocaleString("en")} characters)
              </p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800">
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
              {trimmedLength.toLocaleString("en")} / {MAX_CHARS.toLocaleString("en")} characters
            </span>
          </div>

          <textarea
            id="client-request-input"
            value={text}
            onChange={(e) => {
              setError(null);
              dispatch({ type: "SET_TEXT", text: e.target.value });
            }}
            disabled={loading}
            rows={5}
            aria-describedby="request-privacy"
            placeholder="Paste the client's message here (English, Hindi or Hinglish)…"
            className="mt-2 w-full rounded-md border border-slate-300 bg-white p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 disabled:bg-slate-100"
          />

          <p id="request-privacy" className="mt-2 text-xs leading-relaxed text-slate-600">
            Your text is sent to an external AI service, which may keep it or use it to improve its products. Remove names, contact details and confidential information. BriefReady does not store it on our server.
          </p>

          {(tooShort || tooLong) && (
            <p className="mt-2 text-xs font-medium text-rose-700">
              {tooShort
                ? `Enter at least ${MIN_CHARS} characters (currently ${trimmedLength}).`
                : `Keep the request under ${MAX_CHARS.toLocaleString("en")} characters.`}
            </p>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="submit"
              disabled={cannotSubmit}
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
              <p className="mt-0.5 break-words text-rose-900">{error.message}</p>
              <p className="mt-1 text-xs text-rose-800">
                Your text is still in the box above. Error code: {error.code}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={loading || trimmedLength < MIN_CHARS || tooLong}
                  onClick={() => requestAction("analyze")}
                  className="cursor-pointer rounded bg-rose-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Try again
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => requestAction("sample")}
                  className="cursor-pointer rounded border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-950 hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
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
