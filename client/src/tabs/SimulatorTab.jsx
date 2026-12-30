import { simulateCouponCodes } from "../../../shared/rules.js";
import BeforeAfter from "../components/BeforeAfter.jsx";
import ScreenHeading from "../components/ScreenHeading.jsx";

export default function SimulatorTab({ state, dispatch }) {
  const { analysis, simulationAccepted } = state;
  // Until it is added, the preview is worked out fresh, so it always matches the latest edits.
  const simulation = simulationAccepted ? state.simulation : simulateCouponCodes(analysis);

  if (!simulation.supported) {
    return (
      <>
        <ScreenHeading state={state}>What would coupon codes add?</ScreenHeading>
        <p>The simulator only supports online stores for now.</p>
      </>
    );
  }

  const existing = [...analysis.items, ...analysis.deliverables];
  const rows = simulation.items.map((added) => {
    const linkedIds = simulation.edges.filter((e) => e.source === added.id || e.target === added.id).flatMap((e) => [e.source, e.target]);
    return { added, now: existing.find((n) => linkedIds.includes(n.id))?.title };
  });

  function toggle() {
    if (simulationAccepted) return dispatch({ type: "CLEAR_SIMULATION" });
    dispatch({ type: "PREVIEW_SIMULATION", simulation });
    dispatch({ type: "ACCEPT_SIMULATION" });
  }

  return (
    <>
      <ScreenHeading state={state}>What would coupon codes add?</ScreenHeading>
      <div className="sheet flex flex-wrap items-center justify-between gap-x-5 gap-y-3 p-5 md:p-6">
        <div className="min-w-0 flex-1 basis-64 space-y-1">
          <p className="eyebrow">Scope preview</p>
          <p role="status" className="text-ink-soft">
            {simulationAccepted
              ? "Added to the draft as proposed scope. Review its questions before sharing."
              : "This is a preview. Your project has not changed."}
          </p>
        </div>
        <button type="button" onClick={toggle} className="btn-primary">{simulationAccepted ? "Remove from draft" : "Add to draft"}</button>
      </div>
      <section aria-label="Coupon code comparison" className="sheet p-5 md:p-7">
        <BeforeAfter rows={rows} withLabel="With coupon codes" />
      </section>
      <p className="text-base text-ink-soft">Automatic discounts and campaigns are not supported yet.</p>
    </>
  );
}
