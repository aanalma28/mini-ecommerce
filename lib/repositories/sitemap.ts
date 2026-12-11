import "server-only";

import { isSupabasePublicConfigured } from "@/lib/env";
import { mapSupabaseError } from "@/lib/errors";
import { createSupabasePublicClient } from "@/lib/supabase/server";

export type SitemapEntry = {
  path: string;
  lastModified?: string;
};

type ProductSitemapRow = {
  slug: string;
  updated_at: string | null;
  stores: { slug: string } | { slug: string }[] | null;
};

export async function getSitemapEntries(): Promise<SitemapEntry[]> {
  if (!isSupabasePublicConfigured()) {
    return [{ path: "/" }, { path: "/produk" }];
  }

  const supabase = createSupabasePublicClient();
  const [stores, products] = await Promise.all([
    supabase
      .from("stores")
      .select("slug,updated_at")
      .eq("status", "active")
      .order("updated_at", { ascending: false })
      .limit(1_000),
    supabase
      .from("products")
      .select("slug,updated_at,stores!inner(slug,status)")
      .eq("status", "active")
      .eq("stores.status", "active")
      .order("updated_at", { ascending: false })
      .limit(5_000),
  ]);

  if (stores.error) {
    throw mapSupabaseError(stores.error);
  }

  if (products.error) {
    throw mapSupabaseError(products.error);
  }

  const entries: SitemapEntry[] = [
    { path: "/" },
    { path: "/produk" },
    ...(stores.data ?? []).map((store) => ({
      path: `/toko/${store.slug}`,
      lastModified: store.updated_at ?? undefined,
    })),
  ];

  for (const product of (products.data ?? []) as unknown as ProductSitemapRow[]) {
    const store = Array.isArray(product.stores) ? product.stores[0] : product.stores;

    if (!store?.slug) {
      continue;
    }

    entries.push({
      path: `/toko/${store.slug}/produk/${product.slug}`,
      lastModified: product.updated_at ?? undefined,
    });
  }

  return entries;
}
