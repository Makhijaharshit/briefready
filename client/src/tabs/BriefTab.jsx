import { useRef, useState } from "react";
import { briefToText, buildBrief, getOpenQuestions } from "../../../shared/brief.js";
import CopyButton from "../components/CopyButton.jsx";
import ScreenHeading from "../components/ScreenHeading.jsx";

export default function BriefTab({ state, dispatch }) {
  const [editingId, setEditingId] = useState(null);

  const sections = buildBrief(state);
  const open = getOpenQuestions(state).length;

  return (
    <>
      <ScreenHeading state={state}>
        {open > 0 ? `Draft brief with ${open} open ${open === 1 ? "question" : "questions"}` : "Draft brief, every question answered"}
      </ScreenHeading>

      <div className="grid items-start gap-x-10 gap-y-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="brief-sidebar sticky z-10 rounded-sheet bg-ground py-3 lg:py-4">
          <CopyButton label="Copy brief" text={briefToText(sections)} />
          <nav aria-label="Brief sections" className="mt-5 hidden lg:block">
            {sections.map(({ id, title }) => (
              <button
                key={id}
                type="button"
                onClick={() => document.getElementById(`brief-${id}`).scrollIntoView()}
                className="block min-h-9 w-full cursor-pointer py-1 text-left text-base text-ink-soft transition-colors duration-150 hover:text-ink hover:underline active:text-ink-mute"
              >
                {title}
              </button>
            ))}
          </nav>
        </aside>

        <div className="sheet max-w-[calc(70ch+5rem)] min-w-0 px-5 py-3 md:px-10 md:py-6">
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
          <p className="note border-t border-rule py-5">Draft for discussion. Not an approved agreement.</p>
        </div>
      </div>
    </>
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
    <section aria-labelledby={`brief-${id}`} className="border-t border-rule py-5 first:border-t-0">
      <div className="flex min-h-11 flex-wrap items-center gap-x-5">
        <h2 id={`brief-${id}`} className="section-title mr-auto scroll-mt-24 lg:scroll-mt-8">{title}</h2>
        {edited && <span className="note">Edited by you</span>}
        {edited && (
          <button
            type="button"
            aria-label={`Reset ${title} to latest`}
            className="btn-quiet"
            onClick={reset}
          >
            Reset to latest
          </button>
        )}
        <button ref={editButton} type="button" aria-label={`${editing ? "Finish editing" : "Edit"} ${title}`} aria-expanded={editing} className="btn-quiet" onClick={() => setEditing(!editing)}>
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
          className="field mt-2"
        />
      ) : id === "deliverables" && !edited ? (
        <ul className="mt-1">
          {state.analysis.deliverables.map((d) => (
            <li key={d.id}>
              <label className="flex cursor-pointer items-center gap-3 py-1 max-md:min-h-11">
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
        <div className="mt-1 max-w-[70ch]">
          {text.split("\n").map((line, n) => (
            <p key={n} className={`min-h-3 break-words ${/^(-|\d+\.) /.test(line) ? "pl-4 -indent-4" : ""}`}>{line}</p>
          ))}
        </div>
      )}
    </section>
  );
}
