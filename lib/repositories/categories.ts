import { mapSupabaseError } from "@/lib/errors";
import { isSupabasePublicConfigured } from "@/lib/env";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import type { Category } from "@/types/domain";

export async function listCategories(): Promise<Category[]> {
  if (!isSupabasePublicConfigured()) {
    return [];
  }

  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as Category[];
}
