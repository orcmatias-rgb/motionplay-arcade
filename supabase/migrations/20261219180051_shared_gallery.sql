-- Keeps QR expiry independent of the files pinned by the global podium.
alter table public.photo_shares add column if not exists qr_expires_at timestamptz;
update public.photo_shares set qr_expires_at = expires_at where qr_expires_at is null;
alter table public.photo_shares alter column qr_expires_at set not null;
alter table public.photo_shares alter column expires_at drop not null;

create table if not exists public.game_rounds (
  id uuid primary key default gen_random_uuid(),
  score integer not null check (score between 0 and 10000000),
  spontaneous_share uuid not null unique references public.photo_shares(id) on delete cascade,
  posed_share uuid not null unique references public.photo_shares(id) on delete cascade,
  created_at timestamptz not null default now(),
  check (spontaneous_share <> posed_share)
);
create index if not exists game_rounds_podium_idx on public.game_rounds (score desc, created_at asc);
alter table public.game_rounds enable row level security;
revoke all on public.game_rounds from anon, authenticated;

-- Called only by the Edge Function with the service role. The lock makes podium
-- replacement and Storage retention updates consistent across concurrent games.
create or replace function public.register_game_round(p_spontaneous_hash text, p_posed_hash text, p_score integer)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  first_photo public.photo_shares%rowtype;
  second_photo public.photo_shares%rowtype;
  round_id uuid;
begin
  perform pg_advisory_xact_lock(7462104);
  select * into first_photo from public.photo_shares where token_hash = p_spontaneous_hash for update;
  select * into second_photo from public.photo_shares where token_hash = p_posed_hash for update;
  if first_photo.id is null or second_photo.id is null or first_photo.id = second_photo.id
    or first_photo.score <> p_score or second_photo.score <> p_score
    or first_photo.created_at < now() - interval '15 minutes'
    or second_photo.created_at < now() - interval '15 minutes' then
    raise exception 'Invalid round photos';
  end if;
  select id into round_id from public.game_rounds where spontaneous_share = first_photo.id and posed_share = second_photo.id;
  if round_id is null then
    insert into public.game_rounds (score, spontaneous_share, posed_share)
    values (p_score, first_photo.id, second_photo.id) returning id into round_id;
  end if;
  with leaders as (
    select spontaneous_share as photo_id from public.game_rounds order by score desc, created_at asc limit 3
  ), leader_photos as (
    select photo_id from leaders
    union all
    select posed_share from public.game_rounds
    where spontaneous_share in (select photo_id from leaders)
  )
  update public.photo_shares as share
    set expires_at = case when share.id in (select photo_id from leader_photos) then null else share.qr_expires_at end
    where share.id in (select spontaneous_share from public.game_rounds)
       or share.id in (select posed_share from public.game_rounds);
  return round_id;
end;
$$;
revoke all on function public.register_game_round(text, text, integer) from public, anon, authenticated;
grant execute on function public.register_game_round(text, text, integer) to service_role;
