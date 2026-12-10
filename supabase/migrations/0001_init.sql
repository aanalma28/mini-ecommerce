-- ============================================================
-- Mini E-Commerce — Baseline Marketplace Multi-Penjual
-- Migration: 0001_init
--
-- PENTING:
-- File ini adalah baseline SQUASH. Jalankan pada schema public
-- yang bersih (lihat docs/SETUP.md bagian "Reset database").
-- Jangan jalankan di atas skema single-tenant lama.
--
-- Peran:
--   superadmin : mengelola platform, menyetujui/menonaktifkan toko
--   seller     : pemilik satu toko (stores.owner_id)
-- ============================================================

-- ============================================================
-- 0. Ekstensi
-- ============================================================
create extension if not exists pgcrypto;
create extension if not exists citext;
create extension if not exists pg_trgm;

-- ============================================================
-- 1. Enum
-- ============================================================
do $$ begin
  create type public.admin_role as enum ('superadmin', 'seller');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.store_status as enum ('pending', 'active', 'suspended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.product_status as enum ('draft', 'active', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.order_status as enum (
    'pending', 'whatsapp_sent', 'confirmed', 'processing',
    'shipped', 'completed', 'cancelled'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.cart_event_type as enum (
    'add', 'update', 'remove', 'clear',
    'checkout_started', 'checkout_completed'
  );
exception when duplicate_object then null; end $$;

-- ============================================================
-- 2. Fungsi umum
-- ============================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create sequence if not exists public.order_number_seq start 1;

create or replace function public.generate_order_number()
returns text
language plpgsql
as $$
begin
  return 'ME-'
    || to_char(now() at time zone 'Asia/Jakarta', 'YYMMDD')
    || '-'
    || lpad(nextval('public.order_number_seq')::text, 4, '0');
end;
$$;

-- Jangan biarkan role publik memanggil generator nomor order lewat RPC.
revoke all on function public.generate_order_number()
  from public, anon, authenticated;
grant execute on function public.generate_order_number() to service_role;

-- Klaim JWT admin. Token ditandatangani server (lihat PRD §13).
create or replace function public.current_admin_id()
returns uuid
language sql
stable
as $$
  select nullif(auth.jwt() ->> 'sub', '')::uuid;
$$;

create or replace function public.current_store_id()
returns uuid
language sql
stable
as $$
  select nullif(auth.jwt() -> 'app_metadata' ->> 'store_id', '')::uuid;
$$;

create or replace function public.is_superadmin()
returns boolean
language sql
stable
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'superadmin',
    false
  );
$$;

create or replace function public.is_seller()
returns boolean
language sql
stable
as $$
  select coalesce(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'seller',
    false
  );
$$;

-- Fungsi helper dipakai di dalam policy RLS, jadi role publik perlu EXECUTE.
grant execute on function public.current_admin_id() to anon, authenticated;
grant execute on function public.current_store_id() to anon, authenticated;
grant execute on function public.is_superadmin() to anon, authenticated;
grant execute on function public.is_seller() to anon, authenticated;

