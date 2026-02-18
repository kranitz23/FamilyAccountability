# Family Accountability (MVP)

Mobile-first Next.js + Supabase app for family chores, approvals, allowance, and privileges.

## Stack
- Next.js 14 + TypeScript
- TailwindCSS
- Supabase Auth + Postgres

## Features implemented
- Role-based dashboards (`parent`, `kid`)
- Parents create tasks with recurrence (`daily`, `weekly`, `every_x_days`, `one_time`)
- Task instances completion flow (`pending approval` -> `approved/rejected`)
- Kids submit proposed tasks, parents approve/reject
- Weekly allowance model (baseline `$15`, bonus capped `$5`, weekly max `$20`)
- Weekly school check-in (`good`, `warning`, `not_ok`) due Sundays 6pm
- Privileges with lock/unlock explanations
- Parent approvals inbox + weekly summary

## 1) Install dependencies
```bash
npm install
```

## 2) Configure environment
Create `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

## 3) Run SQL migration in Supabase
Run `supabase/migrations/001_init.sql` in the Supabase SQL editor.

## 4) Seed users
Create these users from Supabase Auth (Dashboard or SQL/admin tooling):

- `parent1@family.local` with metadata `{ "role": "parent", "full_name": "Parent1" }`
- `parent2@family.local` with metadata `{ "role": "parent", "full_name": "Parent2" }`
- `milo@family.local` with metadata `{ "role": "kid", "full_name": "Milo" }`
- `liv@family.local` with metadata `{ "role": "kid", "full_name": "Liv" }`

The auth trigger creates corresponding rows in `profiles`.

## 5) Generate weekly rows
Run weekly (e.g., scheduled job every Monday):

```sql
select public.generate_task_instances(current_date, current_date + interval '6 day');
select public.generate_school_checkins(date_trunc('week', current_date)::date);
```

## 6) Run app
```bash
npm run dev
```
Open http://localhost:3000.

## Notes
- Auth uses magic link sign-in.
- The UI is optimized for mobile width (`max-w-md`).
- Allowance and privileges are computed from approved task instances and weekly school status.
