-- ============================================================
-- 0002_auth — rate limit login + origin toko
-- ============================================================

-- Aktivasi toko cukup membutuhkan kota + kode pos.
-- origin_city_id (ID RajaOngkir) boleh diisi kemudian saat checkout/ongkir.
alter table public.stores
  drop constraint if exists stores_active_origin_check;

alter table public.stores
  add constraint stores_active_origin_check check (
    status <> 'active'
    or (origin_city is not null and origin_postal_code is not null)
  );

create table if not exists public.auth_attempts (
  id              bigint generated always as identity primary key,
  action          text not null check (action in ('login', 'register', 'refresh', 'password')),
  identifier_hash text not null,
  ip              inet,
  success         boolean not null default false,
  created_at      timestamptz not null default now()
);

create index if not exists idx_auth_attempts_identifier
  on public.auth_attempts (action, identifier_hash, created_at desc);

create index if not exists idx_auth_attempts_ip
  on public.auth_attempts (action, ip, created_at desc);

alter table public.auth_attempts enable row level security;

-- Tidak ada policy: hanya service_role yang boleh mengakses.
revoke all on public.auth_attempts from anon, authenticated;
