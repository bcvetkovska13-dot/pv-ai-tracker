import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabase'
import StatusBadge from '../components/StatusBadge'
import { STATUSES, formatHours } from '../constants'

const selectClass = 'rounded-md border bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none'

// Manager only: all use cases from all employees, filters, status change and comment.
export default function Review() {
  const [departments, setDepartments] = useState([])
  const [useCases, setUseCases] = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [openId, setOpenId] = useState(null)

  const load = useCallback(async () => {
    setError('')
    const [deps, cases] = await Promise.all([
      supabase.from('departments').select('id, name').order('name'),
      supabase
        .from('use_cases')
        .select('*, departments(name), profiles(full_name)')
        .order('created_at', { ascending: false }),
    ])
    if (deps.error || cases.error) setError((deps.error || cases.error).message)
    setDepartments(deps.data ?? [])
    setUseCases(cases.data ?? [])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const filtered = useMemo(
    () =>
      useCases.filter(
        (uc) =>
          (!statusFilter || uc.status === statusFilter) &&
          (!departmentFilter || uc.department_id === departmentFilter),
      ),
    [useCases, statusFilter, departmentFilter],
  )

  async function saveReview(id, status, comment) {
    const { error } = await supabase
      .from('use_cases')
      .update({ status, manager_comment: comment.trim() || null })
      .eq('id', id)
    if (error) return error.message
    setOpenId(null)
    await load()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Review use cases</h1>
        <p className="text-sm text-slate-500">
          All use cases from all employees. Change the status and leave a short comment for the author.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-white p-4 shadow-sm">
        <label className="block">
          <span className="block text-xs font-semibold uppercase text-slate-500">Status</span>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={selectClass}>
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="block text-xs font-semibold uppercase text-slate-500">Department</span>
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className={selectClass}
          >
            <option value="">All departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        {(statusFilter || departmentFilter) && (
          <button
            onClick={() => {
              setStatusFilter('')
              setDepartmentFilter('')
            }}
            className="rounded-md border px-3 py-2 text-sm hover:bg-slate-100"
          >
            Clear filters
          </button>
        )}
        <span className="ml-auto text-sm text-slate-500">
          Showing {filtered.length} of {useCases.length}
        </span>
      </div>

      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {loading ? (
        <p className="text-slate-500">Loading…</p>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-white p-8 text-center text-slate-500">
          No use cases match these filters.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Author</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">AI tool</th>
                <th className="px-4 py-3 text-right">Hours / week</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((uc) => (
                <ReviewRow
                  key={uc.id}
                  uc={uc}
                  open={openId === uc.id}
                  onToggle={() => setOpenId(openId === uc.id ? null : uc.id)}
                  onSave={saveReview}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function ReviewRow({ uc, open, onToggle, onSave }) {
  const [status, setStatus] = useState(uc.status)
  const [comment, setComment] = useState(uc.manager_comment ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setStatus(uc.status)
    setComment(uc.manager_comment ?? '')
    setError('')
  }, [uc, open])

  async function handleSave(e) {
    e.preventDefault()
    setBusy(true)
    const err = await onSave(uc.id, status, comment)
    setBusy(false)
    if (err) setError(err)
  }

  return (
    <>
      <tr className="border-b last:border-0 hover:bg-slate-50">
        <td className="px-4 py-3">
          <span className="font-medium">{uc.title}</span>
          {uc.manager_comment && (
            <p className="mt-1 text-xs text-amber-800">💬 {uc.manager_comment}</p>
          )}
        </td>
        <td className="px-4 py-3">{uc.profiles?.full_name || '—'}</td>
        <td className="px-4 py-3">{uc.departments?.name ?? '—'}</td>
        <td className="px-4 py-3">{uc.ai_tool}</td>
        <td className="px-4 py-3 text-right">{formatHours(uc.hours_saved_per_week)}</td>
        <td className="px-4 py-3">
          <StatusBadge status={uc.status} />
        </td>
        <td className="whitespace-nowrap px-4 py-3 text-right">
          <button onClick={onToggle} className="rounded border px-2.5 py-1 hover:bg-slate-100">
            {open ? 'Close' : 'Review'}
          </button>
        </td>
      </tr>
      {open && (
        <tr className="border-b bg-teal-50/40">
          <td colSpan={7} className="px-6 py-4">
            <p className="mb-3 whitespace-pre-line text-sm">
              <span className="font-semibold">Problem it solves:</span> {uc.problem}
            </p>
            <form onSubmit={handleSave} className="flex flex-wrap items-start gap-3">
              <label className="block">
                <span className="block text-xs font-semibold uppercase text-slate-500">Status</span>
                <select value={status} onChange={(e) => setStatus(e.target.value)} className={selectClass}>
                  {STATUSES.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </label>
              <label className="block min-w-64 flex-1">
                <span className="block text-xs font-semibold uppercase text-slate-500">Manager comment</span>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Short feedback for the author (optional)"
                  className="w-full rounded-md border bg-white px-3 py-2 text-sm focus:border-teal-600 focus:outline-none"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="mt-4 rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
              >
                {busy ? 'Saving…' : 'Save review'}
              </button>
            </form>
            {error && <p className="mt-2 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
          </td>
        </tr>
      )}
    </>
  )
}
