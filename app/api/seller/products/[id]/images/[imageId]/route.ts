import { NextResponse, type NextRequest } from "next/server";

import { withApiError } from "@/lib/api/handler";
import { requireSeller } from "@/lib/auth/context";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AppError } from "@/lib/errors";
import { toProductImageAdminDto } from "@/lib/mappers";
import {
  deleteProductImageRow,
  getProductImageForProduct,
  listProductImages,
  setPrimaryProductImage,
} from "@/lib/repositories/product-images";
import { getProductForStore } from "@/lib/repositories/products";
import { deleteProductImageObject } from "@/lib/storage/product-images";

async function getOwnedImage(productId: string, storeId: string, imageId: string) {
  const product = await getProductForStore(productId, storeId);

  if (!product) {
    throw new AppError("NOT_FOUND", "Produk tidak ditemukan.");
  }

  const image = await getProductImageForProduct(imageId, product.id);

  if (!image) {
    throw new AppError("NOT_FOUND", "Gambar tidak ditemukan.");
  }

  return { product, image };
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; imageId: string }> },
) {
  return withApiError(async () => {
    assertSameOrigin(request);
    const { store } = await requireSeller();
    const { id, imageId } = await context.params;
    const { image } = await getOwnedImage(id, store.id, imageId);
    const updated = await setPrimaryProductImage(image.product_id, image.id);

    return NextResponse.json({ image: toProductImageAdminDto(updated) });
  });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string; imageId: string }> },
) {
  return withApiError(async () => {
    assertSameOrigin(request);
    const { store } = await requireSeller();
    const { id, imageId } = await context.params;
    const { product, image } = await getOwnedImage(id, store.id, imageId);
    const deleted = await deleteProductImageRow(image.id, product.id);

    await deleteProductImageObject(image.storage_path);

    if (deleted?.is_primary) {
      const remaining = await listProductImages(product.id);

      if (remaining[0]) {
        await setPrimaryProductImage(product.id, remaining[0].id);
      }
    }

    return NextResponse.json({ ok: true });
  });
}