-- ============================================================
-- 3. Tabel
-- ============================================================
create table if not exists public.admins (
  id            uuid primary key default gen_random_uuid(),
  email         citext not null unique,
  password_hash text not null,
  full_name     text not null,
  role          public.admin_role not null default 'seller',
  is_active     boolean not null default false,
  last_login_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.admin_sessions (
  id         uuid primary key default gen_random_uuid(),
  admin_id   uuid not null references public.admins(id) on delete cascade,
  token_hash text not null unique,
  user_agent text,
  ip         inet,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.stores (
  id                 uuid primary key default gen_random_uuid(),
  owner_id           uuid not null unique references public.admins(id) on delete cascade,
  name               text not null,
  slug               text not null unique
                     check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  tagline            text,
  description        text,
  logo_url           text,
  whatsapp_number    text not null
                     check (whatsapp_number ~ '^62[0-9]{8,15}$'),
  contact_email      citext,
  origin_address     text,
  origin_postal_code varchar(5)
                     check (origin_postal_code is null or origin_postal_code ~ '^[0-9]{5}$'),
  origin_city        text,
  origin_city_id     text,
  origin_province    text,
  currency           char(3) not null default 'IDR',
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  status             public.store_status not null default 'pending',
  rejection_reason   text,
  approved_at        timestamptz,
  approved_by        uuid references public.admins(id) on delete set null,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  constraint stores_active_origin_check check (
    status <> 'active'
    or (origin_city_id is not null and origin_postal_code is not null)
  )
);

create table if not exists public.categories (
  id         uuid primary key default gen_random_uuid(),
  name       text not null unique,
  slug       text not null unique,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id               uuid primary key default gen_random_uuid(),
  store_id         uuid not null references public.stores(id) on delete cascade,
  category_id      uuid references public.categories(id) on delete set null,
  name             text not null,
  slug             text not null
                   check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  sku              text,
  description      text,
  price            numeric(14,2) not null check (price >= 0),
  compare_at_price numeric(14,2)
                   check (compare_at_price is null or compare_at_price >= 0),
  stock            integer not null default 0 check (stock >= 0),
  weight_grams     integer not null default 0 check (weight_grams >= 0),
  status           public.product_status not null default 'active',
  is_featured      boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  constraint products_store_slug_unique unique (store_id, slug)
);

create table if not exists public.product_images (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products(id) on delete cascade,
  url          text not null,
  storage_path text,
  alt_text     text,
  is_primary   boolean not null default false,
  sort_order   integer not null default 0,
  created_at   timestamptz not null default now()
);

create unique index if not exists product_images_one_primary
  on public.product_images (product_id)
  where is_primary;

create table if not exists public.cart_events (
  id         bigint generated always as identity primary key,
  store_id   uuid not null references public.stores(id) on delete cascade,
  session_id text not null,
  product_id uuid references public.products(id) on delete set null,
  event_type public.cart_event_type not null,
  quantity   integer not null default 1 check (quantity > 0),
  unit_price numeric(14,2),
  referrer   text,
  created_at timestamptz not null default now()
);

create table if not exists public.postal_codes (
  id          bigint generated always as identity primary key,
  postal_code varchar(5) not null check (postal_code ~ '^[0-9]{5}$'),
  village     text not null,
  district    text not null,
  city        text not null,
  province    text not null,
  city_id     text,
  unique (postal_code, village, district)
);

create table if not exists public.orders (
  id               uuid primary key default gen_random_uuid(),
  store_id         uuid not null references public.stores(id) on delete restrict,
  order_number     text not null unique default public.generate_order_number(),
  checkout_token   uuid not null,
  session_id       text,
  customer_name    text not null,
  customer_email   citext not null,
  customer_phone   text not null
                   check (customer_phone ~ '^62[0-9]{8,15}$'),
  postal_code      varchar(5)
                   check (postal_code is null or postal_code ~ '^[0-9]{5}$'),
  address_line     text not null,
  village          text,
  district         text,
  city             text,
  province         text,
  notes            text,
  shipping_courier text,
  shipping_service text,
  shipping_etd     text,
  shipping_cost    numeric(14,2) not null default 0 check (shipping_cost >= 0),
  shipping_pending boolean not null default false,
  subtotal         numeric(14,2) not null check (subtotal >= 0),
  total            numeric(14,2) not null check (total >= 0),
  status           public.order_status not null default 'whatsapp_sent',
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  completed_at     timestamptz,
  constraint orders_notes_len check (notes is null or char_length(notes) <= 500),
  constraint orders_checkout_store_unique unique (checkout_token, store_id)
);

create table if not exists public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders(id) on delete cascade,
  product_id   uuid references public.products(id) on delete set null,
  product_name text not null,
  product_sku  text,
  unit_price   numeric(14,2) not null check (unit_price >= 0),
  quantity     integer not null check (quantity > 0),
  line_total   numeric(16,2) generated always as (unit_price * quantity) stored,
  created_at   timestamptz not null default now()
);

-- ============================================================
-- 4. Index
-- ============================================================
create index if not exists idx_admins_role_active
  on public.admins (role, is_active);

create index if not exists idx_admin_sessions_admin
  on public.admin_sessions (admin_id);
create index if not exists idx_admin_sessions_expires
  on public.admin_sessions (expires_at);

create index if not exists idx_stores_status
  on public.stores (status, created_at desc);
create index if not exists idx_stores_owner
  on public.stores (owner_id);
create index if not exists idx_stores_name_trgm
  on public.stores using gin (name gin_trgm_ops);

create index if not exists idx_categories_sort
  on public.categories (sort_order);

create index if not exists idx_products_store_status_created
  on public.products (store_id, status, created_at desc);
create index if not exists idx_products_category
  on public.products (category_id);
create index if not exists idx_products_name_trgm
  on public.products using gin (name gin_trgm_ops);
create unique index if not exists products_store_sku_unique
  on public.products (store_id, sku)
  where sku is not null;

create index if not exists idx_product_images_product
  on public.product_images (product_id, sort_order);

create index if not exists idx_cart_events_store_created
  on public.cart_events (store_id, created_at desc);
create index if not exists idx_cart_events_store_product_created
  on public.cart_events (store_id, product_id, created_at desc);
create index if not exists idx_cart_events_session_created
  on public.cart_events (session_id, created_at desc);
create index if not exists idx_cart_events_type_created
  on public.cart_events (event_type, created_at desc);

create index if not exists idx_postal_codes_code
  on public.postal_codes (postal_code);
create index if not exists idx_postal_codes_city_trgm
  on public.postal_codes using gin (city gin_trgm_ops);

create index if not exists idx_orders_store_created
  on public.orders (store_id, created_at desc);
create index if not exists idx_orders_created
  on public.orders (created_at desc);
create index if not exists idx_orders_status
  on public.orders (status);
create index if not exists idx_orders_phone
  on public.orders (customer_phone);
create index if not exists idx_orders_session
  on public.orders (session_id);
create index if not exists idx_orders_checkout_token
  on public.orders (checkout_token);

create index if not exists idx_order_items_order
  on public.order_items (order_id);
create index if not exists idx_order_items_product
  on public.order_items (product_id);

-- ============================================================
-- 5. Trigger updated_at
-- ============================================================
drop trigger if exists trg_admins_updated on public.admins;
create trigger trg_admins_updated
  before update on public.admins
  for each row execute function public.set_updated_at();

drop trigger if exists trg_stores_updated on public.stores;
create trigger trg_stores_updated
  before update on public.stores
  for each row execute function public.set_updated_at();

drop trigger if exists trg_products_updated on public.products;
create trigger trg_products_updated
  before update on public.products
  for each row execute function public.set_updated_at();

drop trigger if exists trg_orders_updated on public.orders;
create trigger trg_orders_updated
  before update on public.orders
  for each row execute function public.set_updated_at();

-- ============================================================
-- 6. View pelaporan
-- ============================================================
create or replace view public.v_pos_daily_summary
with (security_invoker = true) as
with order_day as (
  select
    store_id,
    id,
    (created_at at time zone 'Asia/Jakarta')::date as metric_date,
    total
  from public.orders
  where status <> 'cancelled'
),
item_day as (
  select
    o.store_id,
    o.metric_date,
    sum(oi.quantity)::bigint as items_sold
  from (
    select id, store_id, (created_at at time zone 'Asia/Jakarta')::date as metric_date
    from public.orders
    where status <> 'cancelled'
  ) o
  join public.order_items oi on oi.order_id = o.id
  group by o.store_id, o.metric_date
)
select
  od.store_id,
  od.metric_date,
  count(*)::int                    as orders_count,
  coalesce(sum(od.total), 0)       as gross_revenue,
  round(avg(od.total), 2)          as avg_order_value,
  coalesce(item.items_sold, 0)::int as items_sold
from order_day od
left join item_day item
  on item.store_id = od.store_id
 and item.metric_date = od.metric_date
group by od.store_id, od.metric_date, item.items_sold;

create or replace view public.v_product_performance
with (security_invoker = true) as
select
  p.store_id,
  p.id                                      as product_id,
  p.name,
  p.slug,
  p.stock,
  coalesce(sum(oi.quantity) filter (where o.status <> 'cancelled'), 0)::int as units_sold,
  coalesce(sum(oi.line_total) filter (where o.status <> 'cancelled'), 0)    as revenue
from public.products p
left join public.order_items oi on oi.product_id = p.id
left join public.orders o       on o.id = oi.order_id
group by p.store_id, p.id, p.name, p.slug, p.stock;

create or replace view public.v_cart_insights
with (security_invoker = true) as
select
  p.store_id,
  p.id as product_id,
  p.name,
  p.slug,
  count(*) filter (
    where ce.event_type = 'add' and ce.created_at > now() - interval '7 days'
  )::int as adds_7d,
  count(distinct ce.session_id) filter (
    where ce.event_type = 'add' and ce.created_at > now() - interval '7 days'
  )::int as unique_sessions_7d,
  max(ce.created_at) filter (where ce.event_type = 'add') as last_added_at
from public.products p
left join public.cart_events ce on ce.product_id = p.id
group by p.store_id, p.id, p.name, p.slug;

create or replace view public.v_store_overview
with (security_invoker = true) as
select
  s.id as store_id,
  s.name,
  s.slug,
  s.status,
  s.created_at,
  (
    select count(*)::int
    from public.products p
    where p.store_id = s.id and p.status = 'active'
  ) as active_products,
  (
    select count(*)::int
    from public.orders o
    where o.store_id = s.id and o.status <> 'cancelled'
  ) as orders_count,
  (
    select coalesce(sum(o.total), 0)
    from public.orders o
    where o.store_id = s.id
      and o.status <> 'cancelled'
      and o.created_at > now() - interval '30 days'
  ) as revenue_30d
from public.stores s;

-- ============================================================
-- 7. RLS
-- ============================================================
alter table public.admins          enable row level security;
alter table public.admin_sessions  enable row level security;
alter table public.stores          enable row level security;
alter table public.categories      enable row level security;
alter table public.products        enable row level security;
alter table public.product_images  enable row level security;
alter table public.cart_events     enable row level security;
alter table public.postal_codes    enable row level security;
alter table public.orders          enable row level security;
alter table public.order_items     enable row level security;

-- Toko: publik hanya melihat toko aktif; seller melihat tokonya; superadmin semua.
drop policy if exists stores_public_read on public.stores;
create policy stores_public_read
  on public.stores for select
  to anon, authenticated
  using (status = 'active');

drop policy if exists stores_seller_read on public.stores;
create policy stores_seller_read
  on public.stores for select
  to authenticated
  using (owner_id = public.current_admin_id());

drop policy if exists stores_superadmin_read on public.stores;
create policy stores_superadmin_read
  on public.stores for select
  to authenticated
  using (public.is_superadmin());

-- Produk: publik hanya produk aktif dari toko aktif.
drop policy if exists products_public_read on public.products;
create policy products_public_read
  on public.products for select
  to anon, authenticated
  using (
    status = 'active'
    and exists (
      select 1 from public.stores s
      where s.id = products.store_id and s.status = 'active'
    )
  );

drop policy if exists products_seller_read on public.products;
create policy products_seller_read
  on public.products for select
  to authenticated
  using (store_id = public.current_store_id());

drop policy if exists products_superadmin_read on public.products;
create policy products_superadmin_read
  on public.products for select
  to authenticated
  using (public.is_superadmin());

-- Gambar produk mengikuti visibilitas produk.
drop policy if exists product_images_public_read on public.product_images;
create policy product_images_public_read
  on public.product_images for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.products p
      join public.stores s on s.id = p.store_id
      where p.id = product_images.product_id
        and p.status = 'active'
        and s.status = 'active'
    )
  );

