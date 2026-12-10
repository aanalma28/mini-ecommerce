import { mapSupabaseError } from "@/lib/errors";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import type { Category } from "@/types/domain";

export async function listCategories(): Promise<Category[]> {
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
