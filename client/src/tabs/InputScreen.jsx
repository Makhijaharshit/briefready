import { useEffect, useRef, useState } from "react";
import { looksLikeProject } from "../../../shared/looksLikeProject.js";
import { analyzeRequest } from "../api.js";
import { WaitingSteps } from "../components/AnalysisSteps.jsx";
import AnnotatedMessage from "../components/AnnotatedMessage.jsx";
import Brand from "../components/Brand.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
import Dialog from "../components/Dialog.jsx";
import MessageBox, { MAX_CHARS, MIN_CHARS } from "../components/MessageBox.jsx";
import StatusLabel from "../components/StatusLabel.jsx";
import sample from "../sample.json";
import { hasUserEdits } from "../state.js";

const EXAMPLE = {
  message: "Customers should be able to pay online. Add discounts and an admin panel. We need it in 15 days.",
  items: [
    { id: "pay", status: "confirmed", evidence: { quote: "pay online" } },
    { id: "discounts", status: "unclear", evidence: { quote: "Add discounts" } },
    { id: "deadline", status: "confirmed", evidence: { quote: "in 15 days" } },
  ],
  notes: [
    ["confirmed", "They want online payment."],
    ["unclear", "Coupon codes, sale prices or automatic discounts?"],
    ["missing", "Nobody chose a payment gateway, and checkout can't be finished without one."],
  ],
};

export default function InputScreen({ state, dispatch }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null); // { code, message } of the last failure, shown in a popup
  const [doubtful, setDoubtful] = useState(false); // asks before spending an AI call on a non-project
  const [tried, setTried] = useState(false);
  const [pendingAction, setPendingAction] = useState(null); // runs once the user agrees to lose their edits
  // The box has its own text, so typing a new message never changes the analysed one.
  const [text, setText] = useState(state.analysis ? "" : state.requestText);

  // Leaving this screen while waiting must not replace the open project later.
  const onScreen = useRef(true);
  useEffect(() => {
    onScreen.current = true;
    return () => { onScreen.current = false; };
  }, []);

  function load(requestText, analysis, isSample) {
    dispatch({ type: "LOAD_ANALYSIS", requestText, analysis, isSample });
    location.hash = "x-ray";
  }

  async function analyse() {
    const message = text.trim();
    setLoading(true);
    setError(null);
    try {
      const analysis = await analyzeRequest(message);
      if (onScreen.current) load(message, analysis, false);
    } catch (err) {
      setError({ code: err.code, message: err.message || "Something went wrong." });
    } finally {
      setLoading(false);
    }
  }

  const askFirst = (action) => (hasUserEdits(state) ? setPendingAction(() => action) : action());
  const viewSample = () => askFirst(() => load(sample.requestText, sample.analysis, true));

  function submit(event) {
    event.preventDefault();
    if (loading) return;
    const { length } = text.trim();
    setTried(true);
    if (length < MIN_CHARS || length > MAX_CHARS) document.getElementById("message").focus();
    else if (!looksLikeProject(text)) setDoubtful(true);
    else askFirst(analyse);
  }

  function editMessage() {
    setError(null);
    setDoubtful(false);
    // Wait for the popup to close: the box cannot take focus while it is open.
    setTimeout(() => document.getElementById("message")?.focus());
  }

  // The most useful next step depends on what went wrong.
  function errorActions(code) {
    const edit = { label: "Edit message", onClick: editMessage };
    const close = { label: "Close", onClick: editMessage };
    const retry = { label: "Try again", onClick: () => { setError(null); askFirst(analyse); } };
    const saved = { label: "View saved sample result", onClick: () => { setError(null); viewSample(); } };
    const main = (action) => ({ ...action, primary: true });
    if (code === "NOT_A_PROJECT" || code === "INVALID_INPUT") return [main(edit), saved];
    if (code === "RATE_LIMITED") return [main(close), saved];
    if (code === "AI_UNAVAILABLE") return [main(saved), retry, close];
    return [main(retry), saved, close];
  }

  function type(value) {
    setError(null);
    setText(value);
    // Before the first analysis, save the text so a refresh keeps it.
    if (!state.analysis) dispatch({ type: "SET_TEXT", text: value });
  }

  return (
    <>
      <header className="border-b border-rule bg-paper/80">
        <div className="page flex min-h-18 flex-wrap items-center justify-between gap-x-6">
          <Brand />
          <div className="flex flex-wrap gap-x-6">
            {state.analysis && !loading && <a href="#x-ray" className="btn-quiet">Back to your result</a>}
            <button type="button" disabled={loading} onClick={viewSample} className="btn-quiet">See a sample result</button>
          </div>
        </div>
      </header>

      <main className="page space-y-8 pt-10 pb-16 md:space-y-12 md:pt-16">
        <div className="space-y-4">
          <p className="eyebrow">Client scope workspace</p>
          <h1 className="hero-title">Project briefs from messy client messages.</h1>
          <p className="max-w-[680px] text-[19px] leading-relaxed text-ink-soft md:text-[21px]">
            Paste the message before you quote. BriefReady marks what the client said, what is vague and what is missing, then gives you the questions to send back.
          </p>
          <div className="flex flex-wrap gap-2 pt-1" aria-label="Workflow">
            {["Analyse", "Review", "Answer", "Copy brief"].map((step, index) => (
              <span key={step} className="step-chip"><span className="font-bold text-accent" aria-hidden="true">0{index + 1}</span>{step}</span>
            ))}
          </div>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <form onSubmit={submit} className="sheet min-w-0 space-y-4 p-5 md:p-7">
            <div className="space-y-1">
              <p className="eyebrow">Step 01</p>
              <label htmlFor="message" className="section-title block">Client's message</label>
            </div>
            <MessageBox value={text} onChange={type} loading={loading} showProblem={tried} />
            <p id="message-privacy" className="note">
              Your text is sent to an external AI service, which may keep it or use it to improve its products. Remove names, contact details and confidential information. BriefReady does not store it on our server.
            </p>
          </form>

          <section aria-label={loading ? "Progress" : "Example"} className="hero-panel">
            {loading ? <WaitingSteps /> : (
              <div className="flex h-full flex-col justify-between gap-6">
                <div className="space-y-1">
                  <p className="eyebrow">Preview</p>
                  <h2 className="section-title">What you get back</h2>
                </div>
                <AnnotatedMessage message={EXAMPLE.message} items={EXAMPLE.items} className="text-[26px] max-sm:text-[22px]" />
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-3.5 text-base">
                  {EXAMPLE.notes.map(([status, note]) => (
                    <div key={status} className="contents">
                      <dt><StatusLabel status={status} /></dt>
                      <dd>{note}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
          </section>
        </div>
      </main>

      {doubtful && (
        <Dialog
          title="This doesn't look like a project request"
          text="We could not see anything to build, fix or deliver in this message. Analyse it anyway?"
          onClose={editMessage}
          actions={[
            { label: "Edit message", onClick: editMessage, primary: true },
            { label: "Analyse anyway", onClick: () => { setDoubtful(false); askFirst(analyse); } },
          ]}
        />
      )}

      {error && (
        <Dialog
          title="Could not analyse the message"
          text={`${error.message} Your text is still in the box.`}
          onClose={editMessage}
          actions={errorActions(error.code)}
        />
      )}

      {pendingAction && (
        <ConfirmDialog
          title="Replace your current result?"
          confirmLabel="Replace it"
          onCancel={() => setPendingAction(null)}
          onConfirm={() => {
            setPendingAction(null);
            pendingAction();
          }}
        />
      )}
    </>
  );
}
