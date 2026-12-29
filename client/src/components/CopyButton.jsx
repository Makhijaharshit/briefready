import { useEffect, useRef, useState } from "react";

export default function CopyButton({ text, label = "Copy", className = "" }) {
  const [status, setStatus] = useState("idle"); // idle | copied | fallback
  const textareaRef = useRef(null);

  useEffect(() => {
    if (status === "fallback" && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.select();
    }
    if (status === "copied") {
      const timer = setTimeout(() => setStatus("idle"), 2000);
      return () => clearTimeout(timer);
    }
  }, [status]);

  async function handleCopy() {
    if (!text) return;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("fallback");
    }
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={handleCopy}
        disabled={!text}
        className="cursor-pointer rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {status === "copied" ? "Copied" : label}
      </button>

      {status === "fallback" && (
        <div className="mt-2 rounded border border-amber-300 bg-amber-50 p-3">
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-amber-950">
              Clipboard access failed. Copy the selected text below:
            </p>
            <button
              type="button"
              onClick={() => setStatus("idle")}
              className="cursor-pointer text-xs font-medium text-amber-900 underline"
            >
              Close
            </button>
          </div>
          <textarea
            ref={textareaRef}
            readOnly
            value={text}
            rows={5}
            aria-label="Text to copy"
            className="w-full rounded border border-amber-300 bg-white p-2 font-mono text-xs text-slate-900"
          />
        </div>
      )}
    </div>
  );
}
