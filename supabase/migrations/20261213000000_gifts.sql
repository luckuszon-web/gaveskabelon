-- Registrerede gaver. En gave er kun gyldig ved check-in, hvis dens hash står her.
-- Kun Edge Functions (service role) læser og skriver. RLS uden policies lukker for alle andre.
create table if not exists public.gifts (
  gift_hash   text primary key check (gift_hash ~ '^[0-9a-f]{64}$'),
  session_id  text not null check (session_id ~ '^cs_(test|live)_[A-Za-z0-9]+$'),
  livemode    boolean not null,
  amount_total integer not null,
  currency    text not null,
  created_at  timestamptz not null default now()
);
create index if not exists gifts_session_id_idx on public.gifts (session_id);
alter table public.gifts enable row level security;
revoke all on public.gifts from anon, authenticated;
