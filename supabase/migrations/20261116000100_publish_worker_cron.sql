-- Schedules the publish-worker Edge Function every minute.
--
-- Before running this migration, store two secrets in Supabase Vault
-- (Dashboard -> Project Settings -> Vault, or SQL):
--
--   select vault.create_secret('https://<project-ref>.supabase.co/functions/v1/publish-worker', 'publish_worker_url');
--   select vault.create_secret('<same value as WORKER_SECRET>', 'publish_worker_secret');

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'postly-publish-worker',
  '* * * * *',
  $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'publish_worker_url'),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-worker-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'publish_worker_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 5000
  );
  $$
);

-- Housekeeping: drop expired OAuth states hourly.
select cron.schedule(
  'postly-oauth-state-cleanup',
  '0 * * * *',
  $$ delete from public.oauth_states where expires_at < now(); $$
);
