import { mapSupabaseError } from "@/lib/errors";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import type { TablesInsert } from "@/types/database";
import type { ProductImage } from "@/types/domain";

export async function listProductImages(productId: string): Promise<ProductImage[]> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("product_images")
    .select("*")
    .eq("product_id", productId)
    .order("is_primary", { ascending: false })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    throw mapSupabaseError(error);
  }

  return (data ?? []) as ProductImage[];
}

export async function countProductImages(productId: string): Promise<number> {
  const supabase = createSupabaseServiceClient();
  const { count, error } = await supabase
    .from("product_images")
    .select("id", { count: "exact", head: true })
    .eq("product_id", productId);

  if (error) {
    throw mapSupabaseError(error);
  }

  return count ?? 0;
}

export async function createProductImage(input: {
  productId: string;
  url: string;
  storagePath: string;
  altText?: string | null;
  isPrimary: boolean;
  sortOrder?: number;
}): Promise<ProductImage> {
  const supabase = createSupabaseServiceClient();
  const payload: TablesInsert<"product_images"> = {
    product_id: input.productId,
    url: input.url,
    storage_path: input.storagePath,
    alt_text: input.altText ?? null,
    is_primary: input.isPrimary,
    sort_order: input.sortOrder ?? 0,
  };

  const { data, error } = await supabase
    .from("product_images")
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    throw mapSupabaseError(error, "Gagal menyimpan gambar produk.");
  }

  return data;
}

export async function getProductImageForProduct(
  imageId: string,
  productId: string,
): Promise<ProductImage | null> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("product_images")
    .select("*")
    .eq("id", imageId)
    .eq("product_id", productId)
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error);
  }

  return data;
}

export async function setPrimaryProductImage(
  productId: string,
  imageId: string,
): Promise<ProductImage> {
  const supabase = createSupabaseServiceClient();
  const { data: previousPrimary } = await supabase
    .from("product_images")
    .select("id")
    .eq("product_id", productId)
    .eq("is_primary", true)
    .maybeSingle();

  const { error: clearError } = await supabase
    .from("product_images")
    .update({ is_primary: false })
    .eq("product_id", productId);

  if (clearError) {
    throw mapSupabaseError(clearError, "Gagal memperbarui gambar utama.");
  }

  const { data, error } = await supabase
    .from("product_images")
    .update({ is_primary: true })
    .eq("id", imageId)
    .eq("product_id", productId)
    .select("*")
    .single();

  if (error) {
    if (previousPrimary) {
      await supabase
        .from("product_images")
        .update({ is_primary: true })
        .eq("id", previousPrimary.id)
        .eq("product_id", productId);
    }

    throw mapSupabaseError(error, "Gagal menetapkan gambar utama.");
  }

  return data;
}

export async function deleteProductImageRow(
  imageId: string,
  productId: string,
): Promise<ProductImage | null> {
  const supabase = createSupabaseServiceClient();
  const { data, error } = await supabase
    .from("product_images")
    .delete()
    .eq("id", imageId)
    .eq("product_id", productId)
    .select("*")
    .maybeSingle();

  if (error) {
    throw mapSupabaseError(error, "Gagal menghapus gambar produk.");
  }

  return data;
}
