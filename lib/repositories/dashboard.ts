import { mapSupabaseError } from "@/lib/errors";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import type { DailySummaryRow, ProductPerformanceRow, StoreOverviewRow } from "@/types/domain";

export async function getDailySummary(
  storeId: string,
  from: string,
  to: string,
): Promise<DailySummaryRow[]> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("v_pos_daily_summary")
    .select("*")
    .eq("store_id", storeId)
    .gte("metric_date", from)
    .lte("metric_date", to)
    .order("metric_date", { ascending: true });

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as DailySummaryRow[];
}

export async function getProductPerformance(
  storeId: string,
  limit = 5,
): Promise<ProductPerformanceRow[]> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("v_product_performance")
    .select("*")
    .eq("store_id", storeId)
    .order("revenue", { ascending: false })
    .limit(limit);

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as ProductPerformanceRow[];
}

export async function getStoreOverview(storeId?: string): Promise<StoreOverviewRow[]> {
  const supabase = createSupabaseServiceClient();
  let query = supabase.from("v_store_overview").select("*");

  if (storeId) {
    query = query.eq("store_id", storeId);
  }

  const { data, error } = await query.order("revenue_30d", { ascending: false });

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as StoreOverviewRow[];
}

export type PlatformTotals = {
  stores: number;
  activeStores: number;
  orders: number;
  revenue30d: number;
};

export async function getPlatformTotals(): Promise<PlatformTotals> {
  const rows = await getStoreOverview();

  return rows.reduce<PlatformTotals>(
    (totals, row) => ({
      stores: totals.stores + 1,
      activeStores: totals.activeStores + (row.status === "active" ? 1 : 0),
      orders: totals.orders + (row.orders_count ?? 0),
      revenue30d: totals.revenue30d + Number(row.revenue_30d ?? 0),
    }),
    { stores: 0, activeStores: 0, orders: 0, revenue30d: 0 },
  );
}
