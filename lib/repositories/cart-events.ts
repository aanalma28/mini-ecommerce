import { mapSupabaseError } from "@/lib/errors";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import type { CartEventInput } from "@/lib/validation/product";
import type { TablesInsert } from "@/types/database";
import type { CartEvent, CartInsightRow } from "@/types/domain";

export async function recordCartEvent(input: CartEventInput): Promise<void> {
  const supabase = createSupabaseServiceClient();
  const payload: TablesInsert<"cart_events"> = {
    store_id: input.storeId,
    session_id: input.sessionId,
    product_id: input.productId ?? null,
    event_type: input.eventType,
    quantity: input.quantity,
    unit_price: input.unitPrice ?? null,
    referrer: input.referrer ?? null,
  };

  const { error } = await supabase.from("cart_events").insert(payload);

  if (error) {
    throw mapSupabaseError(error, "Gagal mencatat aktivitas keranjang.");
  }
}

export async function listCartEventsByStore(storeId: string, limit = 20): Promise<CartEvent[]> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("cart_events")
    .select("*")
    .eq("store_id", storeId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as CartEvent[];
}

export async function getCartInsights(storeId: string, limit = 5): Promise<CartInsightRow[]> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("v_cart_insights")
    .select("*")
    .eq("store_id", storeId)
    .order("adds_7d", { ascending: false })
    .limit(limit);

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as CartInsightRow[];
}

export async function deleteCartEventsOlderThan(days = 90): Promise<number> {
  const supabase = createSupabaseServiceClient();
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  const { error, count } = await supabase
    .from("cart_events")
    .delete({ count: "exact" })
    .lt("created_at", cutoff);

  if (error) {
    throw mapSupabaseError(error);
  }

  return count ?? 0;
}
