import { NextResponse, type NextRequest } from "next/server";

import { readJson, withApiError } from "@/lib/api/handler";
import { requireSeller } from "@/lib/auth/context";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { AppError } from "@/lib/errors";
import { toProductAdminDto } from "@/lib/mappers";
import { archiveProduct, getProductForStore, updateProduct } from "@/lib/repositories/products";
import { broadcastDashboard } from "@/lib/realtime/broadcast";
import { productInputSchema, productUpdateSchema } from "@/lib/validation/product";

export async function GET(_request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return withApiError(async () => {
    const { store } = await requireSeller();
    const { id } = await context.params;
    const product = await getProductForStore(id, store.id);

    if (!product) {
      throw new AppError("NOT_FOUND", "Produk tidak ditemukan.");
    }

    return NextResponse.json({ product: toProductAdminDto(product) });
  });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return withApiError(async () => {
    assertSameOrigin(request);
    const { store } = await requireSeller();
    const { id } = await context.params;
    const product = await getProductForStore(id, store.id);

    if (!product) {
      throw new AppError("NOT_FOUND", "Produk tidak ditemukan.");
    }

    const body = productUpdateSchema.parse(await readJson(request));

    if (Object.keys(body).length === 0) {
      throw new AppError("VALIDATION_ERROR", "Tidak ada perubahan yang dikirim.");
    }

    const merged = productInputSchema.parse({
      name: body.name ?? product.name,
      slug: body.slug ?? product.slug,
      categoryId: body.categoryId !== undefined ? body.categoryId : product.category_id,
      description:
        body.description !== undefined ? body.description : (product.description ?? undefined),
      price: body.price ?? product.price,
      compareAtPrice:
        body.compareAtPrice !== undefined ? body.compareAtPrice : product.compare_at_price,
      stock: body.stock ?? product.stock,
      weightGrams: body.weightGrams ?? product.weight_grams,
      status: body.status ?? product.status,
      isFeatured: body.isFeatured ?? product.is_featured,
    });

    const updated = await updateProduct(id, store.id, merged);
    await broadcastDashboard({ storeIds: [store.id], platform: true });

    return NextResponse.json({ product: toProductAdminDto(updated) });
  });
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  return withApiError(async () => {
    assertSameOrigin(request);
    const { store } = await requireSeller();
    const { id } = await context.params;
    const product = await getProductForStore(id, store.id);

    if (!product) {
      throw new AppError("NOT_FOUND", "Produk tidak ditemukan.");
    }

    const archived = await archiveProduct(id, store.id);
    await broadcastDashboard({ storeIds: [store.id], platform: true });

    return NextResponse.json({ product: toProductAdminDto(archived) });
  });
}
