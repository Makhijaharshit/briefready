// The heading of every workspace screen, with the project name and sample label beside it.
export default function ScreenHeading({ state, children, messageLink = true }) {
  return (
    <div className="screen-heading">
      <div className="min-w-0 space-y-2">
        <p className="eyebrow">Project workspace <span aria-hidden="true">/</span> {state.analysis.project.title}</p>
        <h1 id="screen-heading" tabIndex={-1} className="screen-title max-w-[900px]">{children}</h1>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-base text-ink-soft">
        {state.isSample && <span className="sample-pill">Saved sample</span>}
        {messageLink && <a href="#x-ray" className="text-link">Read client message <span aria-hidden="true">↗</span></a>}
      </div>
    </div>
  );
}
