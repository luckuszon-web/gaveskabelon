-- Billeder til afsløringen. Gemmes i den offentlige bucket "gift-images" under et tilfældigt id,
-- som kun står i den krypterede gave. Billeder, der ikke er knyttet til en betaling, slettes efter 14 dage.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gift-images', 'gift-images', true, 1048576, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 1048576, allowed_mime_types = array['image/jpeg'];

create table if not exists public.gift_images (
  id text primary key check (id ~ '^[a-z0-9]{16}$'),
  ip_hash text not null,
  bytes int not null,
  session_id text check (session_id is null or session_id ~ '^cs_(test|live)_[A-Za-z0-9]+$'),
  created_at timestamptz not null default now()
);
create index if not exists gift_images_ip_created on public.gift_images (ip_hash, created_at);
create index if not exists gift_images_pending on public.gift_images (created_at) where session_id is null;

alter table public.gift_images enable row level security;
revoke all on public.gift_images from anon, authenticated;
