-- Migration: Schedule hourly pg_cron job for ntfy pending-task notifications
-- Runs every hour on the hour; the Edge Function respects each user's preferred local hour and deduplicates per day.

do $$
declare
  existing_job_id bigint;
begin
  select jobid into existing_job_id
    from cron.job
   where jobname = 'vertice-ntfy-pending-tasks'
   limit 1;

  if existing_job_id is not null then
    perform cron.unschedule(existing_job_id);
  end if;
end
$$;

select cron.schedule(
  'vertice-ntfy-pending-tasks',
  '0 * * * *',
  $$
  select
    net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url' limit 1) || '/functions/v1/notify-pending-tasks',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'ntfy_cron_secret' limit 1)
      ),
      body := '{"mode":"cron"}'::jsonb,
      timeout_milliseconds := 15000
    ) as request_id;
  $$
);
