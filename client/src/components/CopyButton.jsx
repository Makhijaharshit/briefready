import { useEffect, useState } from "react";

// React calls this when the box appears, so its text is ready to copy.
function selectAll(box) {
  box?.focus();
  box?.select();
}

export default function CopyButton({ label, text }) {
  const [copy, setCopy] = useState(null); // { text, ok } of the last attempt
  // Forget the attempt as soon as the text changes.
  const lastCopy = copy?.text === text ? copy : null;

  useEffect(() => {
    if (!copy?.ok) return;
    const timer = setTimeout(() => setCopy(null), 2000);
    return () => clearTimeout(timer);
  }, [copy]);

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
      <button type="button" onClick={copyText} className="btn-primary min-w-40">{lastCopy?.ok ? "Copied" : label}</button>
      <p role="status" className="sr-only">{lastCopy?.ok && "Copied"}</p>
      {lastCopy && !lastCopy.ok && (
        <>
          <p role="alert" className="note mt-3">Could not copy automatically. Copy the selected text below.</p>
          <textarea readOnly ref={selectAll} aria-label="Text to copy" value={text} rows={6} className="field mt-2" />
        </>
      )}
    </div>
  );
}
