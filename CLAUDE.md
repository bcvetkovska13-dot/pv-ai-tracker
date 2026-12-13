# PV-AI Tracker

AI Use-Case Tracker (AI Implementers Academy homework), themed for pharmacovigilance.
Employees log proposed AI use cases for a pharmacovigilance consultation corner; a manager
(the supervising body, e.g. a pharmacy faculty) reviews them and sees a dashboard of hours saved.
This is an **academic project**: never present it as an official app of MALMED or any real agency,
and never use real patient data in sample data.

The grade is pass/fail on the live Netlify URL, so the spec's required features, table/column names,
AI-tool list and statuses must not change. Theme only through names, departments and sample data.

## Stack
- Vite + React (JavaScript, no TypeScript) + react-router-dom
- Tailwind CSS v4 via `@tailwindcss/vite` (`src/index.css` contains `@import "tailwindcss";`)
- Supabase (Auth with email + password, Postgres, Row Level Security) via `@supabase/supabase-js`
- Hosting: Netlify, auto-deploy from `main` on GitHub
- UI language: English (matches the spec and the grader's checklist)

## Commands
- `npm install` – install dependencies
- `npm run dev` – run locally on http://localhost:5173 (needs `.env`)
- `npm run build` – production build into `dist/` (Netlify publish directory)
- `npm run preview` – serve the production build locally

## Folder structure
```
CLAUDE.md
.env.example          variable names only, no values
public/_redirects     "/* /index.html 200" so refreshing any route does not 404 on Netlify
src/
  main.jsx            React entry, BrowserRouter
  App.jsx             routes + layout (footer with GitHub link)
  index.css           Tailwind import
  lib/supabase.js     the single Supabase client (anon key only)
  pages/              one component per page (Login, Signup, MyUseCases, Review, Dashboard)
  components/         shared UI pieces
supabase/
  migrations/         SQL for schema, triggers and RLS policies (numbered, run in SQL editor)
  seed.sql            sample data (10+ use cases, 3+ departments)
.claude/skills/       custom project skills
```

## Data model (Supabase, schema `public`) – names are fixed by the spec
- `departments`: id uuid PK, name text
- `profiles`: id uuid PK → auth.users, full_name text, department_id uuid → departments,
  role text ('employee' | 'manager', default 'employee'), created_at timestamptz default now()
- `use_cases`: id uuid PK, user_id uuid → profiles, title text (required), problem text (required),
  ai_tool text ('ChatGPT' | 'Claude' | 'Copilot' | 'Gemini' | 'Other'), department_id uuid → departments,
  hours_saved_per_week numeric (>= 0), status text ('Idea' | 'Testing' | 'In use' | 'Rejected', default 'Idea'),
  manager_comment text (optional), created_at timestamptz default now(), updated_at timestamptz (updated on every change)

Departments (themed): Patient consultations, Healthcare professional consultations,
Report assessment, Education and awareness, Supervision and quality.

## App structure (current)
- `src/config.js` – app name, GitHub URL, demo manager credentials shown on the login page
- `src/lib/AuthContext.jsx` – session + profile (role) for the whole app, `useAuth()`
- `src/components/ProtectedRoute.jsx` – redirects to /login when logged out; `managerOnly` sends employees home
- `src/components/Layout.jsx` – header nav (Review/Dashboard only for managers), logout, footer with GitHub link
- Routes: `/login`, `/signup`, `/` (My use cases), later `/review`, `/dashboard` (manager only)
- Sign-up collects full name, email, password (sent as `full_name` metadata; the DB trigger creates the profile).
  Departments are chosen per use case, not at sign-up (departments are readable only when logged in).
- `src/pages/Review.jsx` – manager review: all use cases with author, filters, status + comment
- `src/pages/Dashboard.jsx` – manager dashboard; metrics in `src/lib/dashboardMetrics.js`,
  UI blocks in `src/components/dashboard/` (StatCard, BreakdownTable)
- `*.local.md` files hold local test-account notes and are git-ignored.

## Custom skills
- `.claude/skills/new-dashboard-card/SKILL.md` – how to add a dashboard number/card/table
  (`/new-dashboard-card <metric>`). Use it for every new dashboard metric.

## Roles
- Employee: sign up, log in, CRUD only their own use cases, sees status + manager comment but cannot change them.
- Manager: everything above + sees all use cases (with author name), filters by status/department,
  changes status, writes manager_comment, sees the dashboard. Role is set by hand in the Supabase dashboard only.

## Rules Claude Code must follow
1. Security lives in the database (RLS + triggers), never only in the frontend. Hiding a button is not security.
2. RLS is enabled on every table. Employees only see/modify their own use cases.
3. A trigger blocks non-managers from changing `status` / `manager_comment`, and blocks anyone from changing their own `role`.
   New profiles always get role `employee` (created by a trigger on auth.users).
4. Frontend uses only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. The service_role / secret key never goes
   into code, the repo or Netlify.
5. `.env` is never committed. Keep `.env.example` in sync when adding variables.
6. Every DB change is a new numbered SQL file in `supabase/migrations/` (never edit an already-applied one).
7. Each feature is built on its own branch (`feature/<name>`) and merged into `main` via a GitHub pull request.
   `main` must always build (`npm run build`) and be deployable.
8. Commit often with messages that say what changed.
9. Keep it simple: plain React state + supabase-js, no extra state libraries. Charts are optional.
10. The user is a beginner and speaks Macedonian: explain steps to her in Macedonian, keep code/UI in English.
11. Update this file when the stack, structure or rules change.
