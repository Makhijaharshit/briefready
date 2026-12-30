import StatusLabel from "./StatusLabel.jsx";

// rows: [{ now: title or undefined, added: a simulated item }]. On phones each row stacks, "now" above "with".
export default function BeforeAfter({ rows, withLabel }) {
  const cell = "block align-top md:table-cell";
  const phoneLabel = "note block md:hidden";
  return (
    <table className="block w-full border-separate border-spacing-0 text-left md:table md:table-fixed">
      <thead className="max-md:hidden">
        <tr>
          <th scope="col" className="section-title w-2/5 pb-3">Project now</th>
          <th scope="col" className="section-title pb-3">{withLabel}</th>
        </tr>
      </thead>
      <tbody className="block space-y-6 md:table-row-group">
        {rows.map(({ now, added }) => (
          <tr key={added.id} className="block space-y-2 md:table-row">
            <td className={`${cell} border-rule md:border-t md:py-4 md:pr-6`}>
              <span className={phoneLabel}>Project now</span>
              <span className={`break-words ${now ? "font-medium" : "text-ink-mute"}`}>{now ?? "Not in the project"}</span>
            </td>
            <td className={`${cell} border-rule md:border-t md:py-2`}>
              <span className={phoneLabel}>{withLabel}</span>
              <div className="space-y-1 rounded-control border-[1.5px] border-dashed border-ink px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                  <span className="font-semibold break-words">{added.title}</span>
                  <StatusLabel status="proposed" />
                </div>
                {added.question && <p className="text-base break-words text-ink-soft">{added.question.text}</p>}
                {added.answer && <p className="text-base break-words">Client's answer, recorded by you: {added.answer}</p>}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
