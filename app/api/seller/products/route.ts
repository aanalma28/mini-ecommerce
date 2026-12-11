import { NextResponse, type NextRequest } from "next/server";

import { readJson, withApiError } from "@/lib/api/handler";
import { requireSeller } from "@/lib/auth/context";
import { assertSameOrigin } from "@/lib/auth/csrf";
import { toProductAdminDto } from "@/lib/mappers";
import { createProduct, listProductsByStore } from "@/lib/repositories/products";
import { broadcastDashboard } from "@/lib/realtime/broadcast";
import { productInputSchema, productListQuerySchema } from "@/lib/validation/product";

export async function GET(request: NextRequest) {
  return withApiError(async () => {
    const { store } = await requireSeller();
    const query = productListQuerySchema.parse(
      Object.fromEntries(request.nextUrl.searchParams.entries()),
    );
    const products = await listProductsByStore(store.id, {
      q: query.q,
      status: query.status,
      page: query.page,
      perPage: query.perPage,
    });

    return NextResponse.json({
      items: products.items.map(toProductAdminDto),
      total: products.total,
      page: products.page,
      perPage: products.perPage,
    });
  });
}

export async function POST(request: NextRequest) {
  return withApiError(async () => {
    assertSameOrigin(request);
    const { store } = await requireSeller();
    const input = productInputSchema.parse(await readJson(request));
    const product = await createProduct(store.id, input);
    await broadcastDashboard({ storeIds: [store.id], platform: true });

    return NextResponse.json({ product: toProductAdminDto(product) }, { status: 201 });
  });
}
