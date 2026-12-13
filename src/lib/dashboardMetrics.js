// Pure functions that turn the loaded use cases into dashboard numbers.
// Each use case: { status, ai_tool, hours_saved_per_week, departments: { name } }
// Add new metrics with the new-dashboard-card skill (.claude/skills/new-dashboard-card).
import { AI_TOOLS, STATUSES } from '../constants'

export const hours = (uc) => Number(uc.hours_saved_per_week) || 0
const isInUse = (uc) => uc.status === 'In use'

export function sortByValueDesc(rows) {
  return [...rows].sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
}

// Total hours saved per week, counting only use cases with status "In use".
export function totalHoursInUse(useCases) {
  return useCases.filter(isInUse).reduce((sum, uc) => sum + hours(uc), 0)
}

// Number of use cases per status (every status listed, 0 if none), in workflow order.
export function countByStatus(useCases) {
  return STATUSES.map((status) => ({
    label: status,
    value: useCases.filter((uc) => uc.status === status).length,
  }))
}

// Hours saved per week by department, counting only use cases with status "In use".
export function hoursInUseByDepartment(useCases) {
  const totals = {}
  for (const uc of useCases) {
    const name = uc.departments?.name ?? 'Unknown'
    totals[name] ??= 0
    if (isInUse(uc)) totals[name] += hours(uc)
  }
  return sortByValueDesc(Object.entries(totals).map(([label, value]) => ({ label, value })))
}

// Most used AI tools: number of use cases per tool (all statuses, every tool listed).
export function countByAiTool(useCases) {
  return sortByValueDesc(
    AI_TOOLS.map((tool) => ({ label: tool, value: useCases.filter((uc) => uc.ai_tool === tool).length })),
  )
}
