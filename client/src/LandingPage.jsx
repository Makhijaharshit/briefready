import { useState } from "react";
import Brand from "./components/Brand.jsx";
import { CARDS } from "./landing/cards.jsx";
import "./landing/landing.css";

const STEPS = [
  "Paste the client’s message",
  "See what was said, what’s unclear, and what’s missing",
  "Answer the blockers and copy the brief",
];

// Plays once when the page opens. Reduced motion turns it off (index.css).
const ENTER = "transition duration-700 ease-out starting:translate-y-3 starting:opacity-0";

function CardStage() {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [stopped, setStopped] = useState(false); // the Pause button, for people who cannot hover
  const next = () => setIndex((index + 1) % CARDS.length);

  return (
    <section
      aria-label="What BriefReady does"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className={`min-w-0 rounded-sheet bg-ink p-2 md:p-2.5 ${ENTER} delay-100`}
    >
      {/* Clicking the card is a mouse shortcut. The names below do the same for the keyboard. */}
      <div onClick={next} className="relative h-[460px] sm:h-[440px] cursor-pointer overflow-hidden rounded-control bg-ground">
        {CARDS.map(({ name, title, summary, Card }, n) => (
          <div
            key={name}
            role="img"
            aria-label={`${title}. ${summary}`}
            aria-hidden={n !== index}
            data-open={n === index ? "" : undefined}
            className={`card absolute inset-0 flex flex-col p-5 transition-opacity duration-[280ms] ease-[ease] sm:p-8 ${n === index ? "" : "pointer-events-none opacity-0"}`}
          >
            <p className="text-[22px] leading-[1.2] font-bold tracking-[-0.02em] text-balance sm:text-[26px]">{title}</p>
            <div className="my-auto pt-4"><Card /></div>
          </div>
        ))}
      </div>

      <div className="mt-1.5 flex items-center text-[13px] sm:gap-2 sm:text-[15px]">
        {CARDS.map(({ name }, n) => (
          <button
            key={name}
            type="button"
            aria-label={`Show ${name}`}
            aria-current={n === index ? "true" : undefined}
            onClick={() => setIndex(n)}
            className="relative min-h-11 flex-auto cursor-pointer px-0.5 font-medium sm:px-1 text-rule transition-colors duration-150 hover:text-paper focus-visible:outline-paper aria-[current]:text-paper"
          >
            {name}
            <span aria-hidden="true" className="absolute inset-x-1 bottom-1.5 h-0.5 bg-ink-soft">
              {n === index && (
                <span
                  className={`block h-full bg-paper ${stopped ? "" : "card-wait"}`}
                  style={{ animationPlayState: hovered ? "paused" : "running" }}
                  onAnimationEnd={next}
                />
              )}
            </span>
          </button>
        ))}
        <button
          type="button"
          aria-label={stopped ? "Play cards" : "Pause cards"}
          onClick={() => setStopped(!stopped)}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center text-rule transition-colors duration-150 hover:text-paper focus-visible:outline-paper"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 fill-current">
            <path d={stopped ? "M4 2.5v11l9-5.5z" : "M4 3h3v10H4zM9 3h3v10H9z"} />
          </svg>
        </button>
      </div>
    </section>
  );
}

// The first screen for a new visitor (docs/LANDING.md). App.jsx decides when to show it.
export default function LandingPage({ onAnalyse, onViewSample }) {
  return (
    <div className="flex flex-col min-[900px]:min-h-svh">
      <header className="border-b border-rule bg-paper/80">
        <div className="page flex min-h-18 items-center"><Brand /></div>
      </header>

      <main className="page flex flex-1 flex-col justify-between gap-10 pt-10 pb-12 min-[900px]:pt-8 min-[900px]:pb-10">
        <div className="grid items-center gap-10 min-[900px]:my-auto min-[900px]:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] min-[900px]:gap-12">
          <div className={`min-w-0 ${ENTER}`}>
            <h1 className="max-w-[600px] text-[clamp(36px,3.4vw,50px)] leading-[1.06] font-bold tracking-[-0.045em]">
              Turn messy client messages into clear, quote-ready project briefs.
            </h1>
            <p className="mt-6 max-w-[480px] text-[18px] text-ink-soft">
              Paste the WhatsApp or email. Get confirmed requirements, open questions, and what each decision holds up — before you quote.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2">
              <button type="button" onClick={onAnalyse} className="btn-primary min-h-12 px-6 max-sm:w-full">Analyse a message</button>
              <button type="button" onClick={onViewSample} className="btn-quiet max-sm:w-full">See a sample result</button>
            </div>
          </div>
          <CardStage />
        </div>

        <section aria-labelledby="how-heading">
          <h2 id="how-heading" className="eyebrow">How it works</h2>
          <ol className="mt-3 grid gap-x-8 gap-y-3 min-[900px]:grid-cols-3">
            {STEPS.map((step, n) => (
              <li key={step} className="flex gap-3 border-t border-edge pt-3 text-[18px] leading-[1.35] font-medium">
                <span aria-hidden="true" className="text-ink-mute tabular-nums">{n + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </section>
      </main>
    </div>
  );
}
