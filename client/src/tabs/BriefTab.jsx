import { useState } from "react";
import { briefToText, buildBrief } from "../../../shared/brief.js";

const BUTTON = "cursor-pointer rounded border border-gray-400 px-3 py-1 text-sm hover:bg-gray-100";

// React calls this when the box appears, so its text is ready to copy.
function selectAll(box) {
  box?.focus();
  box?.select();
}

export default function BriefTab({ state, dispatch }) {
  const [editingId, setEditingId] = useState(null);
  const [copy, setCopy] = useState(null); // { text, ok } of the last copy attempt

  if (!state.analysis) {
    return <p className="text-gray-600">Analyse a request first. Your brief will appear here.</p>;
  }

  const sections = buildBrief(state);
  const text = briefToText(sections);
  // Hide the copy message as soon as the brief changes.
  const lastCopy = copy?.text === text ? copy : null;

  async function copyBrief() {
    try {
      await navigator.clipboard.writeText(text);
      setCopy({ text, ok: true });
    } catch {
      setCopy({ text, ok: false });
    }
  }

  return (
    <div className="max-w-3xl">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={copyBrief} className="cursor-pointer rounded bg-black px-4 py-2 text-white hover:bg-gray-800">
          Copy brief
        </button>
        <p role="status" className="text-sm text-gray-700">
          {lastCopy && (lastCopy.ok ? "Copied." : "Could not copy automatically. Copy the selected text below.")}
        </p>
      </div>

      {lastCopy && !lastCopy.ok && (
        <textarea
          readOnly
          ref={selectAll}
          aria-label="Brief text to copy"
          value={text}
          rows={10}
          className="mt-3 w-full rounded border border-gray-400 p-2 text-sm"
        />
      )}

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

      <p className="mt-6 text-sm text-gray-600">Draft for discussion. Not an approved agreement.</p>
    </div>
  );
}

function BriefSection({ section, state, dispatch, editing, setEditing }) {
  const { id, title, text } = section;
  const edited = id in state.briefEdits;

  return (
    <section aria-labelledby={`brief-${id}`} className="mt-6 border-t border-gray-200 pt-4">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id={`brief-${id}`} className="mr-auto text-lg font-semibold">{title}</h2>
        {edited && <span className="text-sm text-gray-700">Edited by you</span>}
        {edited && (
          <button
            type="button"
            aria-label={`Reset ${title} to latest`}
            className={BUTTON}
            onClick={() => {
              dispatch({ type: "RESET_BRIEF", sectionId: id });
              setEditing(false);
            }}
          >
            Reset to latest
          </button>
        )}
        <button type="button" aria-label={`${editing ? "Finish editing" : "Edit"} ${title}`} className={BUTTON} onClick={() => setEditing(!editing)}>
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
          className="mt-2 w-full rounded border border-gray-400 p-2"
        />
      ) : id === "deliverables" && !edited ? (
        <ul className="mt-2 space-y-1">
          {state.analysis.deliverables.map((d) => (
            <li key={d.id}>
              <label className="flex cursor-pointer items-center gap-2">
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
        <p className="mt-2 whitespace-pre-wrap break-words">{text}</p>
      )}
    </section>
  );
}
