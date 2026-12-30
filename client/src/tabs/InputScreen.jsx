import { useEffect, useRef, useState } from "react";
import { analyzeRequest } from "../api.js";
import { WaitingSteps } from "../components/AnalysisSteps.jsx";
import AnnotatedMessage from "../components/AnnotatedMessage.jsx";
import ConfirmDialog from "../components/ConfirmDialog.jsx";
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
  const [error, setError] = useState(null);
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
      setError(err.message || "Something went wrong.");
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
    else askFirst(analyse);
  }

  function type(value) {
    setError(null);
    setText(value);
    // Before the first analysis, save the text so a refresh keeps it.
    if (!state.analysis) dispatch({ type: "SET_TEXT", text: value });
  }

  return (
    <>
      <header className="page flex min-h-16 flex-wrap items-center justify-between gap-x-6 pt-2">
        <p className="text-xl font-bold tracking-[-0.01em]">BriefReady</p>
        <div className="flex flex-wrap gap-x-6">
          {state.analysis && !loading && <a href="#x-ray" className="btn-quiet">Back to your result</a>}
          <button type="button" disabled={loading} onClick={viewSample} className="btn-quiet">See a sample result</button>
        </div>
      </header>

      <main className="page space-y-10 pt-8 pb-16 md:pt-10">
        <div className="space-y-4">
          <h1 className="max-w-[900px] text-[clamp(38px,5vw,64px)] leading-[1.04] font-bold tracking-[-0.03em]">Project briefs from messy client messages.</h1>
          <p className="max-w-[640px] text-[20px] text-ink-soft">
            Paste the message before you quote. BriefReady marks what the client said, what is vague and what is missing, then gives you the questions to send back.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={submit} className="sheet min-w-0 space-y-4 p-5 md:p-6">
            <label htmlFor="message" className="section-title block">Client's message</label>
            <MessageBox value={text} onChange={type} loading={loading} showProblem={tried} />
            {error && (
              <div role="alert" className="space-y-3 rounded-control bg-blocked p-4 text-base">
                <p className="font-semibold text-blocked-ink">Could not analyse the message</p>
                <p className="break-words">{error} Your text is still in the box.</p>
                <div className="flex flex-wrap gap-3">
                  <button type="submit" className="btn">Try again</button>
                  <button type="button" onClick={viewSample} className="btn">View saved sample result</button>
                </div>
              </div>
            )}
            <p id="message-privacy" className="note">
              Your text is sent to an external AI service, which may keep it or use it to improve its products. Remove names, contact details and confidential information. BriefReady does not store it on our server.
            </p>
          </form>

          <section aria-label={loading ? "Progress" : "Example"} className="min-w-0 rounded-sheet border border-edge p-5 md:p-6">
            {loading ? <WaitingSteps /> : (
              <div className="flex h-full flex-col justify-between gap-6">
                <h2 className="section-title">What you get back</h2>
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
