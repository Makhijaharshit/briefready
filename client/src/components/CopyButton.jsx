import { useState } from "react";

// React calls this when the box appears, so its text is ready to copy.
function selectAll(box) {
  box?.focus();
  box?.select();
}

export default function CopyButton({ label, text }) {
  const [copy, setCopy] = useState(null); // { text, ok } of the last attempt
  // Hide the message as soon as the text changes.
  const lastCopy = copy?.text === text ? copy : null;

  async function copyText() {
    try {
      await navigator.clipboard.writeText(text);
      setCopy({ text, ok: true });
    } catch {
      setCopy({ text, ok: false });
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-y-2">
        <button type="button" onClick={copyText} className="btn-primary">{label}</button>
        <p role="status" className="text-sm text-slate-700 not-empty:ml-3">
          {lastCopy && (lastCopy.ok ? "Copied." : "Could not copy automatically. Copy the selected text below.")}
        </p>
      </div>
      {lastCopy && !lastCopy.ok && (
        <textarea readOnly ref={selectAll} aria-label="Text to copy" value={text} rows={10} className="field mt-3 text-sm" />
      )}
    </div>
  );
}
