// Pure functions that turn the loaded use cases into dashboard numbers.
// Each use case: { status, ai_tool, hours_saved_per_week, departments: { name } }
// Add new metrics with the new-dashboard-card skill (.claude/skills/new-dashboard-card).

export const hours = (uc) => Number(uc.hours_saved_per_week) || 0

export function sortByValueDesc(rows) {
  return [...rows].sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
}
