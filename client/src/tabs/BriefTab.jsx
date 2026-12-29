import { useRef, useState } from "react";
import { briefToText, buildBrief } from "../../../shared/brief.js";
import CopyButton from "../components/CopyButton.jsx";

export default function BriefTab({ state, dispatch }) {
  const [editingId, setEditingId] = useState(null);

  const sections = buildBrief(state);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_15rem]">
      <aside className="lg:sticky lg:top-4 lg:order-last lg:self-start">
        <CopyButton label="Copy brief" text={briefToText(sections)} />
        <nav aria-label="Brief sections" className="mt-4 hidden border-l border-slate-300 lg:block">
          {sections.map(({ id, title }) => (
            <button
              key={id}
              type="button"
              onClick={() => document.getElementById(`brief-${id}`).scrollIntoView()}
              className="block w-full cursor-pointer px-3 py-1 text-left text-sm text-slate-600 hover:text-slate-900 hover:underline"
            >
              {title}
            </button>
          ))}
        </nav>
      </aside>

      <div className="panel px-4 pb-5 sm:px-8 sm:pb-8">
        {sections.map((section) => (
          <BriefSection
            key={section.id}
            section={section}
            state={state}
            dispatch={dispatch}
            editing={editingId === section.id}
            setEditing={(on) => setEditingId(on ? section.id : null)}
          />
        ))}
        <p className="border-t border-slate-200 pt-4 text-sm text-slate-600">Draft for discussion. Not an approved agreement.</p>
      </div>
    </div>
  );
}

function BriefSection({ section, state, dispatch, editing, setEditing }) {
  const { id, title, text } = section;
  const edited = id in state.briefEdits;
  const editButton = useRef(null);

  function reset() {
    if (!window.confirm(`Replace your text in "${title}" with the latest version? Your text will be lost.`)) return;
    dispatch({ type: "RESET_BRIEF", sectionId: id });
    setEditing(false);
    editButton.current.focus(); // the Reset button is about to disappear
  }

  return (
    <section aria-labelledby={`brief-${id}`} className="border-t border-slate-200 py-5 first:border-t-0">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id={`brief-${id}`} className="mr-auto scroll-mt-6 text-lg font-semibold">{title}</h2>
        {edited && <span className="text-sm text-slate-700">Edited by you</span>}
        {edited && (
          <button
            type="button"
            aria-label={`Reset ${title} to latest`}
            className="btn"
            onClick={reset}
          >
            Reset to latest
          </button>
        )}
        <button ref={editButton} type="button" aria-label={`${editing ? "Finish editing" : "Edit"} ${title}`} className="btn" onClick={() => setEditing(!editing)}>
          {editing ? "Done" : "Edit"}
        </button>
      </div>

      {editing ? (
        <textarea
          autoFocus
          aria-label={title}
          value={text}
          rows={Math.max(4, text.split("\n").length + 1)}
          onChange={(e) => dispatch({ type: "EDIT_BRIEF", sectionId: id, text: e.target.value })}
          className="field mt-2 leading-6"
        />
      ) : id === "deliverables" && !edited ? (
        <ul className="mt-1 text-sm">
          {state.analysis.deliverables.map((d) => (
            <li key={d.id}>
              <label className="flex cursor-pointer items-center gap-2 py-1">
                <input
                  type="checkbox"
                  checked={Boolean(state.checked[d.id])}
                  onChange={() => dispatch({ type: "TOGGLE_DELIVERABLE", id: d.id })}
                />
                {d.title}
              </label>
            </li>
          ))}
        </ul>
      ) : (
        // Same text as the copied brief. Wrapped list lines are indented so each point stands out.
        <div className="mt-1 max-w-[70ch] text-sm leading-6 text-slate-800">
          {text.split("\n").map((line, n) => (
            <p key={n} className={`min-h-3 break-words ${/^(-|\d+\.) /.test(line) ? "pl-4 -indent-4" : ""}`}>{line}</p>
          ))}
        </div>
      )}
    </section>
  );
}
