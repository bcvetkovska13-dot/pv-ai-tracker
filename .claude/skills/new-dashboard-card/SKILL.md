---
name: new-dashboard-card
description: Add a new number, card or breakdown table to the manager Dashboard of PV-AI Tracker following the project's conventions. Use when asked to add a dashboard metric, KPI, card or "number" (e.g. "add total hours saved", "show use cases per status").
---

# New dashboard card (PV-AI Tracker)

Add one dashboard metric per request. The argument describes the metric, e.g.
`/new-dashboard-card Total hours saved per week (In use only)`. If several metrics are given, repeat the
steps below for each one.

## Where things live
- Page: `src/pages/Dashboard.jsx` (manager only, route `/dashboard`, wrapped in `<ProtectedRoute managerOnly>`).
- Building blocks: `src/components/dashboard/StatCard.jsx` (one big number) and
  `src/components/dashboard/BreakdownTable.jsx` (a small table of label → value rows with a bar).
- Calculations: `src/lib/dashboardMetrics.js` – pure functions that take the loaded `useCases` array
  (each row has `status`, `ai_tool`, `hours_saved_per_week`, `departments.name`) and return a number or
  `[{ label, value }]` sorted by value descending.
- Shared lists and formatting: `src/constants.js` (`STATUSES`, `AI_TOOLS`, `formatHours`).

## Rules
1. **No new database queries.** The page already loads all use cases once (managers can read all rows through RLS).
   Compute every metric in `dashboardMetrics.js` from that array.
2. **Hours saved count only use cases with status `In use`** unless the request explicitly says otherwise. Say so
   in the card's hint text, e.g. "Only use cases with status In use".
3. Numeric fields come from Postgres `numeric` and may arrive as strings: always `Number(x) || 0`.
4. Breakdowns over a fixed list (statuses, AI tools) must include every item of the list, with 0 for missing ones,
   so the manager sees the full picture. Breakdowns by department use the department names present in the data.
5. Format hours with `formatHours()`. Card values are short; put explanations in `hint`.
6. Place cards in the `{/* CARDS */}` grid and tables in the `{/* BREAKDOWNS */}` grid of `Dashboard.jsx`.
   Keep the existing Tailwind look (white rounded-xl cards, teal accents). Charts are optional – do not add a chart library.
7. Never trust the frontend for security: the dashboard only *reads*; nothing here writes to the database.

## Steps
1. Add a pure function in `src/lib/dashboardMetrics.js` with a one-line comment saying what it counts.
2. Render it in `src/pages/Dashboard.jsx` with `StatCard` (single number) or `BreakdownTable` (list).
3. Run `npm run build` (on Windows PowerShell: `npm.cmd run build`) and fix any error.
4. Check the numbers against the data: in the Supabase SQL editor, the matching query should give the same result, e.g.
   `select sum(hours_saved_per_week) from use_cases where status = 'In use';`
5. Commit on the current `feature/*` branch with a message like `Dashboard: add <metric>`.
6. If the metric introduces a new rule or file, update the "App structure" section of `CLAUDE.md`.
