import { AppError, mapSupabaseError } from "@/lib/errors";
import { resolvePagination, type Paginated, type PaginationInput } from "@/lib/pagination";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import type { OrderSnapshot } from "@/lib/orders/history";
import type { OrderStatus, OrderWithItems, OrderWithStore } from "@/types/domain";

const ORDER_SELECT = "*, order_items(*)";
const ORDER_WITH_STORE_SELECT = "*, order_items(*), stores!inner(id,name,slug,whatsapp_number)";

export async function listOrdersByStore(
  storeId: string,
  input: PaginationInput & { status?: OrderStatus } = {},
): Promise<Paginated<OrderWithItems>> {
  const supabase = createSupabaseServiceClient();
  const { page, perPage, from, to } = resolvePagination(input);
  let query = supabase
    .from("orders")
    .select(ORDER_SELECT, { count: "exact" })
    .eq("store_id", storeId);

  if (input.status) {
    query = query.eq("status", input.status);
  }

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw mapSupabaseError(error);
  }

  return {
    items: (data ?? []) as unknown as OrderWithItems[],
    total: count ?? 0,
    page,
    perPage,
  };
}

export async function getRecentOrdersByStore(
  storeId: string,
  limit = 10,
): Promise<OrderWithItems[]> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .eq("store_id", storeId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as unknown as OrderWithItems[];
}

export async function getOrderByNumber(orderNumber: string): Promise<OrderWithStore | null> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_WITH_STORE_SELECT)
    .eq("order_number", orderNumber)
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data as unknown as OrderWithStore | null) ?? null;
}

export async function listOrdersByCheckoutToken(checkoutToken: string): Promise<OrderWithStore[]> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_WITH_STORE_SELECT)
    .eq("checkout_token", checkoutToken)
    .order("created_at", { ascending: true });

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as unknown as OrderWithStore[];
}

export async function updateOrderStatus(
  orderId: string,
  storeId: string,
  status: OrderStatus,
): Promise<OrderWithItems> {
  const supabase = createSupabaseServiceClient();
  const { error: statusError } = await supabase.rpc("set_order_status", {
    p_order_id: orderId,
    p_store_id: storeId,
    p_status: status,
  });

  if (statusError) {
    if (statusError.code === "P0007") {
      throw new AppError("NOT_FOUND", "Pesanan tidak ditemukan.");
    }

    if (statusError.code === "P0008") {
      throw new AppError("CONFLICT", "Pesanan yang sudah dibatalkan tidak dapat diubah lagi.");
    }

    throw mapSupabaseError(statusError, "Gagal memperbarui status pesanan.");
  }

  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .eq("id", orderId)
    .eq("store_id", storeId)
    .single();

  if (error) {
    throw mapSupabaseError(error, "Gagal membaca pesanan setelah pembaruan.");
  }

  return data as unknown as OrderWithItems;
}

export async function countOrdersByStore(storeId: string): Promise<number> {
  const supabase = createSupabaseServiceClient();
  const { count, error } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("store_id", storeId);

  if (error) {
    throw mapSupabaseError(error);
  }

  return count ?? 0;
}

const ORDER_SUMMARY_SELECT =
  "checkout_token, order_number, status, subtotal, shipping_cost, shipping_pending, total, updated_at, stores!inner(name,slug), order_items(product_name,quantity)";

type OrderSummaryRow = {
  checkout_token: string;
  order_number: string;
  status: OrderStatus;
  subtotal: number;
  shipping_cost: number;
  shipping_pending: boolean;
  total: number;
  updated_at: string;
  stores: { name: string; slug: string } | null;
  order_items: { product_name: string; quantity: number }[] | null;
};

/**
 * Ringkasan pesanan untuk riwayat pembeli, dikelompokkan per token checkout.
 * Sengaja tidak memuat data pribadi (nama, telepon, alamat): token bisa saja
 * tersalin ke perangkat lain, jadi detail lengkap hanya ada di halaman invoice.
 */
export async function listOrderSummariesByTokens(
  checkoutTokens: string[],
): Promise<Record<string, OrderSnapshot[]>> {
  const tokens = [...new Set(checkoutTokens)];

  if (tokens.length === 0) {
    return {};
  }

  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_SUMMARY_SELECT)
    .in("checkout_token", tokens)
    .order("created_at", { ascending: true });

  if (error) {
    throw mapSupabaseError(error);
  }

  const result: Record<string, OrderSnapshot[]> = {};

  for (const row of (data ?? []) as unknown as OrderSummaryRow[]) {
    (result[row.checkout_token] ??= []).push(toOrderSnapshot(row));
  }

  return result;
}

export function toOrderSnapshot(row: {
  order_number: string;
  status: string;
  subtotal: number;
  shipping_cost: number;
  shipping_pending: boolean;
  total: number;
  updated_at: string;
  stores: { name: string; slug: string } | null;
  order_items: { product_name: string; quantity: number }[] | null;
}): OrderSnapshot {
  const items = row.order_items ?? [];

  return {
    orderNumber: row.order_number,
    storeName: row.stores?.name ?? "Toko",
    storeSlug: row.stores?.slug ?? "",
    status: row.status,
    subtotal: Number(row.subtotal),
    shippingCost: Number(row.shipping_cost),
    shippingPending: row.shipping_pending,
    total: Number(row.total),
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    itemNames: items.map((item) => item.product_name).slice(0, 5),
    updatedAt: row.updated_at,
  };
}
