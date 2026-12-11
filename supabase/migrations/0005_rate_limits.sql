-- ============================================================
-- S9: rate limit endpoint publik (checkout, event, ongkir, kode pos)
-- ============================================================
create table if not exists public.rate_limit_buckets (
  key         text primary key,
  count       integer not null default 0 check (count >= 0),
  reset_at    timestamptz not null,
  updated_at  timestamptz not null default now()
);

alter table public.rate_limit_buckets enable row level security;

create index if not exists idx_rate_limit_buckets_updated
  on public.rate_limit_buckets (updated_at);

-- service_role memanggil fungsi ini dari route handler. Tabel tidak diekspos
-- ke anon/authenticated; RLS tanpa policy + revoke akses.
revoke all on public.rate_limit_buckets from public, anon, authenticated;
grant all on public.rate_limit_buckets to service_role;

create or replace function public.consume_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  remaining integer,
  reset_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
  v_reset_at timestamptz;
begin
  if p_key is null or length(p_key) = 0 then
    raise exception 'RATE_LIMIT_KEY_INVALID' using errcode = 'P0010';
  end if;

  if p_limit < 1 or p_window_seconds < 1 then
    raise exception 'RATE_LIMIT_CONFIG_INVALID' using errcode = 'P0011';
  end if;

  insert into public.rate_limit_buckets (key, count, reset_at, updated_at)
  values (p_key, 1, now() + make_interval(secs => p_window_seconds), now())
  on conflict (key) do update
  set count = case
        when public.rate_limit_buckets.reset_at <= now() then 1
        else public.rate_limit_buckets.count + 1
      end,
      reset_at = case
        when public.rate_limit_buckets.reset_at <= now()
          then now() + make_interval(secs => p_window_seconds)
        else public.rate_limit_buckets.reset_at
      end,
      updated_at = now()
  returning public.rate_limit_buckets.count, public.rate_limit_buckets.reset_at
  into v_count, v_reset_at;

  return query
  select v_count <= p_limit, greatest(p_limit - v_count, 0), v_reset_at;
end;
$$;

revoke all on function public.consume_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_rate_limit(text, integer, integer)
  to service_role;
