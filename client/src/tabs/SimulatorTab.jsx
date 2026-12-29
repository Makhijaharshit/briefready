import { simulateCouponCodes } from "../../../shared/rules.js";
import { StatusBadge, TagPill } from "../components/Badges.jsx";

export default function SimulatorTab({ state, dispatch }) {
  const { analysis, simulation, simulationAccepted } = state;
  const isEcommerce = analysis.project.type === "ecommerce";

  function handlePreviewCoupons() {
    const result = simulateCouponCodes(analysis);
    dispatch({ type: "PREVIEW_SIMULATION", simulation: result });
  }

  const allNodes = [
    ...analysis.items,
    ...analysis.deliverables,
    ...(simulation?.items ?? []),
  ];
  const nodeTitle = (id) => allNodes.find((node) => node.id === id)?.title ?? id;

  if (!isEcommerce) {
    return <p className="text-sm text-slate-700">The simulator only supports online stores for now.</p>;
  }

  const previewing = Boolean(simulation?.supported);

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-lg font-semibold">See what an extra feature would add</h2>
        <ul className="panel mt-3 divide-y divide-slate-200">
          <li className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0 flex-1 basis-72">
              <h3 className="font-semibold">Coupon codes</h3>
              <p className="text-sm leading-6 text-slate-700">Code entry at checkout, expiry and usage limits, admin setup, and tests for invalid codes.</p>
            </div>
            {simulationAccepted ? (
              <TagPill tone="success">Added to draft</TagPill>
            ) : (
              !previewing && <button type="button" onClick={handlePreviewCoupons} className="btn-primary">Preview coupon codes</button>
            )}
          </li>
          {["Automatic discounts", "Campaigns"].map((name) => (
            <li key={name} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <h3 className="text-slate-600">{name}</h3>
              <button type="button" disabled className="btn">Not supported yet</button>
            </li>
          ))}
        </ul>
      </section>

      {previewing && (
        <section>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 basis-72">
              <h2 className="text-lg font-semibold">Coupon codes preview</h2>
              <p className="text-sm text-slate-700">
                {simulationAccepted
                  ? "These items are in your brief under Proposed additions, and their questions are in Questions."
                  : "Your analysis has not been changed."}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {simulationAccepted ? (
                <button type="button" onClick={() => dispatch({ type: "CLEAR_SIMULATION" })} className="btn text-rose-700">Remove from draft</button>
              ) : (
                <>
                  <button type="button" onClick={() => dispatch({ type: "ACCEPT_SIMULATION" })} className="btn-primary">Add to draft</button>
                  <button type="button" onClick={() => dispatch({ type: "CLEAR_SIMULATION" })} className="btn">Discard preview</button>
                </>
              )}
            </div>
          </div>

          <div className="mt-3 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
            <ul className="divide-y divide-slate-200 rounded-lg border border-dashed border-sky-500 bg-white">
              {simulation.items.map((item) => (
                <li key={item.id} className="p-4 text-sm leading-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-base font-semibold break-words">{item.title}</p>
                    <StatusBadge status={item.status} />
                  </div>
                  {item.question && (
                    <p className="break-words text-slate-700"><span className="font-medium text-slate-900">Question:</span> {item.question.text}</p>
                  )}
                  {item.answer && (
                    <p className="break-words text-teal-900"><span className="font-medium">Recorded by you:</span> {item.answer}</p>
                  )}
                </li>
              ))}
            </ul>

            {simulation.edges?.length > 0 && (
              <div className="text-sm leading-6">
                <h3 className="font-semibold">What this would affect</h3>
                <ul className="mt-1 space-y-1 text-slate-700">
                  {simulation.edges.map((edge) => (
                    <li key={edge.id} className="break-words">{nodeTitle(edge.source)} → {nodeTitle(edge.target)}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
