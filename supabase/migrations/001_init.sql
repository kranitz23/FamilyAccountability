-- Family Accountability MVP schema
create extension if not exists "pgcrypto";

create type public.user_role as enum ('parent', 'kid');
create type public.task_category as enum ('baseline', 'bonus');
create type public.recurrence_type as enum ('daily', 'weekly', 'every_x_days', 'one_time');
create type public.approval_status as enum ('pending', 'approved', 'rejected');
create type public.school_status as enum ('good', 'warning', 'not_ok');

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role public.user_role not null,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null default '',
  assigned_to uuid not null references public.profiles(id) on delete cascade,
  baseline_or_bonus public.task_category not null,
  dollar_value numeric(6,2) not null check (dollar_value >= 0),
  recurrence_type public.recurrence_type not null,
  every_x_days integer,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  check (
    (recurrence_type <> 'every_x_days')
    or (every_x_days is not null and every_x_days > 0)
  )
);

create table if not exists public.task_instances (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  kid_id uuid not null references public.profiles(id) on delete cascade,
  due_date date not null,
  completed_at timestamptz,
  approval_status public.approval_status not null default 'pending',
  approved_by uuid references public.profiles(id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  unique(task_id, kid_id, due_date)
);

create table if not exists public.proposed_tasks (
  id uuid primary key default gen_random_uuid(),
  kid_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  description text not null default '',
  approval_status public.approval_status not null default 'pending',
  parent_notes text,
  converted_task_id uuid references public.tasks(id),
  created_at timestamptz not null default now()
);

create table if not exists public.school_checkins (
  id uuid primary key default gen_random_uuid(),
  kid_id uuid not null references public.profiles(id) on delete cascade,
  week_start date not null,
  due_at timestamptz not null,
  status public.school_status not null default 'warning',
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now(),
  unique(kid_id, week_start)
);

create table if not exists public.privileges (
  id uuid primary key default gen_random_uuid(),
  kid_id uuid not null references public.profiles(id) on delete cascade,
  week_start date not null,
  friends_unlocked boolean not null,
  screen_time_unlocked boolean not null,
  rides_unlocked boolean not null,
  concerts_unlocked boolean not null,
  explanation jsonb not null,
  created_at timestamptz not null default now(),
  unique(kid_id, week_start)
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  role_text text;
  display_name text;
begin
  role_text := coalesce(new.raw_user_meta_data ->> 'role', 'kid');
  display_name := coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1));

  insert into public.profiles (id, full_name, role)
  values (new.id, display_name, role_text::public.user_role)
  on conflict (id) do update set full_name = excluded.full_name, role = excluded.role;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.generate_task_instances(p_from date, p_to date)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  t record;
  d date;
begin
  for t in
    select * from public.tasks where is_active = true
  loop
    d := p_from;
    while d <= p_to loop
      if t.recurrence_type = 'daily'
         or (t.recurrence_type = 'weekly' and extract(isodow from d) = 1)
         or (t.recurrence_type = 'one_time' and d = p_from)
         or (
            t.recurrence_type = 'every_x_days'
            and t.every_x_days is not null
            and mod((d - p_from), t.every_x_days) = 0
         )
      then
        insert into public.task_instances (task_id, kid_id, due_date)
        values (t.id, t.assigned_to, d)
        on conflict (task_id, kid_id, due_date) do nothing;
      end if;
      d := d + interval '1 day';
    end loop;
  end loop;
end;
$$;

create or replace function public.generate_school_checkins(p_week_start date)
returns void
language sql
security definer
set search_path = public
as $$
  insert into public.school_checkins (kid_id, week_start, due_at)
  select p.id,
         p_week_start,
         (p_week_start + interval '6 day' + interval '18 hour')
  from public.profiles p
  where p.role = 'kid'
  on conflict (kid_id, week_start) do nothing;
$$;

alter table public.profiles enable row level security;
alter table public.tasks enable row level security;
alter table public.task_instances enable row level security;
alter table public.proposed_tasks enable row level security;
alter table public.school_checkins enable row level security;
alter table public.privileges enable row level security;

create policy "profiles selectable by signed-in users"
on public.profiles for select to authenticated
using (true);

create policy "parents manage tasks"
on public.tasks for all to authenticated
using ((select role from public.profiles where id = auth.uid()) = 'parent')
with check ((select role from public.profiles where id = auth.uid()) = 'parent');

create policy "kids read own tasks"
on public.task_instances for select to authenticated
using (kid_id = auth.uid() or (select role from public.profiles where id = auth.uid()) = 'parent');

create policy "kids complete own instances"
on public.task_instances for update to authenticated
using (kid_id = auth.uid() or (select role from public.profiles where id = auth.uid()) = 'parent')
with check (kid_id = auth.uid() or (select role from public.profiles where id = auth.uid()) = 'parent');

create policy "kids submit proposals"
on public.proposed_tasks for insert to authenticated
with check (kid_id = auth.uid());

create policy "view proposals in household"
on public.proposed_tasks for select to authenticated
using (kid_id = auth.uid() or (select role from public.profiles where id = auth.uid()) = 'parent');

create policy "parents moderate proposals"
on public.proposed_tasks for update to authenticated
using ((select role from public.profiles where id = auth.uid()) = 'parent')
with check ((select role from public.profiles where id = auth.uid()) = 'parent');

create policy "parents update school checkins"
on public.school_checkins for all to authenticated
using ((select role from public.profiles where id = auth.uid()) = 'parent' or kid_id = auth.uid())
with check ((select role from public.profiles where id = auth.uid()) = 'parent' or kid_id = auth.uid());

create policy "read privileges"
on public.privileges for select to authenticated
using (kid_id = auth.uid() or (select role from public.profiles where id = auth.uid()) = 'parent');
