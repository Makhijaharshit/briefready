import * as rules from "../../../shared/rules.js";
import { OriginBadge, StatusBadge, TagPill } from "../components/Badges.jsx";

export default function SimulatorTab({ state, dispatch }) {
  if (!state.analysis) {
    return (
      <p className="rounded-lg border border-slate-300 bg-white p-6 text-sm text-slate-600">
        Analyse a request or open <strong>View saved sample result</strong> above to preview scope changes.
      </p>
    );
  }

  const { analysis, simulation, simulationAccepted } = state;
  const simulatorReady = typeof rules.simulateCouponCodes === "function";
  const isEcommerce = analysis.project.type === "ecommerce";

  function handlePreviewCoupons() {
    if (!simulatorReady) return;
    const result = rules.simulateCouponCodes(analysis);
    dispatch({ type: "PREVIEW_SIMULATION", simulation: result });
  }

  const nodeTitle = (id) => {
    const all = [
      ...analysis.items,
      ...analysis.deliverables,
      ...(simulation?.items ?? []),
    ];
    return all.find((node) => node.id === id)?.title ?? id;
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-slate-300 bg-white p-4">
        <h2 className="text-base font-semibold text-slate-900">Scope simulator</h2>
        <p className="mt-1 text-sm text-slate-600">
          Preview what a requested addition would add before committing to it. Simulated items are always marked{" "}
          <strong>To be confirmed</strong> and never enter Confirmed scope.
        </p>

        {!isEcommerce ? (
          <p className="mt-4 rounded-md border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-700">
            The simulator only supports online stores for now.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="flex flex-col justify-between rounded-lg border border-slate-300 bg-slate-50 p-4">
              <div>
                <h3 className="font-semibold text-slate-900">Coupon codes</h3>
                <p className="mt-1 text-xs text-slate-600">
                  Previews code entry at checkout, expiry and usage limits, coupon setup in the admin panel, and invalid-code tests.
                </p>
              </div>
              <button
                type="button"
                disabled={!simulatorReady || simulationAccepted}
                onClick={handlePreviewCoupons}
                className="mt-4 cursor-pointer rounded bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {simulationAccepted
                  ? "Added to draft"
                  : simulation?.supported
                  ? "Refresh preview"
                  : "Preview coupon codes"}
              </button>
            </div>

            <div className="flex flex-col justify-between rounded-lg border border-dashed border-slate-300 bg-white p-4 opacity-70">
              <div>
                <h3 className="font-semibold text-slate-700">Automatic discounts</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Cart-level rules such as spend thresholds or buy-one-get-one offers.
                </p>
              </div>
              <span className="mt-4 inline-block rounded border border-slate-300 bg-slate-100 px-2.5 py-1 text-center text-xs font-medium text-slate-600">
                Not supported yet
              </span>
            </div>

            <div className="flex flex-col justify-between rounded-lg border border-dashed border-slate-300 bg-white p-4 opacity-70">
              <div>
                <h3 className="font-semibold text-slate-700">Campaigns</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Scheduled promotional banners and time-limited storewide sales.
                </p>
              </div>
              <span className="mt-4 inline-block rounded border border-slate-300 bg-slate-100 px-2.5 py-1 text-center text-xs font-medium text-slate-600">
                Not supported yet
              </span>
            </div>
          </div>
        )}

        {isEcommerce && !simulatorReady && (
          <p
            role="status"
            className="mt-4 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          >
            Waiting for <code>simulateCouponCodes</code> in <code>shared/rules.js</code> (owned by Moksh, step 3). Once merged, this button will run automatically.
          </p>
        )}
      </div>

      {simulation && simulation.supported === false && (
        <p className="rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-700">
          The simulator only supports online stores for now.
        </p>
      )}

      {simulation?.supported && (
        <section className="space-y-4 rounded-lg border border-violet-300 bg-white p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-slate-900">
                  Coupon codes preview
                </h3>
                <StatusBadge status="proposed" />
                {simulationAccepted && <TagPill tone="info">Added to draft</TagPill>}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                {simulationAccepted
                  ? "These items appear in your brief under Proposed additions and their questions are in the Questions tab. They never enter Confirmed scope."
                  : "Preview only. Your current analysis has not been changed."}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {!simulationAccepted ? (
                <>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: "ACCEPT_SIMULATION" })}
                    className="cursor-pointer rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
                  >
                    Add to draft
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatch({ type: "CLEAR_SIMULATION" })}
                    className="cursor-pointer rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Discard preview
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => dispatch({ type: "CLEAR_SIMULATION" })}
                  className="cursor-pointer rounded border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-50"
                >
                  Remove from draft
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            {simulation.items.map((item) => (
              <article
                key={item.id}
                className="rounded-lg border border-dashed border-violet-300 bg-violet-50/40 p-3.5 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">{item.title}</p>
                  <div className="flex flex-wrap gap-1.5">
                    <StatusBadge status={item.status} />
                    <OriginBadge origin={item.origin} />
                    <TagPill>{item.kind}</TagPill>
                  </div>
                </div>
                {item.question && (
                  <p className="mt-1.5 text-xs text-slate-700">
                    <span className="font-medium">Question:</span> {item.question.text}
                  </p>
                )}
                {item.answer && (
                  <p className="mt-1.5 rounded border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs text-emerald-950">
                    <span className="font-medium">Recorded by you:</span> {item.answer}
                  </p>
                )}
              </article>
            ))}
          </div>

          {simulation.edges?.length > 0 && (
            <div className="border-t border-slate-200 pt-3">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Simulated links (dashed / proposed)
              </h4>
              <ul className="mt-2 space-y-1 text-xs text-slate-700">
                {simulation.edges.map((edge) => (
                  <li key={edge.id}>
                    <span className="font-medium">{nodeTitle(edge.source)}</span>{" "}
                    <span className="text-slate-500">{edge.relationship}</span>{" "}
                    <span className="font-medium">{nodeTitle(edge.target)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
