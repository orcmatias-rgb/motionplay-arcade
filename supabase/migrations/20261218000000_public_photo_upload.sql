-- Allow the game kiosk to upload a requested photo without an operator login.
-- Admin settings and deletion remain restricted to photo_operators.
alter table public.photo_shares alter column operator_id drop not null;
create unique index if not exists photo_shares_request_id_uidx on public.photo_shares (request_id);
