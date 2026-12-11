-- ============================================================
-- S8: ubah status order + kembalikan stok saat dibatalkan
-- ============================================================
-- Dipanggil server (service role) setelah seller terautentikasi.
-- Penguncian baris order mencegah restore stok ganda saat request paralel.
create or replace function public.set_order_status(
  p_order_id uuid,
  p_store_id uuid,
  p_status public.order_status
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current public.order_status;
  v_item record;
begin
  select status
    into v_current
  from public.orders
  where id = p_order_id
    and store_id = p_store_id
  for update;

  if not found then
    raise exception 'ORDER_TIDAK_DITEMUKAN' using errcode = 'P0007';
  end if;

  -- Idempoten: status sama tidak mengubah stok.
  if v_current = p_status then
    return;
  end if;

  -- Order yang sudah dibatalkan tidak boleh diaktifkan kembali agar stok
  -- tidak terpotong dua kali. Buat order baru bila pembeli ingin membeli lagi.
  if v_current = 'cancelled' then
    raise exception 'ORDER_DIBATALKAN_TIDAK_DAPAT_DIUBAH' using errcode = 'P0008';
  end if;

  if p_status = 'cancelled' then
    for v_item in
      select oi.product_id, oi.quantity
      from public.order_items oi
      where oi.order_id = p_order_id
        and oi.product_id is not null
      order by oi.product_id
    loop
      update public.products
      set stock = stock + v_item.quantity
      where id = v_item.product_id;
    end loop;
  end if;

  update public.orders
  set status = p_status,
      completed_at = case when p_status = 'completed' then now() else null end
  where id = p_order_id;
end;
$$;

revoke all on function public.set_order_status(uuid, uuid, public.order_status)
  from public, anon, authenticated;
grant execute on function public.set_order_status(uuid, uuid, public.order_status)
  to service_role;
