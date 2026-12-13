import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import StatCard from '../components/dashboard/StatCard'
import BreakdownTable from '../components/dashboard/BreakdownTable'
import { formatHours } from '../constants'
import { countByAiTool, countByStatus, hoursInUseByDepartment, totalHoursInUse } from '../lib/dashboardMetrics'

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

  const statusRows = countByStatus(useCases)
  const toolRows = countByAiTool(useCases)
  const topTool = toolRows[0]
  const inUseCount = statusRows.find((r) => r.label === 'In use')?.value ?? 0
  const ideaCount = statusRows.find((r) => r.label === 'Idea')?.value ?? 0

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
            <StatCard
              label="Hours saved per week"
              value={formatHours(totalHoursInUse(useCases))}
              hint="Only use cases with status In use"
            />
            <StatCard label="Use cases in use" value={inUseCount} hint={`of ${useCases.length} use cases in total`} />
            <StatCard label="Waiting for review" value={ideaCount} hint="Use cases with status Idea" />
            <StatCard
              label="Most used AI tool"
              value={topTool && topTool.value > 0 ? topTool.label : '—'}
              hint={topTool && topTool.value > 0 ? `${topTool.value} use case${topTool.value === 1 ? '' : 's'}` : 'No use cases yet'}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {/* BREAKDOWNS */}
            <BreakdownTable title="Use cases per status" valueLabel="Use cases" rows={statusRows} />
            <BreakdownTable
              title="Hours saved per week by department"
              hint="Only use cases with status In use"
              valueLabel="Hours / week"
              rows={hoursInUseByDepartment(useCases)}
              format={formatHours}
            />
            <BreakdownTable title="Most used AI tools" valueLabel="Use cases" rows={toolRows} />
          </div>
        </>
      )}
    </div>
  )
}
