import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import StatCard from '../components/dashboard/StatCard'
import BreakdownTable from '../components/dashboard/BreakdownTable'

// Manager only. All metrics are computed from one query (see src/lib/dashboardMetrics.js).
export default function Dashboard() {
  const [useCases, setUseCases] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    supabase
      .from('use_cases')
      .select('status, ai_tool, hours_saved_per_week, departments(name)')
      .then(({ data, error }) => {
        if (error) setError(error.message)
        setUseCases(data ?? [])
        setLoading(false)
      })
  }, [])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-slate-500">
          How much time AI could save the pharmacovigilance consultation corner, by tool and by department.
          Based on {useCases.length} use case{useCases.length === 1 ? '' : 's'}.
        </p>
      </div>

      {error && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      {loading ? (
        <p className="text-slate-500">Loading…</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* CARDS */}
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {/* BREAKDOWNS */}
          </div>
        </>
      )}
    </div>
  )
}
