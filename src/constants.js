// Fixed lists from the project spec – keep in sync with the CHECK constraints in the database.
export const AI_TOOLS = ['ChatGPT', 'Claude', 'Copilot', 'Gemini', 'Other']
export const STATUSES = ['Idea', 'Testing', 'In use', 'Rejected']

export const STATUS_STYLES = {
  Idea: 'bg-sky-100 text-sky-800',
  Testing: 'bg-amber-100 text-amber-800',
  'In use': 'bg-emerald-100 text-emerald-800',
  Rejected: 'bg-rose-100 text-rose-800',
}

export function formatHours(value) {
  const n = Number(value) || 0
  return Number.isInteger(n) ? String(n) : n.toFixed(1)
}
