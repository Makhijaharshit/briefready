export const MIN_CHARS = 20;
export const MAX_CHARS = 4000;

// Text, count and button share one outline, as in an AI chat. The parent <form> handles submitting.
export default function MessageBox({ value, onChange, loading, showProblem }) {
  const length = value.trim().length;
  const problem =
    length > MAX_CHARS ? `Shorten it to ${MAX_CHARS.toLocaleString("en")} characters or fewer.`
    : length < MIN_CHARS && (length > 0 || showProblem) ? `Write at least ${MIN_CHARS} characters.`
    : null;

  return (
    <div className="flex flex-col rounded-control border border-edge bg-paper transition-colors duration-150 hover:border-ink has-[textarea:focus-visible]:outline-3 has-[textarea:focus-visible]:outline-offset-2 has-[textarea:focus-visible]:outline-focus">
      <textarea
        id="message"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter" || !(e.ctrlKey || e.metaKey)) return;
          e.preventDefault();
          e.currentTarget.form.requestSubmit();
        }}
        disabled={loading}
        aria-describedby="message-count message-privacy"
        aria-invalid={Boolean(problem)}
        placeholder="Paste a WhatsApp message or email. English, Hindi or Hinglish."
        // field-sizing grows the box with its text. Browsers without it scroll instead.
        className="field-sizing-content max-h-[380px] min-h-[200px] w-full resize-none rounded-control p-4 font-quote text-[20px] leading-[1.55] outline-none placeholder:font-sans placeholder:text-[17px] disabled:text-ink-soft"
      />
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 pl-4">
        <p id="message-count" className={`text-[15px] tabular-nums ${problem ? "font-medium text-gap-ink" : "text-ink-mute"}`}>
          {length.toLocaleString("en")} / {MAX_CHARS.toLocaleString("en")}
          {problem && `. ${problem}`}
        </p>
        <button type="submit" disabled={loading} className="btn-primary max-sm:w-full">
          {loading ? "Reading the message…" : "Analyse message"}
        </button>
      </div>
    </div>
  );
}
