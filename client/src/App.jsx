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

export default function App() {
  const [state, dispatch] = useAppState();
  const [active, setActive] = useState("X-Ray");
  const [server, setServer] = useState("checking…");

  useEffect(() => {
    checkHealth().then(
      () => setServer("connected"),
      () => setServer("not reachable"),
    );
  }, []);

  const { Tab } = TABS.find((t) => t.name === active);

  return (
    <div className="mx-auto max-w-6xl p-4">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold">BriefReady</h1>
        <p role="status" className="text-sm text-gray-600">Server: {server}</p>
      </header>

      <InputScreen state={state} dispatch={dispatch} />

      <nav aria-label="Project views" className="mt-6 flex flex-wrap gap-1 border-b border-gray-300">
        {TABS.map(({ name }) => (
          <button
            key={name}
            type="button"
            aria-current={name === active ? "page" : undefined}
            onClick={() => setActive(name)}
            className="cursor-pointer border-b-2 border-transparent px-3 py-2 text-gray-600 hover:text-black aria-[current=page]:border-black aria-[current=page]:font-semibold aria-[current=page]:text-black"
          >
            {name}
          </button>
        ))}
      </nav>

      <main className="py-6">
        <Tab state={state} dispatch={dispatch} />
      </main>
    </div>
  );
}
