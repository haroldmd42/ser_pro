-- Migration: ntfy Phone Push Notifications for Pending Academic Tasks
-- Project: ldbasfdakhnqaigfixdy

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

alter table public.uni_profiles
  add column if not exists ntfy_enabled boolean not null default false,
  add column if not exists ntfy_topic text not null default '' check (
    ntfy_topic = '' or ntfy_topic ~ '^[A-Za-z0-9_-]{6,64}$'
  ),
  add column if not exists ntfy_days_before integer not null default 3 check (
    ntfy_days_before >= 1 and ntfy_days_before <= 14
  ),
  add column if not exists ntfy_notify_hour integer not null default 8 check (
    ntfy_notify_hour >= 0 and ntfy_notify_hour <= 23
  ),
  add column if not exists ntfy_timezone text not null default 'America/Bogota' check (
    char_length(ntfy_timezone) between 1 and 64
  );

create table if not exists public.uni_task_notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id uuid not null references public.uni_tasks(id) on delete cascade,
  notified_on date not null,
  days_remaining integer not null,
  channel text not null default 'ntfy' check (channel in ('ntfy')),
  status text not null default 'sent' check (status in ('sent', 'failed')),
  error_message text,
  sent_at timestamptz not null default timezone('utc'::text, now()),
  constraint uni_task_notifications_task_day_channel_unique unique (task_id, notified_on, channel)
);

create index if not exists uni_task_notifications_user_sent_idx
  on public.uni_task_notifications(user_id, sent_at desc);

create index if not exists uni_task_notifications_task_id_idx
  on public.uni_task_notifications(task_id);

create index if not exists uni_tasks_pending_due_date_idx
  on public.uni_tasks(user_id, due_date)
  where status = 'pending' and due_date is not null;

create index if not exists uni_profiles_ntfy_enabled_idx
  on public.uni_profiles(id)
  where ntfy_enabled = true;

alter table public.uni_task_notifications enable row level security;

grant select on public.uni_task_notifications to authenticated;

do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'uni_task_notifications'
      and policyname = 'uni_task_notifications_select_own'
  ) then
    create policy "uni_task_notifications_select_own"
      on public.uni_task_notifications
      for select
      to authenticated
      using ((select auth.uid()) = user_id);
  end if;
end
$$;

do $$
begin
  if not exists (select 1 from vault.secrets where name = 'project_url') then
    perform vault.create_secret('https://ldbasfdakhnqaigfixdy.supabase.co', 'project_url');
  end if;
  if not exists (select 1 from vault.secrets where name = 'ntfy_cron_secret') then
    perform vault.create_secret(encode(extensions.gen_random_bytes(32), 'hex'), 'ntfy_cron_secret');
  end if;
end
$$;

create or replace function public.verify_ntfy_cron_secret(candidate text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  expected text;
begin
  if candidate is null or candidate = '' then
    return false;
  end if;

  select decrypted_secret
    into expected
    from vault.decrypted_secrets
   where name = 'ntfy_cron_secret'
   limit 1;

  if expected is null or expected = '' then
    return false;
  end if;

  return extensions.digest(candidate, 'sha256') = extensions.digest(expected, 'sha256');
end;
$$;

revoke all on function public.verify_ntfy_cron_secret(text) from public;
revoke all on function public.verify_ntfy_cron_secret(text) from anon;
revoke all on function public.verify_ntfy_cron_secret(text) from authenticated;
grant execute on function public.verify_ntfy_cron_secret(text) to service_role;
