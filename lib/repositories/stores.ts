import { AppError, mapSupabaseError } from "@/lib/errors";
import { isSupabasePublicConfigured } from "@/lib/env";
import { resolvePagination, type Paginated, type PaginationInput } from "@/lib/pagination";
import { createSupabasePublicClient, createSupabaseServiceClient } from "@/lib/supabase/server";
import { sanitizeSearchTerm, slugify } from "@/lib/validation/common";
import type { RegisterSellerInput, StoreSettingsInput } from "@/lib/validation/store";
import type { TablesUpdate } from "@/types/database";
import type { Store, StoreStatus } from "@/types/domain";

export async function listPublicStores(
  input: PaginationInput & { q?: string } = {},
): Promise<Paginated<Store>> {
  if (!isSupabasePublicConfigured()) {
    const { page, perPage } = resolvePagination(input);
    return { items: [], total: 0, page, perPage };
  }

  const supabase = createSupabasePublicClient();
  const { page, perPage, from, to } = resolvePagination(input);
  let query = supabase.from("stores").select("*", { count: "exact" }).eq("status", "active");

  const term = input.q ? sanitizeSearchTerm(input.q) : "";

  if (term) {
    query = query.ilike("name", `%${term}%`);
  }

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw mapSupabaseError(error);
  }

  return {
    items: (data ?? []) as Store[],
    total: count ?? 0,
    page,
    perPage,
  };
}

export async function getPublicStoreBySlug(slug: string): Promise<Store | null> {
  if (!isSupabasePublicConfigured()) {
    return null;
  }

  const supabase = createSupabasePublicClient();
  const { data, error } = await supabase
    .from("stores")
    .select("*")
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error);
  }

  return data;
}

export async function listStoresForAdmin(
  input: PaginationInput & { q?: string; status?: StoreStatus } = {},
): Promise<Paginated<Store>> {
  const supabase = createSupabaseServiceClient();
  const { page, perPage, from, to } = resolvePagination(input);
  let query = supabase.from("stores").select("*", { count: "exact" });

  if (input.status) {
    query = query.eq("status", input.status);
  }

  const term = input.q ? sanitizeSearchTerm(input.q) : "";

  if (term) {
    query = query.ilike("name", `%${term}%`);
  }

  const { data, error, count } = await query
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw mapSupabaseError(error);
  }

  return {
    items: (data ?? []) as Store[],
    total: count ?? 0,
    page,
    perPage,
  };
}

export async function getStoreById(storeId: string): Promise<Store | null> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase.from("stores").select("*").eq("id", storeId).maybeSingle();

  if (error) {
    throw mapSupabaseError(error);
  }

  return data;
}

export async function getStoreByOwnerId(ownerId: string): Promise<Store | null> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("stores")
    .select("*")
    .eq("owner_id", ownerId)
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error);
  }

  return data;
}

export async function registerSeller(
  input: RegisterSellerInput & { passwordHash: string },
): Promise<string> {
  const supabase = createSupabaseServiceClient();
  const storeSlug = input.storeSlug ?? slugify(input.storeName);

  if (!storeSlug) {
    throw new AppError("VALIDATION_ERROR", "Nama toko tidak dapat dijadikan slug.");
  }

  const { data, error } = await supabase.rpc("register_seller", {
    p_full_name: input.fullName,
    p_email: input.email,
    p_password_hash: input.passwordHash,
    p_store_name: input.storeName,
    p_store_slug: storeSlug,
    p_whatsapp_number: input.whatsappNumber,
    p_origin_city_id: input.originCityId,
    p_origin_city: input.originCity,
    p_origin_province: input.originProvince,
    p_origin_postal_code: input.originPostalCode,
    p_origin_address: input.originAddress,
  });

  if (error) {
    throw mapSupabaseError(error, "Pendaftaran penjual gagal.");
  }

  if (!data) {
    throw new AppError("INTERNAL", "Pendaftaran penjual tidak mengembalikan ID toko.");
  }

  return data;
}

export async function setStoreStatus(
  storeId: string,
  status: StoreStatus,
  actorId: string,
): Promise<void> {
  const supabase = createSupabaseServiceClient();
  const { error } = await supabase.rpc("set_store_status", {
    p_store_id: storeId,
    p_status: status,
    p_actor: actorId,
  });

  if (error) {
    throw mapSupabaseError(error, "Gagal mengubah status toko.");
  }
}

export async function updateStoreSettings(
  storeId: string,
  input: StoreSettingsInput,
): Promise<Store> {
  const supabase = createSupabaseServiceClient();
  const payload: TablesUpdate<"stores"> = {
    name: input.name,
    slug: input.slug,
    tagline: input.tagline ?? null,
    description: input.description ?? null,
    logo_url: input.logoUrl ?? null,
    whatsapp_number: input.whatsappNumber,
    origin_address: input.originAddress ?? null,
    origin_postal_code: input.originPostalCode ?? null,
    origin_city: input.originCity ?? null,
    origin_city_id: input.originCityId ?? null,
    origin_province: input.originProvince ?? null,
    low_stock_threshold: input.lowStockThreshold,
  };

  const { data, error } = await supabase
    .from("stores")
    .update(payload)
    .eq("id", storeId)
    .select("*")
    .single();

  if (error) {
    throw mapSupabaseError(error, "Gagal menyimpan pengaturan toko.");
  }

  return data;
}

export async function setStoreRejectionReason(
  storeId: string,
  reason: string | null,
): Promise<Store> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("stores")
    .update({ rejection_reason: reason })
    .eq("id", storeId)
    .select("*")
    .single();

  if (error) {
    throw mapSupabaseError(error, "Gagal menyimpan alasan penolakan.");
  }

  return data;
}

export async function updateStoreLogo(storeId: string, logoUrl: string | null): Promise<Store> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("stores")
    .update({ logo_url: logoUrl })
    .eq("id", storeId)
    .select("*")
    .single();

  if (error) {
    throw mapSupabaseError(error, "Gagal menyimpan logo toko.");
  }

  return data;
}
