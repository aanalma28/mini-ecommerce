import "server-only";

import { randomUUID } from "node:crypto";

import { AppError } from "@/lib/errors";
import { createSupabaseServiceClient } from "@/lib/supabase/server";
import { assertValidImage } from "@/lib/storage/product-images";

export async function uploadStoreLogo(input: {
  storeId: string;
  file: File;
}): Promise<{ url: string; storagePath: string }> {
  const bytes = new Uint8Array(await input.file.arrayBuffer());
  const detected = await assertValidImage(input.file, bytes);
  const storagePath = `stores/${input.storeId}/${randomUUID()}.${detected.extension}`;
  const supabase = createSupabaseServiceClient();
  const { error } = await supabase.storage
    .from("product-images")
    .upload(storagePath, Buffer.from(bytes), {
      contentType: detected.mime,
      cacheControl: "31536000",
      upsert: false,
    });

  if (error) {
    throw new AppError("INTERNAL", "Gagal mengunggah logo toko.");
  }

  const { data } = supabase.storage.from("product-images").getPublicUrl(storagePath);

  return { url: data.publicUrl, storagePath };
}