drop policy if exists product_images_seller_read on public.product_images;
create policy product_images_seller_read
  on public.product_images for select
  to authenticated
  using (
    exists (
      select 1 from public.products p
      where p.id = product_images.product_id
        and p.store_id = public.current_store_id()
    )
  );

drop policy if exists product_images_superadmin_read on public.product_images;
create policy product_images_superadmin_read
  on public.product_images for select
  to authenticated
  using (public.is_superadmin());

drop policy if exists categories_public_read on public.categories;
create policy categories_public_read
  on public.categories for select
  to anon, authenticated
  using (true);

drop policy if exists postal_codes_public_read on public.postal_codes;
create policy postal_codes_public_read
  on public.postal_codes for select
  to anon, authenticated
  using (true);

-- Pesanan: hanya seller pemilik toko & superadmin.
drop policy if exists orders_seller_read on public.orders;
create policy orders_seller_read
  on public.orders for select
  to authenticated
  using (store_id = public.current_store_id());

drop policy if exists orders_superadmin_read on public.orders;
create policy orders_superadmin_read
  on public.orders for select
  to authenticated
  using (public.is_superadmin());

drop policy if exists order_items_seller_read on public.order_items;
create policy order_items_seller_read
  on public.order_items for select
  to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and o.store_id = public.current_store_id()
    )
  );

