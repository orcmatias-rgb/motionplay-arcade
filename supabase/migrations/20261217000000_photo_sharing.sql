-- Private, temporary photo sharing. Run with the Supabase CLI before deploying the function.
create extension if not exists pgcrypto with schema extensions;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('christmas-recollections', 'christmas-recollections', false, 3145728, array['image/jpeg', 'image/png'])
on conflict (id) do update set public = false, file_size_limit = 3145728,
  allowed_mime_types = array['image/jpeg', 'image/png'];

create table if not exists public.photo_operators (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.photo_settings (
  singleton boolean primary key default true check (singleton),
  qr_enabled boolean not null default true,
  retention_hours integer not null default 24 check (retention_hours between 1 and 72),
  jpeg_quality numeric(3,2) not null default 0.82 check (jpeg_quality between 0.50 and 0.95)
);
insert into public.photo_settings (singleton) values (true) on conflict do nothing;

create table if not exists public.photo_shares (
  id uuid primary key default gen_random_uuid(),
  operator_id uuid not null references auth.users(id),
  request_id text not null check (request_id ~ '^[0-9a-f]{64}$'),
  token_hash text not null unique,
  object_path text not null unique,
  score integer not null check (score between 0 and 10000000),
  award text not null default '' check (length(award) <= 80),
  byte_size integer not null check (byte_size between 1 and 3145728),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  unique (operator_id, request_id)
);
create index if not exists photo_shares_expiry_idx on public.photo_shares (expires_at);

create table if not exists public.photo_rate_limits (
  rate_key text primary key,
  window_start timestamptz not null,
  hits integer not null
);

alter table public.photo_operators enable row level security;
alter table public.photo_settings enable row level security;
alter table public.photo_shares enable row level security;
alter table public.photo_rate_limits enable row level security;
revoke all on public.photo_operators, public.photo_settings, public.photo_shares, public.photo_rate_limits from anon, authenticated;

create or replace function public.photo_take_rate_limit(p_key text, p_max integer, p_window_seconds integer)
returns boolean language plpgsql security definer set search_path = public as $$
declare allowed integer;
begin
  if length(p_key) > 160 or p_max < 1 or p_window_seconds < 1 then return false; end if;
  insert into public.photo_rate_limits as rate (rate_key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (rate_key) do update
    set window_start = case when rate.window_start < now() - make_interval(secs => p_window_seconds) then now() else rate.window_start end,
        hits = case when rate.window_start < now() - make_interval(secs => p_window_seconds) then 1 else rate.hits + 1 end
  where rate.window_start < now() - make_interval(secs => p_window_seconds) or rate.hits < p_max
  returning hits into allowed;
  return allowed is not null;
end;
$$;
revoke all on function public.photo_take_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.photo_take_rate_limit(text, integer, integer) to service_role;

create or replace function public.photo_usage()
returns jsonb language sql security definer set search_path = public as $$
  select jsonb_build_object('count', count(*), 'bytes', coalesce(sum(byte_size), 0))
  from public.photo_shares;
$$;
revoke all on function public.photo_usage() from public, anon, authenticated;
grant execute on function public.photo_usage() to service_role;
