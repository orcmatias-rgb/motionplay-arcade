-- After deployment, replace the placeholders and run this ONCE in the SQL editor.
-- Use a separate secret key for cleanup, then store the same value as CLEANUP_SECRET
-- in the Edge Function secrets. Do not commit the filled-in version.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
create extension if not exists supabase_vault with schema vault;
select vault.create_secret('https://zvfjwlkuehxilhvpbdtj.supabase.co', 'motionplay_project_url');
select vault.create_secret('REPLACE_WITH_CLEANUP_SECRET', 'motionplay_cleanup_secret');

select cron.schedule('motionplay-expired-photos', '*/15 * * * *', $$
  do $job$
  declare
    ts text := extract(epoch from now())::bigint::text;
    secret text := (select decrypted_secret from vault.decrypted_secrets where name = 'motionplay_cleanup_secret');
  begin
    perform net.http_post(
      url := (select decrypted_secret from vault.decrypted_secrets where name = 'motionplay_project_url') || '/functions/v1/hyper-processor/cleanup',
      headers := jsonb_build_object(
        'content-type', 'application/json',
        'x-cleanup-ts', ts,
        'x-cleanup-signature', encode(extensions.hmac(ts, secret, 'sha256'), 'hex')
      ),
      body := '{}'::jsonb
    );
  end $job$;
$$);
