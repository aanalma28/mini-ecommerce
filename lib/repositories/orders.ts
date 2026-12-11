import { AppError, mapSupabaseError } from "@/lib/errors";
import { resolvePagination, type Paginated, type PaginationInput } from "@/lib/pagination";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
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
