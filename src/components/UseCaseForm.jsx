import { useState } from 'react'
import { AI_TOOLS } from '../constants'

const EMPTY = { title: '', problem: '', ai_tool: AI_TOOLS[0], department_id: '', hours_saved_per_week: '' }
const inputClass = 'mt-1 w-full rounded-md border bg-white px-3 py-2 focus:border-teal-600 focus:outline-none'

// Create / edit form. Status and manager comment are never part of it.
export default function UseCaseForm({ departments, initial, onSubmit, onCancel }) {
  const [values, setValues] = useState(() =>
    initial
      ? {
          title: initial.title,
          problem: initial.problem,
          ai_tool: initial.ai_tool,
          department_id: initial.department_id,
          hours_saved_per_week: String(initial.hours_saved_per_week ?? ''),
        }
      : EMPTY,
  )
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function set(field) {
    return (e) => setValues((v) => ({ ...v, [field]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    const hours = Number(values.hours_saved_per_week)
    if (!values.title.trim() || !values.problem.trim()) return setError('Title and problem are required.')
    if (!values.department_id) return setError('Please choose a department.')
    if (values.hours_saved_per_week === '' || Number.isNaN(hours) || hours < 0)
      return setError('Hours saved per week must be 0 or more.')

    setBusy(true)
    const err = await onSubmit({
      title: values.title.trim(),
      problem: values.problem.trim(),
      ai_tool: values.ai_tool,
      department_id: values.department_id,
      hours_saved_per_week: hours,
    })
    setBusy(false)
    if (err) setError(err)
    else if (!initial) setValues(EMPTY)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold">{initial ? 'Edit use case' : 'New use case'}</h2>

      <label className="block">
        <span className="text-sm font-medium">Title *</span>
        <input required value={values.title} onChange={set('title')} className={inputClass} />
      </label>

      <label className="block">
        <span className="text-sm font-medium">Problem it solves *</span>
        <textarea required rows={4} value={values.problem} onChange={set('problem')} className={inputClass} />
      </label>

      <div className="grid gap-4 sm:grid-cols-3">
        <label className="block">
          <span className="text-sm font-medium">AI tool used</span>
          <select value={values.ai_tool} onChange={set('ai_tool')} className={inputClass}>
            {AI_TOOLS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-sm font-medium">Department</span>
          <select required value={values.department_id} onChange={set('department_id')} className={inputClass}>
            <option value="">Choose…</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="text-sm font-medium">Hours saved per week</span>
          <input
            type="number"
            min="0"
            step="0.5"
            required
            value={values.hours_saved_per_week}
            onChange={set('hours_saved_per_week')}
            className={inputClass}
          />
        </label>
      </div>

      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="rounded-md bg-teal-700 px-4 py-2 font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          {busy ? 'Saving…' : initial ? 'Save changes' : 'Add use case'}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-md border px-4 py-2 font-medium hover:bg-slate-100">
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}
