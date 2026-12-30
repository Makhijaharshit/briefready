export default function Brand({ href }) {
  const content = (
    <>
      <span className="brand-mark" aria-hidden="true">
        <svg viewBox="0 0 32 32" fill="none" className="size-6">
          <path d="M9 5.5h10l5 5V25a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
          <path d="M18.5 5.5v5.5H24M11.5 15.5h8M11.5 20h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span>BriefReady</span>
    </>
  );
  return href
    ? <a href={href} className="brand">{content}</a>
    : <span className="brand">{content}</span>;
}
