import { mapSupabaseError } from "@/lib/errors";
import { isSupabasePublicConfigured } from "@/lib/env";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { sanitizeSearchTerm } from "@/lib/validation/common";
import type { PostalCode } from "@/types/domain";

export async function searchPostalCodes(query: string, limit = 8): Promise<PostalCode[]> {
  if (!isSupabasePublicConfigured()) {
    return [];
  }

  const term = sanitizeSearchTerm(query);

  if (term.length < 2) {
    return [];
  }

  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from("postal_codes")
    .select("*")
    .or(`postal_code.ilike.${term}%,city.ilike.%${term}%,district.ilike.%${term}%`)
    .order("postal_code", { ascending: true })
    .limit(Math.min(Math.max(limit, 1), 20));

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as PostalCode[];
}

export async function getPostalCodeByCode(code: string): Promise<PostalCode[]> {
  if (!isSupabasePublicConfigured()) {
    return [];
  }

  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from("postal_codes")
    .select("*")
    .eq("postal_code", code)
    .order("village", { ascending: true });

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as PostalCode[];
}
