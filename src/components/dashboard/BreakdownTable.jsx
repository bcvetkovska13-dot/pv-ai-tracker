// A small "label → value" table with a proportional bar. rows: [{ label, value }]
export default function BreakdownTable({ title, rows, valueLabel = 'Value', format = (v) => v, hint }) {
  const max = Math.max(0, ...rows.map((r) => r.value))
  return (
    <div className="rounded-xl border bg-white p-5 shadow-sm">
      <h2 className="font-semibold">{title}</h2>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-slate-400">No data yet.</p>
      ) : (
        <table className="mt-3 w-full text-sm">
          <thead className="text-xs uppercase text-slate-500">
            <tr>
              <th className="pb-2 text-left font-semibold"></th>
              <th className="pb-2 text-right font-semibold">{valueLabel}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-t">
                <td className="py-2 pr-3">
                  <div>{r.label}</div>
                  <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                    <div
                      className="h-1.5 rounded-full bg-teal-600"
                      style={{ width: max ? `${(r.value / max) * 100}%` : 0 }}
                    />
                  </div>
                </td>
                <td className="py-2 text-right font-semibold tabular-nums">{format(r.value)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
