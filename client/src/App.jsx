import { useEffect, useState } from "react";
import { getOpenQuestions } from "../../shared/brief.js";
import { checkHealth } from "./api.js";
import { ResultSteps } from "./components/AnalysisSteps.jsx";
import Brand from "./components/Brand.jsx";
import ConfirmDialog from "./components/ConfirmDialog.jsx";
import SlideTabs from "./components/SlideTabs.jsx";
import LandingPage from "./LandingPage.jsx";
import sample from "./sample.json";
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
    let active = true;
    let down = false;
    const check = () => checkHealth().then(
      () => { down = false; if (active) setServerDown(false); },
      () => { down = true; if (active) setServerDown(true); },
    );
    check();
    const retry = window.setInterval(() => { if (down) check(); }, 15000);
    const onHashChange = () => {
      setHash(location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => {
      active = false;
      window.clearInterval(retry);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, []);

  const serverMessage = (
    serverDown && (
      <div role="status" className="border-b border-gap/25 bg-blocked px-4 py-3 text-sm font-medium text-blocked-ink">
        <p className="page">Cannot reach the server. New messages may fail. Retrying automatically.</p>
      </div>
    )
  );

  // Only a new visitor sees the landing page. With a saved result, the plain URL opens that result.
  if (!state.analysis && !hash) {
    return (
      <>
        {serverMessage}
        <LandingPage
          onAnalyse={() => { location.hash = "home"; }}
          onViewSample={() => {
            dispatch({ type: "LOAD_ANALYSIS", ...sample, isSample: true });
            location.hash = "x-ray";
          }}
        />
      </>
    );
  }

  if (!state.analysis || hash === "#home") {
    return (
      <>
        {serverMessage}
        <InputScreen state={state} dispatch={dispatch} />
      </>
    );
  }

  const { slug, Tab } = TABS.find((t) => `#${t.slug}` === hash) ?? TABS[0];
  const next = TABS[TABS.findIndex((t) => t.slug === slug) + 1];
  const openCount = getOpenQuestions(state).length;
  const tabs = TABS.map((t) => (t.slug === "questions" && openCount > 0 ? { ...t, name: `Questions ${openCount}` } : t));

  function newMessage() {
    if (hasUserEdits(state)) setConfirmNew(true);
    else location.hash = "home";
  }

  return (
    <>
      <header className="workspace-header">
        <div className="page flex min-h-18 flex-wrap items-center gap-x-4 max-md:pb-2 lg:gap-x-10">
          <Brand href="#x-ray" />
          <div className="min-w-0 max-md:order-last max-md:basis-full md:flex-1">
            <SlideTabs tabs={tabs} active={slug} />
          </div>
          <button type="button" onClick={newMessage} className="btn max-md:my-2 max-md:ml-auto">New message</button>
        </div>
      </header>
      {serverMessage}

      <main className="page workspace-content space-y-8 pt-8 pb-14 md:pt-10">
        <div key={slug} className="screen-content space-y-8">
          <Tab state={state} dispatch={dispatch} />
        </div>
        {next && (
          <nav aria-label="Continue reviewing" className="next-step">
            <div>
              <p className="eyebrow">Next view</p>
              <p className="font-semibold">{next.name}</p>
            </div>
            <a href={`#${next.slug}`} className="btn">Continue <span aria-hidden="true">→</span></a>
          </nav>
        )}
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
