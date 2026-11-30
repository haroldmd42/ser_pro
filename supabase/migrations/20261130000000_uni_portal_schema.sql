-- Migration: University Academic & Task Management Schema
-- Project: ldbasfdakhnqaigfixdy

create table if not exists public.uni_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  university text not null default '',
  career text not null default '',
  semester text not null default '2026-2',
  grading_scale numeric(5,2) not null default 5.00 check (grading_scale > 0),
  passing_grade numeric(5,2) not null default 3.00 check (passing_grade >= 0),
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.uni_subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  code text not null default '',
  professor text not null default '',
  credits integer not null default 3 check (credits >= 0 and credits <= 30),
  semester text not null default '2026-2',
  color_tag text not null default '#FF6B4A',
  target_grade numeric(5,2) not null default 4.00 check (target_grade >= 0),
  corte_1_weight numeric(5,2) not null default 30.00 check (corte_1_weight >= 0 and corte_1_weight <= 100),
  corte_2_weight numeric(5,2) not null default 30.00 check (corte_2_weight >= 0 and corte_2_weight <= 100),
  corte_3_weight numeric(5,2) not null default 40.00 check (corte_3_weight >= 0 and corte_3_weight <= 100),
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.uni_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid not null references public.uni_subjects(id) on delete cascade,
  corte text not null default 'corte_1' check (corte in ('corte_1', 'corte_2', 'corte_3')),
  corte_weight_percent numeric(5,2) not null default 30.00 check (corte_weight_percent > 0 and corte_weight_percent <= 100),
  title text not null,
  description text not null default '',
  task_type text not null default 'taller' check (
    task_type in ('parcial', 'quiz', 'trabajo_final', 'proyecto', 'taller', 'laboratorio', 'exposicion', 'otro')
  ),
  status text not null default 'pending' check (
    status in ('pending', 'in_progress', 'completed')
  ),
  priority text not null default 'medium' check (
    priority in ('low', 'medium', 'high', 'urgent')
  ),
  due_date timestamptz,
  completed_at timestamptz,
  grade numeric(5,2) check (grade is null or grade >= 0),
  max_grade numeric(5,2) not null default 5.00 check (max_grade > 0),
  weight_percent numeric(5,2) check (weight_percent is null or (weight_percent >= 0 and weight_percent <= 100)),
  feedback_notes text not null default '',
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists uni_subjects_user_id_idx on public.uni_subjects(user_id);
create index if not exists uni_tasks_user_id_idx on public.uni_tasks(user_id);
create index if not exists uni_tasks_subject_id_idx on public.uni_tasks(subject_id);
create index if not exists uni_tasks_user_status_idx on public.uni_tasks(user_id, status);

alter table public.uni_profiles enable row level security;
alter table public.uni_subjects enable row level security;
alter table public.uni_tasks enable row level security;

grant select, insert, update, delete on public.uni_profiles to authenticated;
grant select, insert, update, delete on public.uni_subjects to authenticated;
grant select, insert, update, delete on public.uni_tasks to authenticated;

create policy "uni_profiles_select_own" on public.uni_profiles
  for select to authenticated using ((select auth.uid()) = id);
create policy "uni_profiles_insert_own" on public.uni_profiles
  for insert to authenticated with check ((select auth.uid()) = id);
create policy "uni_profiles_update_own" on public.uni_profiles
  for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy "uni_profiles_delete_own" on public.uni_profiles
  for delete to authenticated using ((select auth.uid()) = id);

create policy "uni_subjects_select_own" on public.uni_subjects
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "uni_subjects_insert_own" on public.uni_subjects
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "uni_subjects_update_own" on public.uni_subjects
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "uni_subjects_delete_own" on public.uni_subjects
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "uni_tasks_select_own" on public.uni_tasks
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "uni_tasks_insert_own" on public.uni_tasks
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "uni_tasks_update_own" on public.uni_tasks
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "uni_tasks_delete_own" on public.uni_tasks
  for delete to authenticated using ((select auth.uid()) = user_id);
