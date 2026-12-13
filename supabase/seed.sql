-- =====================================================================
-- PV-AI Tracker – sample data (fictional, no real patients or cases)
-- Run in the Supabase SQL Editor AFTER the migrations and after these
-- accounts exist (sign up in the app first):
--   * ana.test@pvtracker-demo.com   (fictional employee)
--   * the account with full name 'Bisera Cekovska' (employee)
-- Safe to run more than once: rows with the same title are skipped.
-- The SQL editor runs as "postgres", so the status/comment triggers allow it.
-- =====================================================================

-- Give the fictional test employee a realistic name and department.
update public.profiles
set full_name = 'Ana Trajkovska',
    department_id = (select id from public.departments where name = 'Report assessment')
where id = (select id from auth.users where email = 'ana.test@pvtracker-demo.com');

with authors as (
  select
    (select id from auth.users where email = 'ana.test@pvtracker-demo.com') as ana,
    (select id from public.profiles where full_name = 'Bisera Cekovska' limit 1) as bisera
),
data (author, title, problem, ai_tool, department, hours, status, comment, days_ago) as (
  values
  ('ana', 'Suggest MedDRA terms from free-text reports',
   'Reporters describe reactions in their own words. AI proposes the matching MedDRA Preferred Term, the assessor confirms or corrects it.',
   'ChatGPT', 'Report assessment', 6, 'In use', 'Accuracy checked on 50 reports (94%). Keep the human check.', 30),
  ('ana', 'Flag possible duplicate adverse event reports',
   'The same case often arrives from a doctor and a pharmacist. AI compares age, sex, drug, reaction and dates and flags likely duplicates.',
   'Claude', 'Report assessment', 4, 'Testing', 'Run it in parallel with the manual check for one month.', 26),
  ('ana', 'Pre-fill causality assessment worksheet (WHO-UMC)',
   'AI extracts time to onset, dechallenge and rechallenge from the narrative and pre-fills the WHO-UMC worksheet for the assessor.',
   'Claude', 'Report assessment', 3, 'Idea', null, 4),
  ('bisera', 'Check if a reported reaction is listed in the SmPC',
   'For each report AI looks up section 4.8 of the SmPC and says whether the reaction is listed (expected) or not listed (unexpected), with the exact quote.',
   'Gemini', 'Healthcare professional consultations', 5, 'In use', 'Very useful for prioritising unexpected reactions.', 24),
  ('bisera', 'Answer doctors'' questions on drug interactions',
   'Doctors ask whether two medicines interact. AI answers from SmPC section 4.5 and links the source, so the pharmacist only verifies.',
   'Copilot', 'Healthcare professional consultations', 4, 'Testing', 'Add the source section to every answer.', 20),
  ('ana', 'Explain to doctors when and why to report',
   'Short, case-based explanation for doctors: which reactions must be reported (serious, unexpected, new medicines) and how reports lead to safety signals.',
   'ChatGPT', 'Education and awareness', 2, 'In use', null, 18),
  ('bisera', 'Plain-language answers for patients from the PIL',
   'Patients ask if a symptom is a known side effect. AI answers only from the Patient Information Leaflet, in simple words, and always advises to contact a doctor.',
   'Claude', 'Patient consultations', 6, 'Testing', 'Must never give a diagnosis. Review wording with a pharmacist.', 15),
  ('bisera', 'Step-by-step help to fill in the reporting form',
   'Patients give up on the reporting form. A guided AI assistant explains each field and checks that the minimum information is filled in.',
   'Other', 'Patient consultations', 3, 'Idea', null, 3),
  ('ana', 'Monthly summary of questions per medicine',
   'AI groups the questions received in the consultation corner by medicine and reaction, so the supervising body sees early trends.',
   'Gemini', 'Supervision and quality', 5, 'In use', 'Good input for signal detection meetings.', 12),
  ('ana', 'Spot-check AI answers for errors',
   'A second AI model re-checks a random sample of answers against the SmPC/PIL and flags answers that may be wrong for human review.',
   'Claude', 'Supervision and quality', 2, 'Idea', null, 2),
  ('bisera', 'Translate safety leaflets into Albanian',
   'Safety information should reach all patients. AI drafts an Albanian translation of short safety texts, checked by a native-speaking pharmacist.',
   'ChatGPT', 'Education and awareness', 3, 'Rejected', 'Needs a certified translator for official texts.', 9),
  ('bisera', 'Social media posts to raise reporting awareness',
   'AI drafts short posts explaining why reporting side effects matters and how to report, for the faculty and pharmacy pages.',
   'Copilot', 'Education and awareness', 2, 'Idea', null, 1)
)
insert into public.use_cases
  (user_id, title, problem, ai_tool, department_id, hours_saved_per_week, status, manager_comment, created_at, updated_at)
select
  case d.author when 'ana' then a.ana else a.bisera end,
  d.title, d.problem, d.ai_tool,
  (select id from public.departments where name = d.department),
  d.hours, d.status, d.comment,
  now() - make_interval(days => d.days_ago),
  now() - make_interval(days => d.days_ago)
from data d cross join authors a
where not exists (select 1 from public.use_cases u where u.title = d.title)
  and (case d.author when 'ana' then a.ana else a.bisera end) is not null;

-- Quick check: should list 14 use cases (12 sample + 2 created in the app)
select status, count(*) as use_cases, sum(hours_saved_per_week) as hours
from public.use_cases
group by status
order by status;
