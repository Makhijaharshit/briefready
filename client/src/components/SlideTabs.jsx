import { useLayoutEffect, useRef, useState } from "react";

// Idea from "Slide Tabs" by @minhxthanh on 21st.dev, rebuilt with real links and a CSS transition.
export default function SlideTabs({ tabs, active }) {
  const nav = useRef(null);
  const [pill, setPill] = useState(null); // { left, width } of the open tab

  useLayoutEffect(() => {
    const links = [...nav.current.querySelectorAll("a")];
    const open = links.find((link) => link.getAttribute("aria-current"));
    const measure = () => setPill({ left: open.offsetLeft, width: open.offsetWidth });
    measure();
    open.scrollIntoView({ block: "nearest", inline: "nearest" });
    // A tab changes size when the font loads or the question count changes.
    const observer = new ResizeObserver(measure);
    links.forEach((link) => observer.observe(link));
    return () => observer.disconnect();
  }, [active]);

  return (
    <nav ref={nav} aria-label="Project views" className="relative flex min-w-0 gap-1 overflow-x-auto [scrollbar-width:none] max-md:-mx-4 max-md:scroll-px-4 max-md:px-4 max-md:py-1">
      {pill && (
        <span
          aria-hidden="true"
          style={{ width: pill.width, transform: `translateX(${pill.left}px)` }}
          className="absolute left-0 h-11 rounded-control bg-ink transition-[transform,width] duration-200"
        />
      )}
      {tabs.map(({ slug, name }) => (
        <a
          key={slug}
          href={`#${slug}`}
          aria-current={slug === active ? "page" : undefined}
          className="relative flex min-h-11 items-center rounded-control px-4 text-base md:max-lg:px-2.5 font-medium whitespace-nowrap text-ink-soft -outline-offset-3 transition-colors duration-150 hover:text-ink active:text-ink-mute aria-[current=page]:text-paper"
        >
          {name}
        </a>
      ))}
    </nav>
  );
}
