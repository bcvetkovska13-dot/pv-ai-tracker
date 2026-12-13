import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/AuthContext'
import UseCaseForm from '../components/UseCaseForm'
import StatusBadge from '../components/StatusBadge'
import { formatHours } from '../constants'

export default function MyUseCases() {
  const { user, profile } = useAuth()
  const [departments, setDepartments] = useState([])
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState(null) // use case being edited
  const [expanded, setExpanded] = useState(null) // id of the row showing details

  const load = useCallback(async () => {
    setError('')
    const [deps, cases] = await Promise.all([
      supabase.from('departments').select('id, name').order('name'),
      // Only the logged-in user's own use cases (managers see everyone's on the Review page).
      supabase
        .from('use_cases')
        .select('*, departments(name)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false }),
    ])
    if (deps.error || cases.error) setError((deps.error || cases.error).message)
    setDepartments(deps.data ?? [])
    setUseCases(cases.data ?? [])
    setLoading(false)
  }, [user.id])

  useEffect(() => {
    load()
  }, [load])

  async function createUseCase(values) {
    // status and manager_comment are not sent: the database sets status = 'Idea'.
    const { error } = await supabase.from('use_cases').insert({ ...values, user_id: user.id })
    if (error) return error.message
    setShowForm(false)
    await load()
  }

  async function updateUseCase(values) {
    const { error } = await supabase.from('use_cases').update(values).eq('id', editing.id)
    if (error) return error.message
    setEditing(null)
    await load()
  }

  async function deleteUseCase(uc) {
    if (!window.confirm(`Delete "${uc.title}"? This cannot be undone.`)) return
    const { error } = await supabase.from('use_cases').delete().eq('id', uc.id)
    if (error) return setError(error.message)
    await load()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">My use cases</h1>
          <p className="text-sm text-slate-500">
            Welcome, {profile?.full_name || user.email}. Log the ways AI could support the pharmacovigilance
            consultation corner.
          </p>
        </div>
        {!showForm && !editing && (
          <button
            onClick={() => setShowForm(true)}
            className="rounded-md bg-teal-700 px-4 py-2 font-semibold text-white hover:bg-teal-800"
          >
            + New use case
          </button>
        )}
      </div>

      {showForm && (
        <UseCaseForm departments={departments} onSubmit={createUseCase} onCancel={() => setShowForm(false)} />
      )}
      {editing && (
        <UseCaseForm
          key={editing.id}
          departments={departments}
          initial={editing}
          onSubmit={updateUseCase}
          onCancel={() => setEditing(null)}
        />
      )}

      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {loading ? (
        <p className="text-slate-500">Loading…</p>
      ) : useCases.length === 0 ? (
        <div className="rounded-xl border border-dashed bg-white p-8 text-center text-slate-500">
          You have no use cases yet. Click <strong>+ New use case</strong> to add your first one.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">AI tool</th>
                <th className="px-4 py-3 text-right">Hours / week</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {useCases.map((uc) => (
                <UseCaseRow
                  key={uc.id}
                  uc={uc}
                  open={expanded === uc.id}
                  onToggle={() => setExpanded(expanded === uc.id ? null : uc.id)}
                  onEdit={() => {
                    setShowForm(false)
                    setEditing(uc)
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  onDelete={() => deleteUseCase(uc)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function UseCaseRow({ uc, open, onToggle, onEdit, onDelete }) {
  return (
    <>
      <tr className="border-b last:border-0 hover:bg-slate-50">
        <td className="px-4 py-3">
          <button onClick={onToggle} className="text-left font-medium text-slate-800 hover:text-teal-700">
            {open ? '▾' : '▸'} {uc.title}
          </button>
          {uc.manager_comment && (
            <p className="mt-1 pl-4 text-xs text-amber-800">
              💬 <span className="font-semibold">Manager:</span> {uc.manager_comment}
            </p>
          )}
        </td>
        <td className="px-4 py-3">{uc.ai_tool}</td>
        <td className="px-4 py-3 text-right">{formatHours(uc.hours_saved_per_week)}</td>
        <td className="px-4 py-3">
          <StatusBadge status={uc.status} />
        </td>
        <td className="whitespace-nowrap px-4 py-3 text-right">
          <button onClick={onEdit} className="mr-2 rounded border px-2.5 py-1 hover:bg-slate-100">
            Edit
          </button>
          <button onClick={onDelete} className="rounded border border-rose-200 px-2.5 py-1 text-rose-700 hover:bg-rose-50">
            Delete
          </button>
        </td>
      </tr>
      {open && (
        <tr className="border-b bg-slate-50/60">
          <td colSpan={5} className="space-y-2 px-6 py-4 text-sm">
            <p>
              <span className="font-semibold">Department:</span> {uc.departments?.name ?? '—'}
            </p>
            <p className="whitespace-pre-line">
              <span className="font-semibold">Problem it solves:</span> {uc.problem}
            </p>
            <p>
              <span className="font-semibold">Manager comment:</span>{' '}
              {uc.manager_comment ? (
                <span className="text-amber-800">{uc.manager_comment}</span>
              ) : (
                <span className="text-slate-400">No comment yet</span>
              )}
            </p>
            <p className="text-xs text-slate-400">
              Created {new Date(uc.created_at).toLocaleDateString()} · Updated{' '}
              {new Date(uc.updated_at).toLocaleDateString()}
            </p>
          </td>
        </tr>
      )}
    </>
  )
}
