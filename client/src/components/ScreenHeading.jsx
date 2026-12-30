// The heading of every workspace screen, with the project name and sample label beside it.
export default function ScreenHeading({ state, children, messageLink = true }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <h1 id="screen-heading" tabIndex={-1} className="screen-title max-w-[900px]">{children}</h1>
      <div className="text-base text-ink-soft">
        <p className="break-words">
          {state.analysis.project.title}
          {state.isSample && ". Saved sample result, not a live AI call."}
        </p>
        {messageLink && <a href="#x-ray" className="underline decoration-edge underline-offset-4 hover:decoration-ink max-md:inline-flex max-md:min-h-11 max-md:items-center">Read the client's message</a>}
      </div>
    </div>
  );
}
