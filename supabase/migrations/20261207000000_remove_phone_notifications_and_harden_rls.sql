-- Migration: Remove phone notifications (Telegram, WhatsApp, ntfy) and harden RLS privileges
-- Project: ldbasfdakhnqaigfixdy

do $$
declare
  existing_job_id bigint;
begin
  if to_regclass('cron.job') is not null then
    select jobid into existing_job_id
      from cron.job
     where jobname = 'vertice-ntfy-pending-tasks'
     limit 1;

    if existing_job_id is not null then
      perform cron.unschedule(existing_job_id);
    end if;
  end if;
end
$$;

drop function if exists public.verify_ntfy_cron_secret(text);

do $$
begin
  if to_regclass('vault.secrets') is not null then
    delete from vault.secrets where name in ('ntfy_cron_secret', 'project_url');
  end if;
end
$$;

drop table if exists public.uni_task_notifications cascade;

drop index if exists public.uni_profiles_ntfy_enabled_idx;

alter table public.uni_profiles
  drop column if exists ntfy_enabled,
  drop column if exists notify_channel,
  drop column if exists ntfy_topic,
  drop column if exists ntfy_server_url,
  drop column if exists telegram_bot_token,
  drop column if exists telegram_chat_id,
  drop column if exists whatsapp_phone,
  drop column if exists whatsapp_apikey,
  drop column if exists ntfy_days_before,
  drop column if exists ntfy_notify_hour,
  drop column if exists ntfy_notify_minute,
  drop column if exists ntfy_timezone;

-- Enforce strict Row-Level Security and least-privilege SQL grants on all portal tables
alter table public.uni_profiles enable row level security;
alter table public.uni_profiles force row level security;
alter table public.uni_semesters enable row level security;
alter table public.uni_semesters force row level security;
alter table public.uni_subjects enable row level security;
alter table public.uni_subjects force row level security;
alter table public.uni_tasks enable row level security;
alter table public.uni_tasks force row level security;

revoke all on public.uni_profiles from public, anon;
revoke all on public.uni_semesters from public, anon;
revoke all on public.uni_subjects from public, anon;
revoke all on public.uni_tasks from public, anon;

revoke truncate, trigger, references on public.uni_profiles from authenticated;
revoke truncate, trigger, references on public.uni_semesters from authenticated;
revoke truncate, trigger, references on public.uni_subjects from authenticated;
revoke truncate, trigger, references on public.uni_tasks from authenticated;
