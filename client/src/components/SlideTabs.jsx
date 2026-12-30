import { useLayoutEffect, useRef } from "react";

export default function SlideTabs({ tabs, active }) {
  const nav = useRef(null);

  useLayoutEffect(() => {
    const open = nav.current?.querySelector('[aria-current="page"]');
    if (open && nav.current.scrollWidth > nav.current.clientWidth) {
      nav.current.scrollTo({ left: open.offsetLeft - nav.current.offsetLeft - 12, behavior: "instant" });
    }
  }, [active]);

  return (
    <nav ref={nav} aria-label="Project views" className="tab-nav">
      {tabs.map(({ slug, name }, index) => (
        <a
          key={slug}
          href={`#${slug}`}
          aria-current={slug === active ? "page" : undefined}
          className="tab-link"
        >
          <span className="tab-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
          {name}
        </a>
      ))}
    </nav>
  );
}
