import { mapSupabaseError } from "@/lib/errors";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import type { CartInsightRow, OrderWithStore, ProductPerformanceRow } from "@/types/domain";

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

type OrderMetricRow = {
  total: number;
  created_at: string;
  order_items: { quantity: number }[] | null;
};

export type SalesMetrics = {
  revenue: number;
  orders: number;
  itemsSold: number;
  avgOrderValue: number;
  revenueToday: number;
  ordersToday: number;
};

export type SalesPoint = {
  key: string;
  label: string;
  revenue: number;
  orders: number;
};

function startOfWibDay(daysAgo = 0): string {
  const shifted = new Date(Date.now() + WIB_OFFSET_MS);
  shifted.setUTCHours(0, 0, 0, 0);
  shifted.setUTCDate(shifted.getUTCDate() - daysAgo);

  return new Date(shifted.getTime() - WIB_OFFSET_MS).toISOString();
}

function wibDateKey(value: string): string {
  return new Date(new Date(value).getTime() + WIB_OFFSET_MS).toISOString().slice(0, 10);
}

function wibHour(value: string): number {
  return new Date(new Date(value).getTime() + WIB_OFFSET_MS).getUTCHours();
}

function weekdayLabel(dateKey: string): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "short",
    timeZone: "Asia/Jakarta",
  }).format(new Date(`${dateKey}T00:00:00+07:00`));
}

async function fetchOrderMetrics(input: {
  storeId?: string;
  from: string;
}): Promise<OrderMetricRow[]> {
  const supabase = createSupabaseServiceClient();
  let query = supabase
    .from("orders")
    .select("total,created_at,order_items(quantity)")
    .neq("status", "cancelled")
    .gte("created_at", input.from);

  if (input.storeId) {
    query = query.eq("store_id", input.storeId);
  }

  const { data, error } = await query;

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as unknown as OrderMetricRow[];
}

export async function getSalesMetrics(input: {
  storeId?: string;
  days?: number;
}): Promise<SalesMetrics> {
  const days = input.days ?? 30;
  const rows = await fetchOrderMetrics({
    storeId: input.storeId,
    from: startOfWibDay(days - 1),
  });
  const today = startOfWibDay(0);
  const todayRows = rows.filter((row) => row.created_at >= today);
  const revenue = rows.reduce((total, row) => total + Number(row.total), 0);
  const itemsSold = rows.reduce(
    (total, row) => total + (row.order_items ?? []).reduce((sum, item) => sum + item.quantity, 0),
    0,
  );

  return {
    revenue,
    orders: rows.length,
    itemsSold,
    avgOrderValue: rows.length > 0 ? revenue / rows.length : 0,
    revenueToday: todayRows.reduce((total, row) => total + Number(row.total), 0),
    ordersToday: todayRows.length,
  };
}

export async function getSalesTimeseries(input: {
  storeId?: string;
  days?: number;
}): Promise<SalesPoint[]> {
  const days = input.days ?? 7;
  const rows = await fetchOrderMetrics({
    storeId: input.storeId,
    from: startOfWibDay(days - 1),
  });
  const buckets = new Map<string, { revenue: number; orders: number }>();

  for (let index = days - 1; index >= 0; index -= 1) {
    const key = wibDateKey(startOfWibDay(index));
    buckets.set(key, { revenue: 0, orders: 0 });
  }

  for (const row of rows) {
    const key = wibDateKey(row.created_at);
    const bucket = buckets.get(key);

    if (bucket) {
      bucket.revenue += Number(row.total);
      bucket.orders += 1;
    }
  }

  return [...buckets.entries()].map(([key, value]) => ({
    key,
    label: weekdayLabel(key),
    revenue: value.revenue,
    orders: value.orders,
  }));
}

export async function getHourlySales(storeId?: string): Promise<SalesPoint[]> {
  const rows = await fetchOrderMetrics({
    storeId,
    from: startOfWibDay(0),
  });
  const buckets = Array.from({ length: 24 }, (_, hour) => ({
    key: String(hour).padStart(2, "0"),
    label: String(hour).padStart(2, "0"),
    revenue: 0,
    orders: 0,
  }));

  for (const row of rows) {
    const bucket = buckets[wibHour(row.created_at)];

    if (bucket) {
      bucket.revenue += Number(row.total);
      bucket.orders += 1;
    }
  }

  return buckets;
}

export async function getRecentOrders(input: {
  storeId?: string;
  limit?: number;
}): Promise<OrderWithStore[]> {
  const supabase = createSupabaseServiceClient();
  let query = supabase
    .from("orders")
    .select("*, order_items(*), stores!inner(id,name,slug,whatsapp_number)")
    .order("created_at", { ascending: false })
    .limit(input.limit ?? 8);

  if (input.storeId) {
    query = query.eq("store_id", input.storeId);
  }

  const { data, error } = await query;

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as unknown as OrderWithStore[];
}

export async function getTopProducts(input: {
  storeId?: string;
  limit?: number;
}): Promise<ProductPerformanceRow[]> {
  const supabase = createSupabaseServiceClient();
  let query = supabase
    .from("v_product_performance")
    .select("*")
    .gt("revenue", 0)
    .order("revenue", { ascending: false })
    .limit(input.limit ?? 5);

  if (input.storeId) {
    query = query.eq("store_id", input.storeId);
  }

  const { data, error } = await query;

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as ProductPerformanceRow[];
}

export async function getCartInsights(input: {
  storeId?: string;
  limit?: number;
}): Promise<CartInsightRow[]> {
  const supabase = createSupabaseServiceClient();
  let query = supabase
    .from("v_cart_insights")
    .select("*")
    .gt("adds_7d", 0)
    .order("adds_7d", { ascending: false })
    .limit(input.limit ?? 5);

  if (input.storeId) {
    query = query.eq("store_id", input.storeId);
  }

  const { data, error } = await query;

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as CartInsightRow[];
}
