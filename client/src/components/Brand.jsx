export default function Brand({ href }) {
  const content = (
    <>
      <img src="/logo.svg" alt="" className="size-10" />
      <span>BriefReady</span>
    </>
  );
  return href
    ? <a href={href} className="brand">{content}</a>
    : <span className="brand">{content}</span>;
}
