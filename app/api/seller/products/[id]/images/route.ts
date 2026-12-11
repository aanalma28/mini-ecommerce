import { NextResponse, type NextRequest } from "next/server";

import { withApiError } from "@/lib/api/handler";
import { requireSeller } from "@/lib/auth/context";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AppError } from "@/lib/errors";
import { toProductImageAdminDto } from "@/lib/mappers";
import {
  countProductImages,
  createProductImage,
  deleteProductImageRow,
  setPrimaryProductImage,
} from "@/lib/repositories/product-images";
import { getProductForStore } from "@/lib/repositories/products";
import { MAX_PRODUCT_IMAGES } from "@/lib/product-images";
import { deleteProductImageObject, uploadProductImage } from "@/lib/storage/product-images";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return withApiError(async () => {
    assertSameOrigin(request);
    const { store } = await requireSeller();
    const { id } = await context.params;
    const product = await getProductForStore(id, store.id);

    if (!product) {
      throw new AppError("NOT_FOUND", "Produk tidak ditemukan.");
    }

    const existingCount = await countProductImages(product.id);

    if (existingCount >= MAX_PRODUCT_IMAGES) {
      throw new AppError("VALIDATION_ERROR", `Maksimal ${MAX_PRODUCT_IMAGES} gambar per produk.`);
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw new AppError("VALIDATION_ERROR", "File gambar wajib dikirim.");
    }

    const altText = formData.get("altText")?.toString().trim().slice(0, 200) || null;
    const makePrimary = formData.get("isPrimary") === "true";
    let uploaded: { url: string; storagePath: string } | null = null;
    let createdImageId: string | null = null;

    try {
      uploaded = await uploadProductImage({
        storeId: store.id,
        productId: product.id,
        file,
      });

      let image = await createProductImage({
        productId: product.id,
        url: uploaded.url,
        storagePath: uploaded.storagePath,
        altText,
        isPrimary: existingCount === 0,
      });
      createdImageId = image.id;

      if (makePrimary && existingCount > 0) {
        image = await setPrimaryProductImage(product.id, image.id);
      }

      return NextResponse.json({ image: toProductImageAdminDto(image) }, { status: 201 });
    } catch (error) {
      if (createdImageId) {
        await deleteProductImageRow(createdImageId, product.id);
      }

      if (uploaded) {
        await deleteProductImageObject(uploaded.storagePath);
      }

      throw error;
    }
  });
}
