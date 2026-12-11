import { mapSupabaseError } from "@/lib/errors";
import { isSupabasePublicConfigured } from "@/lib/env";
import { resolvePagination, type Paginated, type PaginationInput } from "@/lib/pagination";
import { createSupabasePublicClient, createSupabaseServiceClient } from "@/lib/supabase/server";
import { sanitizeSearchTerm } from "@/lib/validation/common";
import type { ProductInput, ProductUpdateInput } from "@/lib/validation/product";
import type { TablesInsert, TablesUpdate } from "@/types/database";
import type { Product, ProductStatus, ProductWithImages, PublicProduct } from "@/types/domain";

const PRODUCT_SELECT = "*, product_images(*)";
const PUBLIC_PRODUCT_SELECT =
  "*, product_images(*), stores!inner(id,name,slug,status,origin_city,origin_province,whatsapp_number)";

export type PublicProductQuery = PaginationInput & {
  q?: string;
  storeId?: string;
  storeSlug?: string;
  categoryId?: string;
  sort?: "newest" | "price_asc" | "price_desc";
};

export async function listPublicProducts(
  input: PublicProductQuery = {},
): Promise<Paginated<PublicProduct>> {
  if (!isSupabasePublicConfigured()) {
    const { page, perPage } = resolvePagination(input);
    return { items: [], total: 0, page, perPage };
  }

  const supabase = createSupabasePublicClient();
  const { page, perPage, from, to } = resolvePagination(input);
  let query = supabase
    .from("products")
    .select(PUBLIC_PRODUCT_SELECT, { count: "exact" })
    .eq("status", "active")
    .filter("stores.status", "eq", "active");

  if (input.storeId) {
    query = query.eq("store_id", input.storeId);
  }

  if (input.storeSlug) {
    query = query.filter("stores.slug", "eq", input.storeSlug);
  }

  if (input.categoryId) {
    query = query.eq("category_id", input.categoryId);
  }

  const term = input.q ? sanitizeSearchTerm(input.q) : "";

  if (term) {
    query = query.or(`name.ilike.%${term}%,description.ilike.%${term}%`);
  }

  const ordered =
    input.sort === "price_asc"
      ? query.order("price", { ascending: true })
      : input.sort === "price_desc"
        ? query.order("price", { ascending: false })
        : query.order("created_at", { ascending: false });

  const { data, error, count } = await ordered.range(from, to);

  if (error) {
    throw mapSupabaseError(error);
  }

  return {
    items: (data ?? []) as unknown as PublicProduct[],
    total: count ?? 0,
    page,
    perPage,
  };
}

export async function getPublicProduct(
  storeSlug: string,
  productSlug: string,
): Promise<PublicProduct | null> {
  if (!isSupabasePublicConfigured()) {
    return null;
  }

  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from("products")
    .select(PUBLIC_PRODUCT_SELECT)
    .eq("slug", productSlug)
    .eq("status", "active")
    .filter("stores.slug", "eq", storeSlug)
    .filter("stores.status", "eq", "active")
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data as unknown as PublicProduct | null) ?? null;
}

export async function listProductsByStore(
  storeId: string,
  input: PaginationInput & { q?: string; status?: ProductStatus } = {},
): Promise<Paginated<ProductWithImages>> {
  const supabase = createSupabaseServiceClient();
  const { page, perPage, from, to } = resolvePagination(input);
  let query = supabase
    .from("products")
    .select(PRODUCT_SELECT, { count: "exact" })
    .eq("store_id", storeId);

  if (input.status) {
    query = query.eq("status", input.status);
  }

  const term = input.q ? sanitizeSearchTerm(input.q) : "";

  if (term) {
    query = query.or(`name.ilike.%${term}%,sku.ilike.%${term}%`);
  }

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw mapSupabaseError(error);
  }

  return {
    items: (data ?? []) as unknown as ProductWithImages[],
    total: count ?? 0,
    page,
    perPage,
  };
}

export async function getProductForStore(
  productId: string,
  storeId: string,
): Promise<ProductWithImages | null> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("id", productId)
    .eq("store_id", storeId)
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data as unknown as ProductWithImages | null) ?? null;
}

export async function getProductsByIds(productIds: string[]): Promise<Product[]> {
  if (productIds.length === 0) {
    return [];
  }

  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase.from("products").select("*").in("id", productIds);

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as Product[];
}

export async function createProduct(
  storeId: string,
  input: ProductInput,
): Promise<ProductWithImages> {
  const supabase = createSupabaseServiceClient();
  const payload: TablesInsert<"products"> = {
    store_id: storeId,
    name: input.name,
    slug: input.slug,
    category_id: input.categoryId ?? null,
    description: input.description ?? null,
    price: input.price,
    compare_at_price: input.compareAtPrice ?? null,
    stock: input.stock,
    weight_grams: input.weightGrams,
    status: input.status,
    is_featured: input.isFeatured,
  };

  const { data, error } = await supabase
    .from("products")
    .insert(payload)
    .select(PRODUCT_SELECT)
    .single();

  if (error) {
    throw mapSupabaseError(error, "Gagal membuat produk.");
  }

  return data as unknown as ProductWithImages;
}

export async function updateProduct(
  productId: string,
  storeId: string,
  input: ProductUpdateInput,
): Promise<ProductWithImages> {
  const supabase = createSupabaseServiceClient();
  const payload: TablesUpdate<"products"> = {};

  if (input.name !== undefined) payload.name = input.name;
  if (input.slug !== undefined) payload.slug = input.slug;
  if (input.categoryId !== undefined) payload.category_id = input.categoryId;
  if (input.description !== undefined) payload.description = input.description;
  if (input.price !== undefined) payload.price = input.price;
  if (input.compareAtPrice !== undefined) payload.compare_at_price = input.compareAtPrice;
  if (input.stock !== undefined) payload.stock = input.stock;
  if (input.weightGrams !== undefined) payload.weight_grams = input.weightGrams;
  if (input.status !== undefined) payload.status = input.status;
  if (input.isFeatured !== undefined) payload.is_featured = input.isFeatured;

  const { data, error } = await supabase
    .from("products")
    .update(payload)
    .eq("id", productId)
    .eq("store_id", storeId)
    .select(PRODUCT_SELECT)
    .single();

  if (error) {
    throw mapSupabaseError(error, "Gagal memperbarui produk.");
  }

  return data as unknown as ProductWithImages;
}

export async function archiveProduct(
  productId: string,
  storeId: string,
): Promise<ProductWithImages> {
  return updateProduct(productId, storeId, { status: "archived" });
}

export async function listLowStockProducts(
  storeId: string,
  threshold: number,
  limit = 10,
): Promise<ProductWithImages[]> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("products")
    .select(PRODUCT_SELECT)
    .eq("store_id", storeId)
    .eq("status", "active")
    .lte("stock", Math.max(0, threshold))
    .order("stock", { ascending: true })
    .limit(limit);

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as unknown as ProductWithImages[];
}

export async function listFeaturedProducts(limit = 8): Promise<PublicProduct[]> {
  if (!isSupabasePublicConfigured()) {
    return [];
  }

  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from("products")
    .select(PUBLIC_PRODUCT_SELECT)
    .eq("status", "active")
    .eq("is_featured", true)
    .filter("stores.status", "eq", "active")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as unknown as PublicProduct[];
}