drop policy if exists order_items_superadmin_read on public.order_items;
create policy order_items_superadmin_read
  on public.order_items for select
  to authenticated
  using (public.is_superadmin());

-- Insight cart: hanya seller pemilik toko & superadmin.
drop policy if exists cart_events_seller_read on public.cart_events;
create policy cart_events_seller_read
  on public.cart_events for select
  to authenticated
  using (store_id = public.current_store_id());

drop policy if exists cart_events_superadmin_read on public.cart_events;
create policy cart_events_superadmin_read
  on public.cart_events for select
  to authenticated
  using (public.is_superadmin());

-- admins & admin_sessions sengaja tanpa policy: service_role saja.
-- Semua operasi tulis dilakukan server dengan service_role (bypass RLS).

-- ============================================================
-- 8. Fungsi transaksi pendaftaran & approval penjual
-- ============================================================
create or replace function public.register_seller(
  p_full_name text,
  p_email citext,
  p_password_hash text,
  p_store_name text,
  p_store_slug text,
  p_whatsapp_number text,
  p_origin_city_id text default null,
  p_origin_city text default null,
  p_origin_province text default null,
  p_origin_postal_code varchar(5) default null,
  p_origin_address text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_id uuid;
  v_store_id uuid;
begin
  insert into public.admins (email, password_hash, full_name, role, is_active)
  values (p_email, p_password_hash, p_full_name, 'seller', false)
  returning id into v_admin_id;

  insert into public.stores (
    owner_id, name, slug, whatsapp_number,
    origin_city_id, origin_city, origin_province, origin_postal_code, origin_address,
    status
  ) values (
    v_admin_id, p_store_name, p_store_slug, p_whatsapp_number,
    p_origin_city_id, p_origin_city, p_origin_province, p_origin_postal_code, p_origin_address,
    'pending'
  )
  returning id into v_store_id;

  return v_store_id;
end;
$$;

revoke all on function public.register_seller(
  text, citext, text, text, text, text, text, text, text, varchar, text
) from public, anon, authenticated;

grant execute on function public.register_seller(
  text, citext, text, text, text, text, text, text, text, varchar, text
) to service_role;

create or replace function public.set_store_status(
  p_store_id uuid,
  p_status public.store_status,
  p_actor uuid
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner_id uuid;
begin
  update public.stores
     set status = p_status,
         approved_at = case
           when p_status = 'active' then coalesce(approved_at, now())
           else approved_at
         end,
         approved_by = case
           when p_status = 'active' then coalesce(approved_by, p_actor)
           else approved_by
         end,
         updated_at = now()
   where id = p_store_id
  returning owner_id into v_owner_id;

  if v_owner_id is null then
    raise exception 'STORE_NOT_FOUND' using errcode = 'P0002';
  end if;

  update public.admins
     set is_active = (p_status = 'active'),
         updated_at = now()
   where id = v_owner_id;
end;
$$;

revoke all on function public.set_store_status(uuid, public.store_status, uuid)
  from public, anon, authenticated;
grant execute on function public.set_store_status(uuid, public.store_status, uuid)
  to service_role;

-- ============================================================
-- 9. Realtime
-- ============================================================
-- Realtime dashboard memakai Supabase Realtime Broadcast, bukan
-- Postgres Changes. Server mengirim sinyal ke topik HMAC; client
-- mengambil data terbaru lewat API ber-JWT. Tidak ada tabel yang
-- ditambahkan ke publication pada MVP.

-- ============================================================
-- 10. Storage
-- ============================================================
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;
