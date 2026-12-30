import { useEffect, useState } from "react";
import { getOpenQuestions } from "../../shared/brief.js";
import { checkHealth } from "./api.js";
import { ResultSteps } from "./components/AnalysisSteps.jsx";
import ConfirmDialog from "./components/ConfirmDialog.jsx";
import SlideTabs from "./components/SlideTabs.jsx";
import { hasUserEdits, useAppState } from "./state.js";
import InputScreen from "./tabs/InputScreen.jsx";
import XRayTab from "./tabs/XRayTab.jsx";
import QuestionsTab from "./tabs/QuestionsTab.jsx";
import ImpactTab from "./tabs/ImpactTab.jsx";
import SimulatorTab from "./tabs/SimulatorTab.jsx";
import BriefTab from "./tabs/BriefTab.jsx";

const TABS = [
  { slug: "x-ray", name: "X-Ray", Tab: XRayTab },
  { slug: "questions", name: "Questions", Tab: QuestionsTab },
  { slug: "impact", name: "Impact", Tab: ImpactTab },
  { slug: "simulator", name: "Simulator", Tab: SimulatorTab },
  { slug: "brief", name: "Brief", Tab: BriefTab },
];

export default function App() {
  const [state, dispatch] = useAppState();
  // The open screen lives in the URL (for example #questions), so refresh and Back keep it.
  const [hash, setHash] = useState(location.hash);
  const [serverDown, setServerDown] = useState(false);
  const [confirmNew, setConfirmNew] = useState(false);

  useEffect(() => {
    checkHealth().catch(() => setServerDown(true));
    const onHashChange = () => {
      setHash(location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const serverMessage = (
    <p role="status" className="page text-base font-medium text-gap-ink not-empty:py-3">
      {serverDown && "Cannot reach the server. New messages may fail."}
    </p>
  );

  if (!state.analysis || hash === "#home") {
    return (
      <>
        {serverMessage}
        <InputScreen state={state} dispatch={dispatch} />
      </>
    );
  }

  const { slug, Tab } = TABS.find((t) => `#${t.slug}` === hash) ?? TABS[0];
  const openCount = getOpenQuestions(state).length;
  const tabs = TABS.map((t) => (t.slug === "questions" && openCount > 0 ? { ...t, name: `Questions ${openCount}` } : t));

  function newMessage() {
    if (hasUserEdits(state)) setConfirmNew(true);
    else location.hash = "home";
  }

  return (
    <>
      <header className="bg-paper">
        <div className="page flex min-h-16 flex-wrap items-center gap-x-4 max-md:pb-2 lg:gap-x-10">
          <a href="#x-ray" className="flex min-h-11 items-center text-xl font-bold tracking-[-0.01em]">BriefReady</a>
          <div className="min-w-0 max-md:order-last max-md:basis-full md:flex-1">
            <SlideTabs tabs={tabs} active={slug} />
          </div>
          <button type="button" onClick={newMessage} className="btn-quiet max-md:my-2 max-md:ml-auto">New message</button>
        </div>
      </header>
      {serverMessage}

      <main className="page space-y-8 pt-8 pb-14">
        <Tab state={state} dispatch={dispatch} />
        <ResultSteps analysis={state.analysis} />
      </main>

      {confirmNew && (
        <ConfirmDialog
          title="Start a new message?"
          confirmLabel="Start new message"
          onCancel={() => setConfirmNew(false)}
          onConfirm={() => {
            setConfirmNew(false);
            dispatch({ type: "RESET" });
            location.hash = "home";
          }}
        />
      )}
    </>
  );
}
