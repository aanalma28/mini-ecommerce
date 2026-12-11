import "server-only";

import { randomUUID } from "node:crypto";

import { AppError } from "@/lib/errors";
import { detectImageType, MAX_PRODUCT_IMAGE_BYTES, type DetectedImage } from "@/lib/product-images";
import { createSupabaseServiceClient } from "@/lib/supabase/server";

export async function assertValidImage(file: File, bytes: Uint8Array): Promise<DetectedImage> {
  if (file.size === 0) {
    throw new AppError("VALIDATION_ERROR", "File gambar kosong.");
  }

  if (file.size > MAX_PRODUCT_IMAGE_BYTES) {
    throw new AppError("VALIDATION_ERROR", "Ukuran gambar maksimal 2 MB.");
  }

  const detected = detectImageType(bytes);

  if (!detected) {
    throw new AppError("VALIDATION_ERROR", "Format gambar harus JPG, PNG, atau WebP.");
  }

  return detected;
}

export async function uploadProductImage(input: {
  storeId: string;
  productId: string;
  file: File;
}): Promise<{ url: string; storagePath: string }> {
  const bytes = new Uint8Array(await input.file.arrayBuffer());
  const detected = await assertValidImage(input.file, bytes);
  const storagePath = `${input.storeId}/${input.productId}/${randomUUID()}.${detected.extension}`;
  const supabase = createSupabaseServiceClient();
  const { error } = await supabase.storage
    .from("product-images")
    .upload(storagePath, Buffer.from(bytes), {
      contentType: detected.mime,
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    throw new AppError("INTERNAL", "Gagal mengunggah gambar produk.");
  }

  const { data } = supabase.storage.from("product-images").getPublicUrl(storagePath);

  return { url: data.publicUrl, storagePath };
}

export async function deleteProductImageObject(storagePath: string | null): Promise<void> {
  if (!storagePath) {
    return;
  }

  const supabase = createSupabaseServiceClient();
  const { error } = await supabase.storage.from("product-images").remove([storagePath]);

  if (error) {
    console.error("Gagal menghapus gambar dari storage:", error.message);
  }
}
