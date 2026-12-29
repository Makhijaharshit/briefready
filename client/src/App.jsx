import { useEffect, useState } from "react";
import { checkHealth } from "./api.js";
import { useAppState } from "./state.js";
import InputScreen from "./tabs/InputScreen.jsx";
import XRayTab from "./tabs/XRayTab.jsx";
import QuestionsTab from "./tabs/QuestionsTab.jsx";
import ImpactTab from "./tabs/ImpactTab.jsx";
import SimulatorTab from "./tabs/SimulatorTab.jsx";
import BriefTab from "./tabs/BriefTab.jsx";

const TABS = [
  { name: "X-Ray", Tab: XRayTab },
  { name: "Questions", Tab: QuestionsTab },
  { name: "Impact", Tab: ImpactTab },
  { name: "Simulator", Tab: SimulatorTab },
  { name: "Brief", Tab: BriefTab },
];

// The open tab lives in the URL (for example #questions), so refresh and Back keep it.
const slug = (name) => name.toLowerCase();
const tabFromUrl = () => TABS.find((t) => `#${slug(t.name)}` === location.hash) ?? TABS[0];

export default function App() {
  const [state, dispatch] = useAppState();
  const [active, setActive] = useState(tabFromUrl);
  const [serverDown, setServerDown] = useState(false);

  useEffect(() => {
    checkHealth().catch(() => setServerDown(true));
    const onHashChange = () => setActive(tabFromUrl());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const { Tab } = active;

  return (
    <>
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <h1 className="flex items-center gap-2 text-lg font-semibold">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 text-brand">
              <rect width="24" height="24" rx="5" fill="currentColor" />
              <path d="M6 8h12M6 12h8" stroke="white" strokeWidth="2" />
              <path d="M6 16h10" stroke="white" strokeWidth="2" strokeDasharray="2 2" />
            </svg>
            BriefReady
          </h1>
          <p role="status" className="text-sm text-red-800">
            {serverDown && "Cannot reach the server. New requests may fail."}
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pb-12">
        {!state.analysis && (
          <h2 className="mt-8 max-w-2xl text-2xl leading-tight font-semibold sm:mt-12 sm:text-3xl">
            Paste a client message to see what is confirmed, what is unclear and what to ask.
          </h2>
        )}

        <InputScreen state={state} dispatch={dispatch} />

        {state.analysis && (
          <>
            <nav aria-label="Project views" className="mt-4 flex overflow-x-auto border-b border-slate-300 sm:gap-1">
              {TABS.map(({ name }) => (
                <a
                  key={name}
                  href={`#${slug(name)}`}
                  aria-current={name === active.name ? "page" : undefined}
                  className="border-b-2 border-transparent px-2 py-3 text-sm font-medium whitespace-nowrap text-slate-600 -outline-offset-2 hover:text-slate-900 aria-[current=page]:border-brand aria-[current=page]:text-brand sm:px-3 sm:text-base"
                >
                  {name}
                </a>
              ))}
            </nav>

            <main className="py-5">
              <Tab state={state} dispatch={dispatch} />
            </main>
          </>
        )}
      </div>
    </>
  );
}
