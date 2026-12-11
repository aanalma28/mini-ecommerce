-- ============================================================
-- 0003_checkout — order split per toko, stok atomik, idempotensi
-- ============================================================

create or replace function public.create_checkout(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_checkout_token uuid := nullif(p_payload->>'checkout_token', '')::uuid;
  v_customer jsonb := coalesce(p_payload->'customer', '{}'::jsonb);
  v_stores jsonb := coalesce(p_payload->'stores', '[]'::jsonb);
  v_existing jsonb;
  v_store jsonb;
  v_item jsonb;
  v_items jsonb;
  v_store_id uuid;
  v_store_name text;
  v_store_slug text;
  v_whatsapp text;
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric(14,2);
  v_shipping_cost numeric(14,2);
  v_shipping_pending boolean;
  v_total numeric(14,2);
  v_name text;
  v_sku text;
  v_price numeric(14,2);
  v_qty integer;
  v_result jsonb := '[]'::jsonb;
begin
  if v_checkout_token is null then
    raise exception 'CHECKOUT_TOKEN_TIDAK_VALID' using errcode = 'P0005';
  end if;

  if jsonb_typeof(v_stores) <> 'array' or jsonb_array_length(v_stores) = 0 then
    raise exception 'ITEM_CHECKOUT_KOSONG' using errcode = 'P0004';
  end if;

  -- Idempotensi: token yang sama mengembalikan order yang sudah ada.
  select jsonb_agg(
    jsonb_build_object(
      'store_id', o.store_id,
      'store_name', s.name,
      'store_slug', s.slug,
      'whatsapp_number', s.whatsapp_number,
      'order_id', o.id,
      'order_number', o.order_number,
      'subtotal', o.subtotal,
      'shipping_cost', o.shipping_cost,
      'shipping_pending', o.shipping_pending,
      'total', o.total
    ) order by o.created_at
  )
  into v_existing
  from public.orders o
  join public.stores s on s.id = o.store_id
  where o.checkout_token = v_checkout_token;

  if v_existing is not null then
    return v_existing;
  end if;

  for v_store in select value from jsonb_array_elements(v_stores)
  loop
    v_store_id := nullif(v_store->>'store_id', '')::uuid;
    v_shipping_cost := coalesce((v_store->>'shipping_cost')::numeric, 0);
    v_shipping_pending := coalesce((v_store->>'shipping_pending')::boolean, false);

    if v_shipping_pending then
      v_shipping_cost := 0;
    end if;

    select store.name, store.slug, store.whatsapp_number
      into v_store_name, v_store_slug, v_whatsapp
    from public.stores store
    where store.id = v_store_id
      and store.status = 'active';

    if not found then
      raise exception 'TOKO_TIDAK_TERSEDIA' using errcode = 'P0002';
    end if;

    if jsonb_typeof(coalesce(v_store->'items', '[]'::jsonb)) <> 'array'
       or jsonb_array_length(coalesce(v_store->'items', '[]'::jsonb)) = 0 then
      raise exception 'ITEM_CHECKOUT_KOSONG' using errcode = 'P0004';
    end if;

    v_subtotal := 0;
    v_items := '[]'::jsonb;

    for v_item in select value from jsonb_array_elements(v_store->'items')
    loop
      v_qty := nullif(v_item->>'quantity', '')::integer;

      if v_qty is null or v_qty < 1 or v_qty > 99 then
        raise exception 'JUMLAH_TIDAK_VALID' using errcode = 'P0004';
      end if;

      update public.products product
         set stock = product.stock - v_qty
       where product.id = nullif(v_item->>'product_id', '')::uuid
         and product.store_id = v_store_id
         and product.status = 'active'
         and product.stock >= v_qty
      returning product.name, product.sku, product.price
        into v_name, v_sku, v_price;

      if not found then
        raise exception 'PRODUK_TIDAK_TERSEDIA' using errcode = 'P0003';
      end if;

      v_subtotal := v_subtotal + (v_price * v_qty);
      v_items := v_items || jsonb_build_array(
        jsonb_build_object(
          'product_id', v_item->>'product_id',
          'product_name', v_name,
          'product_sku', v_sku,
          'unit_price', v_price,
          'quantity', v_qty
        )
      );
    end loop;

    v_total := v_subtotal + v_shipping_cost;

    insert into public.orders (
      store_id,
      checkout_token,
      session_id,
      customer_name,
      customer_email,
      customer_phone,
      postal_code,
      address_line,
      village,
      district,
      city,
      province,
      notes,
      shipping_courier,
      shipping_service,
      shipping_etd,
      shipping_cost,
      shipping_pending,
      subtotal,
      total,
      status
    )
    values (
      v_store_id,
      v_checkout_token,
      nullif(p_payload->>'session_id', ''),
      v_customer->>'name',
      (v_customer->>'email')::citext,
      v_customer->>'phone',
      nullif(v_customer->>'postal_code', ''),
      v_customer->>'address_line',
      nullif(v_customer->>'village', ''),
      nullif(v_customer->>'district', ''),
      nullif(v_customer->>'city', ''),
      nullif(v_customer->>'province', ''),
      nullif(v_customer->>'notes', ''),
      nullif(v_store->>'shipping_courier', ''),
      nullif(v_store->>'shipping_service', ''),
      nullif(v_store->>'shipping_etd', ''),
      v_shipping_cost,
      v_shipping_pending,
      v_subtotal,
      v_total,
      'whatsapp_sent'
    )
    returning id, order_number into v_order_id, v_order_number;

    insert into public.order_items (
      order_id,
      product_id,
      product_name,
      product_sku,
      unit_price,
      quantity
    )
    select
      v_order_id,
      nullif(item->>'product_id', '')::uuid,
      item->>'product_name',
      nullif(item->>'product_sku', ''),
      (item->>'unit_price')::numeric,
      (item->>'quantity')::integer
    from jsonb_array_elements(v_items) item;

    insert into public.cart_events (
      store_id,
      session_id,
      product_id,
      event_type,
      quantity,
      unit_price
    )
    values (
      v_store_id,
      nullif(p_payload->>'session_id', ''),
      null,
      'checkout_completed',
      1,
      null
    );

    v_result := v_result || jsonb_build_array(
      jsonb_build_object(
        'store_id', v_store_id,
        'store_name', v_store_name,
        'store_slug', v_store_slug,
        'whatsapp_number', v_whatsapp,
        'order_id', v_order_id,
        'order_number', v_order_number,
        'subtotal', v_subtotal,
        'shipping_cost', v_shipping_cost,
        'shipping_pending', v_shipping_pending,
        'total', v_total
      )
    );
  end loop;

  return v_result;
end;
$$;

revoke all on function public.create_checkout(jsonb)
  from public, anon, authenticated;
grant execute on function public.create_checkout(jsonb) to service_role;
